import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function serveStatic(app) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath));

  app.use((req, res) => {
    // Missing scripts must not fall through to the HTML navigation fallback.
    if (/\.(?:js|mjs|cjs)$/i.test(req.path)) {
      return res.status(404).type("text").send("Script not found");
    }
    const url = req.originalUrl;
    
    if (url === "/logic.html" || url.startsWith("/logic.html?")) {
      const logicPath = path.resolve(distPath, "logic.html");
      if (fs.existsSync(logicPath)) {
        return res.sendFile(logicPath);
      }
    }
    
    if (url === "/logic-builder.html" || url.startsWith("/logic-builder.html?")) {
      const logicBuilderPath = path.resolve(distPath, "index.html");
      if (fs.existsSync(logicBuilderPath)) {
        return res.sendFile(logicBuilderPath);
      }
    }
    
    if (url === "/keyboard.html" || url.startsWith("/keyboard.html?")) {
      const keyboardPath = path.resolve(distPath, "keyboard.html");
      if (fs.existsSync(keyboardPath)) {
        return res.sendFile(keyboardPath);
      }
    }
    
    if (url === "/agenda.html" || url.startsWith("/agenda.html?")) {
      const agendaPath = path.resolve(distPath, "agenda.html");
      if (fs.existsSync(agendaPath)) {
        return res.sendFile(agendaPath);
      }
    }
    
    if (url === "/material.html" || url.startsWith("/material.html?")) {
      const materialPath = path.resolve(distPath, "material.html");
      if (fs.existsSync(materialPath)) {
        return res.sendFile(materialPath);
      }
    }
    
    if (url === "/validate.html" || url.startsWith("/validate.html?")) {
      const validatePath = path.resolve(distPath, "validate.html");
      if (fs.existsSync(validatePath)) {
        return res.sendFile(validatePath);
      }
    }
    
    res.sendFile(path.resolve(distPath, "relation.html"));
  });
}
