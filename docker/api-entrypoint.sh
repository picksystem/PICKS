#!/bin/sh
# API container entrypoint.
#
# 1. Apply pending Prisma migrations so the database schema is in sync
#    BEFORE the server accepts traffic (`prisma migrate deploy` is
#    non-interactive and only applies recorded migrations — safe to run on
#    every startup; a no-op when nothing is pending).
# 2. Exec the API (tsx runs the TS source directly — no separate build step).
#
# DATABASE_URL / SESSION_SECRET / SMTP_* come from the server's .env file
# (mounted into the container as env vars by docker compose).
set -e

echo "==> Applying Prisma migrations (prisma migrate deploy)"
npx prisma migrate deploy --config=gateways/prisma/prisma.config.ts

echo "==> Starting API server"
exec npx tsx --tsconfig tsconfig.app.json gateways/src/index.ts
