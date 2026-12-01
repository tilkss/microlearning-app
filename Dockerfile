# syntax=docker/dockerfile:1
# Multi-arch: builds natively on linux/amd64 and linux/arm64 (Oracle Ampere).
#   docker buildx build --platform linux/arm64 -t microlearn .

ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ── 1. Dependencies ────────────────────────────────────────────────
FROM base AS deps
COPY package.json package-lock.json ./
# --ignore-scripts: better-sqlite3 ships prebuilt binaries (incl. linux-arm64),
# so no compiler toolchain is needed; esbuild/swc use their platform packages.
RUN npm ci --ignore-scripts --no-audit --no-fund

# ── 2. Build ───────────────────────────────────────────────────────
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ── 3. Runtime ─────────────────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_PATH=/app/data/app.db \
    MIGRATIONS_DIR=/app/drizzle

# sqlite3 CLI for online backups (scripts/backup.sh); tini as PID 1 for clean signals.
RUN apt-get update \
 && apt-get install -y --no-install-recommends sqlite3 tini \
 && rm -rf /var/lib/apt/lists/*

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/drizzle ./drizzle
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/scripts/backup.sh ./scripts/backup.sh
# Output tracing only keeps the build host's prebuilt binary; ship the full package.
COPY --from=build --chown=node:node /app/node_modules/better-sqlite3 ./node_modules/better-sqlite3

RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3000
VOLUME ["/app/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server.js"]
