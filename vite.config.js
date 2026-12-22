import { defineConfig } from "vite";
import path from "path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "url";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
import { metaImagesPlugin } from "./vite-plugin-meta-images.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  plugins: [
    {
      name: "classic-browser-scripts",
      apply: "build",
      buildStart() {
        // These run before the modules and expose globals. Keep classic script semantics.
        for (const fileName of ["src/relation-translations.js", "src/touch-tooltip.js"]) {
          const file = path.resolve(__dirname, "client", fileName);
          this.addWatchFile(file);
          this.emitFile({ type: "asset", fileName, source: readFileSync(file) });
        }
      },
    },
    runtimeErrorOverlay(),
    metaImagesPlugin(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client", "src"),
      "@shared": path.resolve(__dirname, "shared"),
      "@assets": path.resolve(__dirname, "attached_assets"),
    },
  },
  css: {
    postcss: {
      plugins: [],
    },
  },
  root: path.resolve(__dirname, "client"),
  build: {
    outDir: path.resolve(__dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, "client", "index.html"),
        training: path.resolve(__dirname, "client", "sheet-training.html"),
        relation: path.resolve(__dirname, "client", "relation.html"),
        logic: path.resolve(__dirname, "client", "logic.html"),
        keyboard: path.resolve(__dirname, "client", "keyboard.html"),
        agenda: path.resolve(__dirname, "client", "agenda.html"),
        material: path.resolve(__dirname, "client", "material.html"),
        validate: path.resolve(__dirname, "client", "validate.html"),
      },
    },
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
