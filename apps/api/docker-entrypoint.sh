#!/bin/sh
set -e
echo "Waiting for database..."
# Simple wait loop (db healthcheck ensures readiness for compose, but keep safe)
sleep 2
echo "Syncing Prisma schema to DB..."
npx prisma generate && npx prisma db push
if [ "$SEED_ON_START" = "true" ]; then
  echo "Running Prisma seed..."
  npx prisma db seed || true
fi
echo "Starting API..."
node dist/main.js
