#!/bin/bash
set -e

npm install --prefer-offline --no-audit --no-fund

# Apply any incoming Drizzle schema changes to the database so tables added by
# merged tasks (e.g. the teacher-deck store) exist before the app/tests run.
npm run db:push -- --force
