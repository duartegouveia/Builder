import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, bigint } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

/**
 * Teacher-authored Material decks. One row per deck id. The whole normalised
 * deck object (title/slides/_shared/…) lives in `data`; `owner` is the author's
 * username and `updatedAt` is the last-touched epoch (ms). This makes custom
 * decks durable across server restarts/redeploys — see server/decks/storage.js.
 */
export const decks = pgTable("decks", {
  id: text("id").primaryKey(),
  owner: text("owner").notNull().default(""),
  data: jsonb("data").notNull(),
  updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
});
