import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, bigint, integer, primaryKey } from "drizzle-orm/pg-core";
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

/**
 * Lesson progress, one row per username (`""` is the anonymous bucket). The
 * whole normalised progress object (version/score/completedActions/
 * completedLessons) lives in `data`; `updatedAt` is the last-touched epoch (ms).
 * This makes lesson progress — real user data — durable across server
 * restarts/redeploys, the same way decks are. The client treats localStorage as
 * a cache and this store as the durable source of truth, and the server-side
 * merge stays union-based (max score, completed sets only grow). See
 * server/progress/storage.js.
 */
export const progress = pgTable("progress", {
  username: text("username").primaryKey(),
  data: jsonb("data").notNull(),
  updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
});

/**
 * User feedback items, one row each, server-assigned auto-increment `id`. Holds
 * the captured fields (username/type/content/context/dateTime) plus a lifecycle
 * `state` and the receive/update timestamps. Persisting these to Postgres means
 * bug reports and feature requests survive a server restart/redeploy instead of
 * being lost from memory. See server/feedback/storage.js.
 */
export const feedback = pgTable("feedback", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  username: text("username").notNull().default(""),
  type: text("type").notNull(),
  content: text("content").notNull(),
  context: text("context").notNull().default(""),
  dateTime: text("date_time").notNull(),
  state: text("state").notNull().default("new"),
  receivedAt: text("received_at").notNull(),
  updatedAt: text("updated_at"),
});

/**
 * Relation sync op-log buckets, one row per relation name. The whole per-relation
 * bucket (records, append-only ops, the idempotent dedupe sets/maps and the last
 * sync timestamp) lives serialized in `data` — Maps are stored as objects and
 * Sets as arrays, since jsonb can't hold them natively. This makes the
 * Sincronizar op-log durable across a server restart/redeploy instead of being
 * lost from memory, the same way decks/progress/feedback are. Server-assigned
 * op/record id sequences are restored on startup from the max persisted id so
 * new ids stay monotonic and never collide with old ones. See
 * server/sync/storage.js.
 */
export const syncRelations = pgTable("sync_relations", {
  relation: text("relation").primaryKey(),
  data: jsonb("data").notNull(),
  updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
});
