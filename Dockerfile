FROM node:24-alpine

WORKDIR /app

# Copy package files and install all dependencies
COPY package.json package-lock.json* ./
RUN npm install

# Copy source code
COPY . .

# Generate Prisma Client
RUN npx prisma generate --config=gateways/prisma/prisma.config.ts

# Entrypoint: applies Prisma migrations (prisma migrate deploy), then starts
# the server. Safe to run on every boot — a no-op when no migrations are pending.
COPY docker/api-entrypoint.sh /api-entrypoint.sh
RUN chmod +x /api-entrypoint.sh

# Expose port
EXPOSE 3001

# Use tsx (esbuild-powered) instead of ts-node — ~10x faster startup, no recompilation overhead
# Handles tsconfig path aliases natively
ENV NODE_OPTIONS="--max-old-space-size=512 --dns-result-order=ipv4first"
ENTRYPOINT ["/api-entrypoint.sh"]
