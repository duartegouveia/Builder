---
name: Decks store needs Postgres
description: Teacher-deck server tests fail with HTTP 500 unless the decks table is pushed to Postgres.
---

server/decks/storage.js persists teacher-authored Material decks in a Drizzle/Postgres
`decks` table (shared/schema.js), not in-memory. If the table is absent the router
returns HTTP 500 and tests/material-decks-server.test.js fails 6/7 (POST → 500, owner
scoping → 0 rows).

**Why:** the deck store was migrated from an in-memory singleton to durable Postgres so
decks survive a server restart. A fresh/isolated env won't have the table provisioned.

**How to apply:** if the full `npm test` suite (or material-decks-server tests) fail with
"relation \"decks\" does not exist" or unexplained 500s on deck POST/GET, run
`npm run db:push -- --force` to create the table, then re-run. Not a code bug.
