import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, bigint, primaryKey } from "drizzle-orm/pg-core";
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

/**
 * Per-teacher favorites ("stars") on shared decks. One row per (deck, teacher):
 * a teacher who stars a colleague's shared deck adds a row; un-starring removes
 * it. The aggregate count a deck owner sees ("favorited by N colleagues") is
 * just the number of rows for that deck id. Kept as its own table — rather than
 * a counter on the deck — so favoriting is idempotent and survives the deck
 * being re-saved by its owner. See server/decks/storage.js.
 */
export const deckFavorites = pgTable("deck_favorites", {
  deckId: text("deck_id").notNull(),
  username: text("username").notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.deckId, t.username] }),
}));
