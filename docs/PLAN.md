# Micro-learning PWA — Plan

A personal micro-learning PWA. Instead of scrolling social media, I get a short, finite daily feed of learning cards with quiz questions. It's single-user and self-hosted.

Build phase by phase and STOP after each phase for testing.

## Product
- Daily feed: 5 new cards a day, each from a different topic picked at random by topic weight, then any due review questions (cap about 10). After the feed ends, show a "Done for today" screen. No infinite scroll.
- Card: title, body (max ~150 words), one-line key takeaway, source link + licence, "Go deeper" link to the source, "More like this" / "Less like this" buttons (these adjust topic weight).
- Each card has 2 multiple-choice questions with explanations. Missed questions come back through FSRS spaced repetition.
- Starting topics (all enabled, equal weight): science, history, space, geography, technology, psychology, money and economics, art and culture, words and language, health and the body.
- Screens: /today, /review, /favourites, /stats (streak, cards read, accuracy per topic), /settings (topics + weights, cards per day, "Generate now" button), /login.
- Single user: one password from env, signed session cookie (iron-session), middleware protects every route except /login.
- NOT in v1: push notifications, multiple users, social features, native apps.

## Stack
- Next.js (latest stable, App Router), TypeScript, Tailwind CSS, shadcn/ui, Framer Motion for card swipes. Mobile-first UI.
- SQLite with Drizzle ORM (better-sqlite3), WAL mode on, migrations run when the app starts.
- Zod to validate AI output and API input.
- ts-fsrs for spaced repetition.
- Anthropic SDK (Claude API) to generate cards. Use a small, cheap model and make it configurable via env.
- PWA: app/manifest.ts + Serwist service worker.
- Worker: a separate process in the same codebase (e.g. src/worker/index.ts) running node-cron.

## Data model (Drizzle)
```
topics(id, name, weight, enabled)
source_items(id, source, url, title, raw_text, topic_id, used_at)
cards(id, source_item_id, topic_id, title, body, takeaway, source_url, licence, created_at)
questions(id, card_id, prompt, options JSON, correct_index, explanation)
reviews(question_id, due, stability, difficulty, reps, lapses, last_review)  -- FSRS state
review_log(id, question_id, rating, reviewed_at)
daily_feeds(date, card_ids, review_question_ids, completed_at)
favourites(card_id, saved_at)
settings(key, value)
```

## Content pipeline (worker, nightly ~03:00 Europe/Ljubljana)
1. Fetch candidates per topic through pluggable source adapters with one interface: `fetchCandidates(topic, n)`. v1 adapters: Wikipedia REST API (random/featured/on-this-day/category summaries) and NASA APOD API.
2. Deduplicate by source URL.
3. Send the source text to Claude and get back strict JSON: title, body, takeaway, 2 questions (prompt, 4 options, correct_index, explanation), source_url. The prompt must say to use ONLY facts from the source text. Validate with Zod; retry once, then skip.
4. Store the card + questions and mark the source item used.
5. Build tomorrow's daily_feeds row.

The same pipeline can also be triggered from the "Generate now" button.

## PWA
- Manifest: name, short_name, display standalone, start_url /today, theme colours, 192/512 icons + maskable, iOS meta tags and apple-touch-icon.
- Serwist: precache the app shell; network-first with cache fallback for the today feed API; cache-first with expiry for card images; offline fallback page.
- Queue quiz answers in IndexedDB when offline and sync them when back online.
- Install button using beforeinstallprompt, and an "Add to Home Screen" hint on iOS.

## Docker / deployment
- Multi-stage Dockerfile (deps → build with output: 'standalone' → slim runner, non-root user).
- docker-compose.yml with services: app (port 3000), worker (same image, different command), caddy (HTTPS reverse proxy). ./data volume for SQLite, shared by app and worker.
- Target: an Oracle Cloud Always Free VM that already runs 2 other apps. It may be ARM (Ampere), so the image must build for linux/arm64. Make Caddy optional (a compose profile or a separate file) in case the VM already has a reverse proxy.
- Domain: a DuckDNS subdomain. Caddyfile with a placeholder like learn-example.duckdns.org.
- .env.example: ANTHROPIC_API_KEY, CLAUDE_MODEL, NASA_API_KEY, APP_PASSWORD, SESSION_SECRET, APP_URL.
- Nightly SQLite backup script (sqlite3 .backup).
- README with local dev and deploy steps.

## Phases (stop after each)
0. **Foundation**: project setup, Tailwind + shadcn, Drizzle schema + migrations, login, Dockerfile + compose + Caddyfile. Done when the app runs in Docker.
1. **Daily feed**: card component, swipe/tap-through feed on /today, "Done for today" screen, daily_feeds record, a seed script with ~20 hand-written cards (with questions) spread across topics. Done when I can read 5 cards on my phone.
2. **Content pipeline**: adapters, Claude generation, worker + cron, feed building, "Generate now".
3. **Quizzes + FSRS**: quiz step after each card, scheduling, reviews mixed into the feed, /review.
4. **PWA**: manifest, icons, Serwist, offline answer queue, install button + iOS hint.
5. **Polish**: /stats, /settings, favourites, More/Less like this, backups, worker error logging.

## Decisions log
Decided 2026-12-01, before Phase 0:
- **Phone testing:** same Wi-Fi over plain HTTP. The session cookie is `Secure` only when APP_URL is https.
- **Feed navigation:** horizontal, stories-style (swipe left/right, progress bars at the top, Next/Back buttons, arrow keys).
- **Card language:** configurable via the `language` setting (default `en`). Cards store a `language` column, and feeds only pick cards in the current language.
- **Git:** repo initialised. The user commits per phase.

Implementation notes and small deviations from the spec:
- Next.js 16: `middleware` is now `src/proxy.ts`. `cacheComponents` is on, so DB reads call `await connection()` inside `<Suspense>`.
- Framer Motion is used via its current package name `motion` (`motion/react`).
- Schema additions: `daily_feeds.position` (resume point, and later the "cards read" stat), `daily_feeds.created_at`, `cards.language`, `source_items.created_at`, `review_log.correct` (for per-topic accuracy), and `reviews.state / scheduled_days / learning_steps` (the rest of the ts-fsrs Card state).
- Default settings rows: `cards_per_day=5`, `language=en`, `max_reviews_per_day=10`.
- Feed picking: weighted topic sampling without replacement, taking the oldest unseen card per topic. If there aren't enough topics with unseen cards, the remaining slots are filled from topics already picked. A card never appears in two daily feeds.
- Docker: `npm ci --ignore-scripts` (better-sqlite3 13 ships prebuilt linux-arm64/x64 binaries, so no toolchain is needed). Scripts are bundled with esbuild into `dist/*.cjs`. The worker service gets added to compose in Phase 2.
- App name placeholder: "Daily Spark" (easy to change in layout.tsx, app-header.tsx and login/page.tsx).
- Not yet: More/Less like this buttons (Phase 5) and the quiz step (Phase 3). The card component leaves room for both.

Phase 2 (content pipeline), 2026-12-01:
- **Model:** `CLAUDE_MODEL`, default `claude-haiku-5-5` (the small, cheap model the spec asks for). Generation uses structured outputs (`messages.parse` + `zodOutputFormat`) at effort `low`, then a stricter Zod check (word count, exactly 2 questions × 4 distinct options, etc.). One retry, then the source is skipped (`source_items.skip_reason`). Answer options are shuffled after generation so the correct one isn't always first. The model can mark a source `suitable: false` (stub, list, off-topic).
- **How much to generate:** each run tops up every enabled topic to `BUFFER_PER_TOPIC = 3` unread cards (in the current language), with at most `MAX_CARDS_PER_RUN = 20` per run as a cost guard. Unused fetched sources are reused before fetching new ones.
- **Wikipedia adapter:** curated seed categories per topic, with random descent into subcategories. A batched size check keeps only substantial articles (≥10 kB wikitext). History also pulls from on-this-day. Unknown topic names fall back to Wikipedia search. Full plain-text extract, up to 12k chars, with references and other trailing sections cut. The plain "random" and "featured" endpoints aren't used because they can't target a topic.
- **NASA APOD adapter:** implemented, but as of 2026-12 the APOD API returns a "NASA Science" placeholder for every date (APOD moved to science.nasa.gov). The adapter detects and skips placeholders, so Space currently comes from Wikipedia. Revisit if NASA fixes the API.
- **HTTP politeness:** identifying User-Agent (optional `CONTACT_URL`), requests serialised per host with a 400 ms gap, 429 honours Retry-After.
- **Images:** `cards.image_url` / `source_items.image_url` (Wikipedia lead image or APOD image), hotlinked, not rehosted. `source_items.licence` is carried to the card.
- **`job_runs` table:** run status, log lines, error. It doubles as the lock against overlapping runs (a "running" row older than 30 min counts as dead).
- **"Generate now":** server action on a minimal `/settings` page (full settings in Phase 5). It runs the pipeline in the app process via `after()` and the page polls for progress.
- **"Build tomorrow's feed":** the 03:00 run builds the feed for the day that's starting, i.e. today's date at 03:00. /today still builds lazily if no run happened.
- **Worker:** `src/worker/index.ts` → `dist/worker.cjs` (esbuild; node-cron aliased to its CJS build). If the last successful run is more than 26 h old (VM was down at 03:00), it runs once at startup. `PIPELINE_CRON` overrides the schedule.

Phase 3 (quizzes + FSRS), 2026-12-01:
- **Which questions are scheduled:** all answered questions, not just missed ones (user's choice). Correct = Good, wrong = Again.
- **Scheduler:** ts-fsrs 6 `DefaultScheduler` with FSRS-7, desired retention 0.9, max interval 365 days, fuzz on, short-term learning steps off.
- **Same-day floor:** a question is never due again the same local day; the earliest is the next local midnight. That way misses show up in tomorrow's feed instead of straight after you've read the explanation.
- **Schema:**
  - `reviews.fsrs_card`: the full scheduler card as JSON, because FSRS-7 has fields beyond the spec's columns. The spec columns are kept for queries, and `scheduled_days` is now real.
  - `review_log`: new columns `selected_index`, `client_id` (unique idempotency key) and `feed_date`.
  - Migration 0002 was hand-written to recreate the two (still empty) tables.
- **Feed flow:** each card is followed by its 2 questions, then the review questions due by the end of the day (cap `max_reviews_per_day` = 10). The progress bar has one segment per card plus one for the reviews.
- **Resume:** derived from `review_log`. You restart at the first unanswered question; a card counts as read once one of its questions is answered. `daily_feeds.position` now counts steps done, and `completed_at` is set when you finish.
- **Review questions in the feed:** any answered elsewhere since the feed was built (e.g. on /review) are dropped when the page loads.
- **Idempotency keys:** `feed:<date>:<questionId>` in the feed and `review:<questionId>:<dueMs>` on /review. Re-sends are no-ops, which is ready for the Phase 4 offline queue.
- **/review:** every question due now (up to 20 per session), each with a collapsible card recap. The header has a Review icon with a due-count badge.
- **Answer feedback:** instant on the client (the correct index is sent with the question; it's a single-user self-quiz), and the server records the answer in the background. Keys 1–4 answer on desktop.

Phase 4 (PWA), 2026-12-01:
- **Serwist:** `@serwist/turbopack` 9.6. Its usual route handler (`/serwist/sw.js`) bundles the worker on first request, but with `cacheComponents` that route isn't prerendered, and the slim image has no esbuild or `src/`. `scripts/build-sw.mjs` instead runs the same `createSerwistRoute` build after `next build` and writes `public/sw.js` (gitignored). The worker lives at the root, so its scope covers the whole app without a `Service-Worker-Allowed` header. It's disabled in `next dev`.
- **Caching:**
  - The app shell is precached (~26 entries, including the `/~offline` fallback).
  - /today and /review: NetworkFirst (4 s timeout, 7 days, 16 entries), never caching redirects or /login responses. The feed is server-rendered into /today, so caching that page is the "today feed API" cache; there's no separate JSON API.
  - Cross-origin images: CacheFirst (150 entries, 30 days). Wikimedia images load with `crossorigin="anonymous"` so they cache as real responses instead of quota-heavy opaque ones.
  - Then Serwist's `defaultCache`.
- **Offline queue:** answers and feed progress go into IndexedDB (`idb`, db `daily-spark`, store `items`, keyed by idempotency key) and are POSTed to `/api/outbox`. That's a plain route handler rather than Server Actions, because action IDs change on every deploy and queued items must survive an app update.
  - The queue flushes on start, on `online`, on focus and every 60 s.
  - A 401 or 5xx keeps everything queued. Invalid items and unknown questions are dropped.
  - The client sends `answeredAt`; the server accepts it if it's within 14 days and not in the future.
  - A pill shows "Offline" or "N to sync".
  - When a cached /today loads offline, the feed merges in answers still in the queue.
  - The `submitAnswer` / `saveProgress` server actions were removed.
- **Install:** an inline head script captures `beforeinstallprompt` before hydration. Settings has an "App" section with the install button, the iOS Share → Add to Home Screen hint, or a note that HTTPS is needed. The Done screen shows a compact version.
- **Icons:** generated with sharp by `scripts/generate-icons.mjs` (192, 512, maskable 512, apple-touch 180, favicon `src/app/icon.png`). iOS meta comes from `metadata.appleWebApp`.
- **Known limitations:**
  - Service workers and install need a secure context (HTTPS or localhost), so phone testing over `http://<LAN-IP>` won't exercise them.
  - Logout doesn't clear the cached pages (acceptable for a single-user device).

Phase 5 (polish), 2026-12-01:
- **More / Less like this:** a new `card_feedback` table (card_id, value ±1) so a vote can be changed or undone.
  - Each step multiplies the topic weight by 1.25 (or divides it), clamped to 0.2–5. Switching from More to Less applies 1.25⁻² in one go, and undoing restores the weight exactly.
  - Tapping the same button again undoes the vote.
  - Votes and saves go through the offline outbox (`feedback` / `favourite` item kinds), same as answers.
- **Favourites:** a Save button on every card. /favourites lists saved cards newest first; tap one to expand the full card.
- **Stats (/stats):**
  - Current streak is the hero number (consecutive finished feeds; today not being finished yet doesn't break it), plus the longest streak.
  - Tiles: cards read, quiz accuracy, due reviews, saved cards.
  - A 30-day activity strip (finished / started / none).
  - Accuracy by topic as thin single-hue bars with values and hover text.
  - "Cards read" counts every card of a finished feed, plus cards with an answered question in unfinished feeds.
  - Colours follow the reference data-viz palette: blue 450/200 in light mode, 400/600 in dark.
- **Settings:**
  - Daily feed: cards per day (1–10), reviews per day (0–30), card language (en, sl, de, it, fr, es, hr).
  - Topics: on/off switch and a weight slider on a log scale (×0.2–×5), showing each topic's pick chance and unread count. At least one topic must stay enabled.
  - Content: Generate now and the run log.
  - App: install.
  - Health: worker heartbeat, last content run, last backup, recent errors.
  - Account: sign out (moved out of the header). The header now has Review, Saved, Stats and Settings.
  - These settings use Server Actions; they're online-only by design.
- **Backups:** `scripts/backup.sh` (sqlite3 `.backup` + integrity check + gzip, keeps 14 days) writes to `data/backups/`. The worker runs it nightly at 02:30 (`BACKUP_CRON`) and records the result in `job_runs` (kind `backup`). Manual run: `docker compose exec worker node dist/worker.cjs --backup`. Filenames use container time (UTC).
- **Worker error logging:** pipeline, backup, startup, `uncaughtException` (then exit so Docker restarts it) and `unhandledRejection` failures are all written to `job_runs` and shown under Settings → Health. A heartbeat (`settings` key `system:worker_heartbeat`) every 5 minutes; 15 minutes of silence shows the worker as down. Docker logs are capped at 3 × 10 MB per container.
