# HIIT Clock Firebase Rebuild Plan

Written 2026-11-27. Working plan and progress tracker for rebuilding `www.hiitclock.com` on Next.js 16 + Firebase App Hosting inside `deltaepsilon/hiit-clock`.

Legacy 2019 app is preserved on the `archive-2019` branch (`origin/archive-2019`). Main build-out proceeds on `master`.

## Goal

Replace the 2019 Next.js 9 / RMWC static export with a fast, modern Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4 + shadcn/ui app on Firebase App Hosting, reusing the existing `quiver-hiit-clock` Firebase project so current users and their saved timers carry over with zero interruption.

## Decisions

| Date | Decision |
|---|---|
| 2026-11-27 | Same repo (`deltaepsilon/hiit-clock`). Legacy 2019 app preserved on `archive-2019`; rebuild on `master`. |
| 2026-11-27 | Local dev port: `3300` (registered in `quiver-hq/PROJECTS_SETUP.md`). |
| 2026-11-27 | Reuse existing Firebase project `quiver-hiit-clock` (Auth, Firestore, Storage). Zero user or data migration; do not interrupt live `www.hiitclock.com` users until cutover. |
| 2026-11-27 | Host on **Firebase App Hosting** (`output: "standalone"`, `apphosting.yaml` with `minInstances: 0`). Statically generate `/` and `/browse/*` presets; use SSR for dynamic shared timer links (`/timer` / `/t/[uid]/[timerId]`) and native `sitemap.ts`. |
| 2026-11-27 | **Keep cover & per-period image rendering and uploads.** ~9.2% of active timers in the last 12 months use images (27/294 timers; 458 files / 107.39 MB total in Storage). Drop `pica` in favor of native browser `createImageBitmap` + `OffscreenCanvas` WebP compression. |
| 2026-11-27 | **Drop ads entirely** (post-workout ad overlay, Reddit pixel, ad scripts). |
| 2026-11-27 | **Drop Chromecast entirely** (Google is sunsetting Cast support). Also drop RTDB live-sync plumbing (`/timer/chromecast`, `/timer/shared`, `user-owned-public`, `correctionMillis`). |
| 2026-11-27 | **Drop Facebook login from the new UI.** Only 4 Facebook sign-ins in the last 365 days (0 in last 90d; only 2 users accessed a saved timer). Preferred login: **Google + Email Magic Link** (plus Guest/`localStorage` mode). Prompt former Facebook users on `/login` to sign in with their Facebook email via Magic Link. Leave Facebook provider enabled in Firebase Auth until cutover so legacy app keeps working. |
| 2026-11-27 | **Drop Algolia** (and the deprecated Node 8 `algoliaSync` function). Replace preset/community search with static index + lightweight client search (`fuse.js` or native filter). |
| 2026-11-27 | **Retire legacy Node 14/Node 8 Cloud Functions** (`http`, `healthCheck`, `algoliaSync`, `fileDelete`). Next.js handles `sitemap.ts` and health checks natively; orphaned Storage images are deleted directly on timer save/delete (or via a single Node 22 function if needed). |
| 2026-11-27 | Stack: Bun (local dev) + Next.js 16 + React 19 + TypeScript + Tailwind v4 + shadcn/ui. Maintain `package-lock.json` (`npm ci`) for Firebase App Hosting builds, matching `calligraphy` and `k1`. |
| 2026-11-27 | **4-skin architecture (`classic` default + `instrument`, `sketchbook`, `riso`).** Launch with `classic` as default so existing users aren't jarred. Keep all timer engine, state, audio, Wake Lock, and data hooks headless. Use a two-tier skin system: `[data-skin="<name>"]` CSS tokens + `next/font/google` variables (with a pre-hydration inline script for zero flash) plus a lazy-loaded typed `SkinBundle` registry (`src/skins/{classic,instrument,sketchbook,riso}/`) matching the HTML reference specs in `docs/hiit-clock-skins/`. Persist `skin` in `localStorage` and Firestore user settings; track adoption in GA4. Maintain 100% feature parity across all 4 skins. |
| 2026-11-27 | **Analytics, SEO & GEO (LLM visibility) upgrade.** Replace dead Universal Analytics (`UA-6859198-23`) with GA4 (tracking workouts started/completed, timers created/shared, and `classic` / `instrument` / `sketchbook` / `riso` skin adoption). Ship full JSON-LD structured data (`WebApplication`, `CollectionPage`/`ItemList`, `HowTo`/`BreadcrumbList`, `FAQPage`), explicit AI/LLM crawler access in `robots.ts`, root `/llms.txt`, and static/SSR HTML on all public pages. |
| 2026-11-27 | **Phase 6: Gemini Flash Interactive Workout Chat + Cached Exercise Knowledge Base.** Add a multi-turn conversational workout coach (`POST /api/ai/workout`) to `/timer/create` and `/timer/edit` that asks brief clarifying questions when prompts are broad, generates structured intervals, and supports iterative edits. Add a global cached `exercises/{slug}` + `exercise_aliases/{phrase}` catalog (seeded offline from the top ~200 Firestore exercises) coded with `bodyRegions`, `primaryMuscles`, `secondaryMuscles`, `movementPattern` (`push`/`pull`/`hinge`/`squat`/etc.), `equipmentRequired`, form cues, and lightweight 2–4 frame looping WebP illustrations (not AI video). |
| 2026-11-27 | **Phase 7: Multi-Gym Equipment Profiles & Compatibility Search.** Canonical ~55-slug equipment taxonomy + commercial/home gym presets (`VASA Fitness`, `Life Time`, `Planet Fitness`, `LA Fitness`, `Hotel Gym`, `Home Gym`, etc.) stored under `users/{uid}/gyms/{gymId}`, editable via checklist chips or free-text Gemini parsing. Attach `gymId` + `equipmentRequired` to saved timers for Dashboard gym filtering, gym-aware chat workout generation (using muscle/movement coding), and deterministic public compatibility search + 1-click "Adapt for My Gym" swaps. |
| 2026-11-27 | **Phase 8: Workout Logging, Completion Tracking & Conversational Log Editing.** Keep timers as reusable templates and store completed runs in `users/{uid}/sessions/{sessionId}` with per-period `status` (`completed | partial | skipped`), `targetReps`, `actualReps`, `weight`/`weightUnit`, and `notes`. Support 1-tap "Mark All Completed", inline manual editing, and multi-turn Gemini Flash chat logging/editing (`POST /api/ai/workout-log`) for natural-language post-workout logging and retroactive fine-tuning (e.g., *"the last 3 sets were only 2 pullups"*). |

---

## Baseline Snapshot (`quiver-hiit-clock`, 2026-11-27)

| Area | Current State |
|---|---|
| **Firebase Project** | `quiver-hiit-clock` (Project #699614023089, "HiiT Clock Prod 2019") |
| **Auth** | 9,165 total accounts: 4,863 anonymous, 3,398 Google, 904 Facebook. 252 sign-ins in 2026 (17 in last 30d). Facebook: 0 in last 90d, 4 in last 365d (869/904 have email on file; 224 ever saved timers; 2 accessed a timer in last 365d). |
| **Firestore** | 5,101 timers total (`5,034` under `users/{uid}/timers/{timerId}` across 2,031 users + `67` under `users/shared-user/timers`). Last 30d: 14,274 reads, 714 writes. |
| **Storage** | `quiver-hiit-clock.appspot.com`: 458 user files, **107.39 MB** total. Uploads: 83 (2024), 28 (2025), 31 (2026). |
| **Hosting Traffic (30d)** | 1.29 GB total egress (`www.hiitclock.com`: 1.16 GB, `v2.hiitclock.com`: 70 MB, `hiitclock.com`: 27 MB). |
| **Cloud Functions** | `fileDelete`, `healthCheck`, `http` (Node 14 — past EOL); `mod-quiver-aloglia-sync-e531-algoliaSync` (Node 8 — past EOL). |
| **Est. App Hosting Cost** | **$0.00 – $0.50/month** at current volume (`minInstances: 0` + Artifact Registry image cleanup policy). |

---

## Firestore & URL Compatibility Contract

To avoid breaking existing users or inbound links from Google/Reddit/bookmarks:

1. **Firestore paths (unchanged):**
   - `profiles/{uid}` — user profile (`username`, etc.)
   - `users/{uid}/timers/{timerId}` — timer documents (`name`, `description`, `tags`, `periods[]`, `file`, `lastAccessed`, `isSearchable`, `uid`)
   - `users/shared-user/timers/{timerId}` — curated/shared timers
   - Existing period shape: `{ id, name, totalSeconds, type: "prepare" | "work" | "rest", file?: { downloadURL, storagePath, key, metadata } }`
2. **Legacy URL redirects / support:**
   - `/timer?id=<id>&userId=<uid>` and `/timer/play?id=<id>&userId=<uid>` must continue working (either directly or redirecting cleanly to `/t/[uid]/[id]`).
   - All 8 `/browse/*` routes (`/browse/crossfit`, `/browse/custom`, `/browse/fitness-blender`, `/browse/flexibility`, `/browse/kettlebell`, `/browse/powerlifting`, `/browse/stronglifts`, `/browse/tabata`) preserved for SEO.
   - `/dashboard`, `/settings`, `/login`, `/support`, `/timer/create`, `/timer/edit` preserved or cleanly redirected.
3. **Auth account linking:**
   - Verify whether `quiver-hiit-clock` Firebase Auth is set to single-account-per-email or multiple-accounts-per-email before shipping Magic Link. If single-account, signing in with a Facebook email via Magic Link automatically preserves the user's `uid` and timers.

---

## 4-Skin Architecture (`classic` | `instrument` | `sketchbook` | `riso`)

Reference HTML designs for all 14 screens of the three new skins are extracted under `docs/hiit-clock-skins/`:
- **`classic` (default):** 2019 dark charcoal (`#3d3b3c`), navy/red accents, bold display + monospace, classic striped progress bar.
- **`instrument` ("HC-20 Interval Unit"):** Matte hardware aluminum (`#d7d7d3`), tactile physical keycaps, recessed dark OLED screen (`#121212`), `Doto` + `IBM Plex Mono`, orange LEDs (`#ff4f00`), speaker-grille motif.
- **`sketchbook` ("Sketchbook OS"):** Warm paper (`#eeefe9`), crisp `1.5px` ink borders with hard offset shadows, retro OS window titlebars (`countdown.timer`, `up_next.txt`, `alerts.cfg`), `Bricolage Grotesque` + `JetBrains Mono`, stopwatch mascot SVG.
- **`riso` ("Riso Race Poster"):** Newsprint cream (`#f3eee2`), deep indigo ink (`#1b1b3a`) with heavy `3px` poster gridlines, overprinted `mix-blend-mode: multiply` `Anton` numerals, condensed uppercase `Archivo`.

### Implementation Strategy
1. **Headless Core (`src/core/`):** All timer calculations, playback engine, audio/flash/Wake Lock/Media Session, auth, Firestore/localStorage sync, and image compression live in skin-agnostic hooks. Route pages assemble a typed ViewModel (`PlayerViewProps`, `BuilderViewProps`, `SettingsViewProps`, etc.) and pass it to the active skin.
2. **Pre-Hydration Token Layer (`[data-skin]` + `next/font/google`):** All skin fonts are loaded via `next/font/google` CSS variables. A tiny inline script in `app/layout.tsx` reads `localStorage` (`hiit-skin`) before hydration and sets `document.documentElement.dataset.skin` so there is zero flash of the wrong skin on load. Also support `?skin=<id>` for preview/sharing.
3. **Typed Skin Registry (`src/skins/`):** Each skin implements a shared `SkinBundle` interface (9 screen components: `Landing`, `Browse`, `Login`, `Dashboard`, `Detail`, `Player`, `Builder`, `Settings`, `Support`). `classic` loads eagerly; `instrument`, `sketchbook`, and `riso` load lazily via `next/dynamic` so bundle size stays lean.
4. **Persistence & Telemetry:** `SkinProvider` persists the selection in `localStorage` and syncs to Firestore user settings (`profiles/{uid}` / settings doc) when signed in, firing GA4 `skin_change` events and updating the `skin` user property.

---

## Phased Plan

### Phase 0: Scaffold & App Hosting Baseline
- [x] Verify Firebase Auth email-uniqueness setting (single account per email confirmed) & enable Email Link (passwordless) sign-in in `quiver-hiit-clock`.
- [x] Clear legacy `app/` / Docker / nginx / certbot files on `master` (everything remains safely on `archive-2019`), keeping `app/data/` presets and `app/public/sounds/` + icons as source assets.
- [x] Scaffold Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4 + Bun on port `3300`.
- [x] Add `apphosting.yaml` (`minInstances: 0`), `output: "standalone"`, `package-lock.json` sync script (`bun run lock:npm`), and Firebase Emulator config for local dev.
- [ ] Provision Firebase App Hosting backend connected to `deltaepsilon/hiit-clock` (`master`) on a preview domain (e.g. `next.hiitclock.com` or default `*.hosted.app`) so `www.hiitclock.com` stays untouched.
- [ ] Configure Artifact Registry cleanup policy on `quiver-hiit-clock` (keep last 3 images).

### Phase 1: Core Timer Engine & Player
- [x] Port pure timer calculation utilities (`get-timer-cycles`, `get-current-period-stats`, `calculate-timer-total-seconds`, `seconds-to-duration`) to TypeScript with unit tests (`bun test`).
- [x] Build the interval playback engine (`useTimerEngine`): drift-corrected `performance.now()` / wall-clock ticking, Prepare / Work / Rest transitions, pause/resume/reset, skip ±10s, jump to period.
- [x] Build audio alert engine (Web Audio API + existing `double-chime.mp3`, `heartbeat.mp3`, `reverb-chime.mp3` with iOS/Safari audio unlock on user gesture) and 3-second visual flash alerts.
- [x] Add Screen Wake Lock (`navigator.wakeLock`), Media Session API (play/pause/next/prev controls), and keyboard + touch/swipe shortcuts.
- [x] Build responsive player UI (`/timer/play` and `/t/[uid]/[id]/play`) via the `SkinBundle` contract, starting with `classic` as default (`[data-skin="classic"]`): cycle + total progress bars, tap-to-cycle readout (`Countdown → Period → Cycle → Time → Description → Image`), upcoming-periods list, portrait/landscape layout, and optional cover/period image display.

### Phase 2: Preset Library, Landing Page, Analytics & SEO/GEO
- [x] Convert `app/data/*.json` (8 categories, ~67 presets) into typed static modules.
- [x] Build `/` landing page (clean, fast, ad-free, immediate "Start Quick Timer" / "Create Timer" + browse categories; run all published copy through `humanizer`).
- [x] Build statically generated `/browse/[category]` pages and preset detail pages with full server-rendered interval breakdowns (so non-JS and LLM crawlers see complete workout content).
- [x] **JSON-LD structured data:**
  - `WebApplication` / `SoftwareApplication` on `/`
  - `CollectionPage` + `ItemList` on `/browse/[category]`
  - `HowTo` (with ISO 8601 duration & interval steps) + `BreadcrumbList` on preset and shared timer detail pages
  - `FAQPage` on `/` and `/support`
- [x] **Crawlability & LLM/GEO discovery:**
  - `app/sitemap.ts` covering `/`, all 8 `/browse/*` categories, and all ~67 preset timer pages (replacing legacy Node 14 `http` sitemap function).
  - `app/robots.ts` explicitly allowing search and LLM crawlers (`Googlebot`, `GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Applebot-Extended`) on public routes while disallowing `/dashboard`, `/settings`, `/login`, `/timer/create`, `/timer/edit`.
  - Root `/llms.txt` summarizing HIIT Clock, workout categories, and direct links to popular preset timers.
  - Canonical URLs, Open Graph, and Twitter metadata on every public route.
- [x] **GA4 Analytics upgrade:** Replace dead `UA-6859198-23` with GA4; track core events (`timer_start`, `timer_complete`, `timer_create`, `timer_share`, `skin_change`) and set `skin` user property (`classic` / `modern`) to measure redesign adoption.
- [x] Add fast client-side search across presets (and user's own timers on `/dashboard`).

### Phase 3: Auth, Dashboard, Settings & Timer Builder
- [x] Implement Auth (`/login`): Guest (`localStorage`) by default, **Google** + **Email Magic Link** sign-in, anonymous-to-Google/Email upgrade flow, and a clear note for former Facebook users ("Used Facebook before? Enter your Facebook email for a sign-in link").
- [x] Implement `/dashboard`: reads `localStorage` timers for guests and `users/{uid}/timers` (Firestore) for signed-in users, with search, duplicate, delete, and share links.
- [x] Implement Timer Builder (`/timer/create`, `/timer/edit`):
  - Name, description, tags, public/shareable toggle.
  - Period list editor: add/edit/duplicate/reorder/bulk-edit Prepare, Work, Rest periods (plus quick templates like Tabata 20/10, EMOM, AMRAP).
  - Optional cover & per-period image uploader using native browser `createImageBitmap` + `OffscreenCanvas` -> WebP upload to `users/{uid}/{timerId}/{key}` in Firebase Storage, cleaning up removed Storage files on save/delete.
- [x] Implement `/settings`: username (`profiles/{uid}`), sound alerts toggle, flash alerts toggle, sound chime picker with live preview, and **4-way skin switcher** (`classic` / `instrument` / `sketchbook` / `riso`, persisted to `localStorage` and Firestore settings for adoption tracking).
- [x] Implement SSR shared timer detail page (`/t/[uid]/[id]` + legacy `/timer?id=...&userId=...` handler) with dynamic Open Graph metadata and one-click "Play" / "Clone to My Timers".

### Phase 4: Implement Additional Skins (`instrument`, `sketchbook`, `riso`)
- [x] Configure `next/font/google` for all skin typefaces (`Doto`, `IBM Plex Mono`, `Bricolage Grotesque`, `JetBrains Mono`, `Anton`, `Archivo`) and per-skin CSS token blocks in `src/styles/skins.css`.
- [x] Build `src/skins/instrument/` (all 9 screens + portrait/landscape/desktop player) matching `docs/hiit-clock-skins/instrument/`.
- [x] Build `src/skins/sketchbook/` (all 9 screens + stopwatch mascot SVG + portrait/landscape/desktop player) matching `docs/hiit-clock-skins/sketchbook/`.
- [x] Build `src/skins/riso/` (all 9 screens + multiply overprint numerals + portrait/landscape/desktop player) matching `docs/hiit-clock-skins/riso/`.
- [x] Visual parity & feature-parity check across all 4 skins (including switching skins live mid-session, keyboard/touch controls, image uploads, and multi-select period editing).

### Phase 5: PWA, Polish & Cutover
- [ ] Add PWA manifest + lightweight offline caching so workouts run reliably without signal.
- [ ] Tighten Firestore & Storage security rules (`storage.rules` currently allows any authenticated user to write any path — scope writes to `users/{uid}/**` while keeping reads public for shared timer images).
- [ ] End-to-end test against `quiver-hiit-clock` preview URL with existing legacy Google & Facebook-email accounts, legacy timers with period images, and legacy query-string URLs.
- [ ] Cut over `www.hiitclock.com` and `hiitclock.com` DNS to Firebase App Hosting.
- [ ] Post-cutover cleanup: disable Facebook provider in Firebase Auth, delete legacy Node 8/14 Cloud Functions (`fileDelete`, `healthCheck`, `http`, `algoliaSync`), and archive RTDB data if no longer needed.

### Phase 6: Gemini AI Workout Chat & Cached Exercise Guides
- [ ] **Phase 6A — Interactive Workout Chat Builder & Editor:**
  - Add Next.js API route `POST /api/ai/workout` backed by Gemini Flash with Structured Outputs (JSON Schema) and per-user/IP rate limiting.
  - Add an interactive chat drawer / command panel to `/timer/create` and `/timer/edit` with multi-turn session memory and Undo:
    - When the user gives a broad request (e.g., *"push and pull workout targeting upper and lower body"*), the coach asks brief clarifying questions (duration, work/rest ratio, intensity) before or alongside proposing a draft workout.
    - When the user gives concrete instructions or follow-ups (e.g., *"change rest periods to 90s and interleave with 30s air squats"*), it updates the live period list in place.
  - Auto-attach matching `exerciseSlug` references when generated periods match known exercises.
- [ ] **Phase 6B — Cached Exercise Knowledge Base (Muscles, Regions, Guides & Loops):**
  - Define Firestore collections `exercises/{slug}` (`displayName`, `category`, `movementPattern`: `push | pull | hinge | squat | lunge | carry | rotation | cardio | isometric`, `bodyRegions[]`: `upper-body | lower-body | core | posterior-chain | full-body`, `primaryMuscles[]`, `secondaryMuscles[]` e.g. `chest`, `upper-back`, `lats`, `shoulders`, `biceps`, `triceps`, `quads`, `hamstrings`, `glutes`, `calves`, `abs`, `obliques`, `lower-back`, `equipmentRequired[]`, `shortCue`, `steps[]`, `commonMistakes[]`, `animationUrl`) and `exercise_aliases/{normalizedPhrase} -> slug`.
  - Run a one-time offline seed script over the top ~150–200 real exercises mined from `quiver-hiit-clock` Firestore to populate canonical descriptions, muscle/body-region/movement-pattern metadata, synonym aliases, and consistent 2–4 frame looping WebP illustrations (`30–60 KB` each) in Firebase Storage.
  - Add `POST /api/ai/classify-exercise` (cache-first lookup -> Gemini Flash fallback for unseen exercises; returns `isExercise: false` for non-exercise names like `Round 1`, `Descanso`, `Switch`).
  - Surface an opt-in suggestion chip in the Period Sheet (*"Attach 'Back Squat' guide & animation?"*) and render the form guide, muscle tags, and looping illustration in Timer Detail and Player (including shared workouts).

### Phase 7: Multi-Gym Equipment Profiles & Compatibility Search
- [ ] Define canonical equipment taxonomy (~55 slugs across 6 zones: bodyweight/floor, free weights, functional/turf, cables/racks, strength machines, cardio) and static commercial/home gym templates (`VASA Fitness`, `Life Time`, `Planet Fitness`, `LA Fitness`, `Anytime Fitness`, `24 Hour Fitness`, `Equinox`, `CrossFit Box`, `Hotel Gym`, `Apartment Fitness Center`, `Home / Garage Gym`, `Bodyweight Only`).
- [ ] Build Gym Manager (`/gyms` or section in `/settings` + quick picker in `/dashboard` and `/timer/create`) backed by `users/{uid}/gyms/{gymId}` (`name`, `templateId?`, `equipment[]`, `constraints?`, `notes?`).
  - Users can start from a commercial brand preset and toggle individual equipment chips on/off (e.g., VASA minus `leg-press`, plus `weight-sled`).
  - Add free-text gym setup/editing via `POST /api/ai/parse-gym` (Gemini Flash parses plain English equipment descriptions into canonical slugs + constraints like `maxDumbbellLbs` for user confirmation).
- [ ] Connect Gyms to Interactive Workout Chat (`POST /api/ai/workout`):
  - Pass selected gym's `equipment[]` + `constraints` into chat context so a prompt like *"I'm at a VASA and want a push and pull workout targeting my upper and lower body"* asks any relevant clarifying questions and generates intervals using only available gear and balanced muscle/movement coverage.
  - Save `gymId` and `equipmentRequired[]` (plus aggregated `bodyRegions[]` / `primaryMuscles[]`) onto `users/{uid}/timers/{timerId}`.
- [ ] Add **Filter by Gym** pills on `/dashboard` (`All | Home Gym | My VASA | Life Time`) so users can quickly repeat workouts for whichever gym they're at.
- [ ] Build **Compatible Public Workout Search** on `/browse` / `/dashboard`:
  - Serve a lightweight cached public workout index (`equipmentRequired[]`, `bodyRegions[]`, `primaryMuscles[]`, `totalSeconds`, `tags`) for instant deterministic subset matching (`workout.equipmentRequired ⊆ userGym.equipment`, <10ms, zero AI cost at search time).
  - Surface *"Missing 1 item"* workouts with a 1-click **"Adapt for My Gym"** action that opens the workout chat to swap just the incompatible exercise(s).
  - Display `equipmentRequired` and targeted muscle/body-region badges on Timer Detail and public share pages.

### Phase 8: Workout Logging, Completion Tracking & Chat Log Editing
- [ ] Define `users/{uid}/sessions/{sessionId}` schema (and `localStorage` fallback for guests) keeping `users/{uid}/timers/{timerId}` clean as reusable templates:
  - Session metadata: `timerId`, `timerName`, `gymId?`, `startedAt`, `completedAt?`, `totalSecondsElapsed`, `notes?`.
  - Per-period `entries[]`: `periodIndex`, `periodId`, `periodName`, `exerciseSlug?`, `status` (`completed | partial | skipped`), `targetReps?`, `actualReps?`, `weight?`, `weightUnit` (`lb | kg`), `durationSeconds?`, `notes?`.
- [ ] Build **Post-Workout Completion & Log View** (triggered on timer finish, or accessible any time from History):
  - 1-tap **"Mark All Completed"** action plus per-period quick controls (`Full` / `Partial` / `Skipped`, reps, weight, notes).
  - Optional non-blocking tap during rest/pause in `/timer/play` to log a period on the fly.
- [ ] Add **Conversational Workout Log & Edit (`POST /api/ai/workout-log`)** backed by Gemini Flash with Structured Outputs:
  - Takes the session's period list + current `entries[]` + user chat turns and returns patched `entries[]` with Undo.
  - Handles both initial natural-language logging (*"finished all 10-rep sets at 10lbs, except set 4 was partial: 3 reps at 5lbs"*) and retroactive fine-tuning (*"mark all 20 sets of 3 pullups complete"* → *"actually the last 3 sets were only 2 pullups"*).
- [ ] Build **Workout History** (`/history` or tab on `/dashboard`) and **"Last Session" reference** on Timer Detail:
  - Filter past sessions by timer, date, or gym; reopen any past session to fine-tune entries manually or via chat.
  - Show previous reps/weights on Timer Detail so users know what they lifted last time before pressing Start.

---

## Progress Log

- **2026-11-27**: Added `projects/hiit-clock` submodule to `quiver-hq` on port `3300`, cut `archive-2019` branch, audited `quiver-hiit-clock` production usage (Auth, Firestore, Storage, Traffic, Facebook impact), and wrote this rebuild plan.
- **2026-11-27**: Completed Phase 0 scaffold on `master` — enabled Email Link auth on `quiver-hiit-clock`, preserved presets/sounds/icons, scaffolded Next.js 16 + Tailwind v4 + 4-skin token/font engine + `apphosting.yaml` + `package-lock.json`, verified `typecheck` and standalone `build`.
- **2026-11-27**: Completed Phases 1–4 on `master` — built headless timer engine (with `bun test` unit tests), audio/flash/Wake Lock/Media Session, preset catalog + SEO/GEO (`sitemap.xml`, `robots.txt`, `/llms.txt`, JSON-LD) + GA4 (`G-1LKFP2FCRH`), Auth (Google + Magic Link + Guest), Firestore + WebP Storage builder with multi-select & Period Sheet, SSR shared timer detail (`/t/[uid]/[id]` + legacy `/timer`), and all 4 skins (`classic`, `instrument`, `sketchbook`, `riso`). Verified with `bun test`, `tsc --noEmit`, `next build`, and Playwright E2E + visual screenshot audit across all 4 skins.
