# Daily Spark: personal micro-learning PWA

Single-user, self-hosted. A finite daily feed of learning cards and quiz questions. Full spec and phase plan: `docs/PLAN.md` (read it first; check the "Decisions log" too).

@AGENTS.md

## Working agreement
- Build **one phase at a time** and STOP after each one so the user can test. Don't start the next phase unprompted.
- Record any deviation from the spec in the `docs/PLAN.md` "Decisions log".
- Don't commit unless asked. The git repo exists, and the user commits per phase.

## Stack facts that bite
- **Next.js 16**: the docs in `node_modules/next/dist/docs/` are the source of truth (see AGENTS.md).
  - Auth gate is `src/proxy.ts` (`middleware` was renamed to `proxy`). It only does an optimistic cookie check. Server Actions and Route Handlers also call `requireAuth()` from `src/lib/session.ts`.
  - `cacheComponents: true`. **Every Server Component or Route Handler that touches the DB must `await connection()` first and sit inside `<Suspense>`.** better-sqlite3 is synchronous, so without that the query runs at build time and gets baked into the static shell.
  - Don't use `useSearchParams` in components that should be in the static shell. It makes them client-only.
- **SQLite via Drizzle + better-sqlite3** (synchronous API: `.get()`, `.all()`, `.run()`; transactions are sync callbacks).
  - `getDb()` in `src/db/index.ts` is the only way to open the DB. On first open per process it sets WAL + foreign_keys + busy_timeout, runs migrations from `./drizzle`, and inserts default topics and settings (`src/db/defaults.ts`).
  - Schema change: edit `src/db/schema.ts`, run `npm run db:generate`, and commit the generated SQL in `drizzle/`. Never edit applied migrations.
  - Timestamps are `integer` `timestamp_ms`. JSON columns use `text({ mode: "json" }).$type<…>()`.
  - Settings live in the `settings` table as JSON values. Use `getSetting` / `setSetting` (`src/lib/settings.ts`). Defaults are in `DEFAULT_SETTINGS`.
- **Days** are `YYYY-MM-DD` in `APP_TIMEZONE` (default Europe/Ljubljana). Use `localDate()` from `src/lib/feed.ts` and never `new Date().toISOString().slice(0,10)`.
- `src/lib/env.ts` is shared by the app, worker and scripts. Don't import `server-only` there or in `src/db`. Only `src/lib/session.ts` and similar app-only modules use it.
- Validate all external input (form data, action args, AI output) with **Zod 4** (`z.iso.date()`, `z.url()` and so on).
- UI: Tailwind 4 + shadcn/ui (Nova preset, Radix base, `cn` from the `cn` package). Mobile-first, respect safe-area insets, follow the system light/dark preference. Animations use the `motion` package (`motion/react`), which is the renamed Framer Motion.
- Standalone scripts (`scripts/*.ts`, later `src/worker`) are bundled by esbuild into `dist/*.cjs` (`npm run build:scripts`) so they run in the production image without tsx.

## Content pipeline (`src/pipeline/`)
- Shared by the worker (`src/worker/index.ts`, cron) and the app ("Generate now" in `/settings`). No `server-only` imports here.
- Adapters implement `SourceAdapter` (`src/pipeline/types.ts`); register them in `src/pipeline/sources/index.ts`. External HTTP goes through `fetchJson` (`src/pipeline/http.ts`) for UA, throttling and Retry-After.
- `runPipeline(db, trigger)` takes its lock through `job_runs`; never run generation outside it.
- Claude calls live only in `src/pipeline/generate.ts`. The model comes from `CLAUDE_MODEL`. Keep the "use ONLY facts from the source" rule in the prompt. All output passes the strict Zod check.
- Test without spending money: point `ANTHROPIC_BASE_URL` at a local fake Messages API.

## Quizzes & spaced repetition (`src/lib/srs.ts`)
- `recordAnswer` is the only writer of `reviews`/`review_log`. It is idempotent on `clientId`, so always pass a deterministic key.
- Use the ts-fsrs `DefaultScheduler<"FSRS-7">` API (the classic `fsrs()` API is deprecated in v6). Persist the full card JSON in `reviews.fsrs_card`.
- Nothing is due again the same local day (`startOfNextLocalDay` floor). Date helpers live in `src/lib/dates.ts`.

## PWA / offline
- The service worker source is `src/sw.ts`. `npm run build` generates `public/sw.js` via `scripts/build-sw.mjs` (don't add a `/serwist` route back; see PLAN Phase 4). It's disabled in dev.
- Client writes that must survive offline (answers, progress) go through `enqueue()` in `src/lib/outbox.ts` → `/api/outbox`. Never use Server Actions for them. Add new item kinds to `src/lib/outbox-schema.ts`.
- Pages that should work offline need a runtime-caching rule in `src/sw.ts`.

## Preferences, stats, jobs
- Topic weight changes from cards go through `setCardFeedback` (`src/lib/preferences.ts`), never by editing weights directly. It applies the delta between the old and new vote.
- Any background job records its outcome with `recordJob` (`src/lib/jobs.ts`). Settings → Health reads `job_runs` and the worker heartbeat.
- Charts follow the dataviz skill: `--viz-*` CSS variables in `globals.css`, single hue, thin bars, values labelled, hover text.

## Commands
- `npm run dev`: dev server on 0.0.0.0:3000 (reachable from a phone on the LAN)
- `npm run typecheck` / `npm run lint`: run both before declaring a phase done
- `npm run db:seed`: insert the hand-written starter cards (idempotent)
- `npm run db:reset-today`: delete today's feed so it rebuilds
- `npm run pipeline`: one pipeline run now (needs `ANTHROPIC_API_KEY`)
- `npm run worker`: run the cron worker locally
- `npm run backup`: one backup now (needs `sh` and `sqlite3`; in Docker: `docker compose exec worker node dist/worker.cjs --backup`)
- `docker compose up -d --build`: production-like run; data lives in `./data`

## Layout
- `src/app/<route>/`: `page.tsx` (server), `actions.ts` (server actions), client components next to them
- `src/lib/feed.ts`: feed building (weighted topic sampling), progress
- `src/db/`: schema, connection and migrations bootstrap
- `scripts/`: seed and dev helpers
