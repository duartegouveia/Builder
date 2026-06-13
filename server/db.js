/**
 * @file server/db.js — Shared Drizzle/Postgres connection.
 *
 * Uses the Neon serverless driver (over a WebSocket) against the project's
 * managed PostgreSQL, wired to the Drizzle schema in shared/schema.js. Imported
 * by the isolated storage modules that need durable persistence (currently
 * server/decks/). DATABASE_URL is provisioned by Replit.
 */

import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "../shared/schema.js";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });
