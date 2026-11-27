# HIIT Clock — Design Handoff & Feature Inventory

Reference specification for designing the optional **Modern** skin (`[data-skin="modern"]`) of HIIT Clock (`www.hiitclock.com`) while maintaining **100% feature parity** with the **Classic** skin (`[data-skin="classic"]`).

All screenshots below were captured from live production (`https://www.hiitclock.com`) on 2026-11-27 and live in `docs/screenshots/`.

---

## 1. Dual-Skin Architecture Constraints

- **Classic is the default skin at launch** so returning users experience zero shock.
- **Modern is an opt-in skin** toggled from `/settings` (and optionally a subtle banner/pill), persisted to `localStorage` and Firestore user settings so adoption can be measured.
- **Strict feature parity:** Every screen, action, keyboard shortcut, gesture, and data field listed below must exist in both skins. The underlying timer engine, audio, Wake Lock, Media Session, auth, and Firestore hooks are headless and shared.
- **Token-first theming:** Colors, typography, radii, elevation, and spacing are scoped under `[data-skin="classic"]` and `[data-skin="modern"]` CSS variables (Tailwind v4 + shadcn/ui). Layout overrides are supported where the Modern skin intentionally rearranges a screen (especially the Timer Player, Landing, and Timer Builder).

---

## 2. Classic Visual Baseline (Reference Tokens)

| Token | Value | Usage |
|---|---|---|
| Canvas / Page Background | `#3d3b3c` | Main dark charcoal background |
| Primary (Navy) | `#011627` / `#2a3c4f` | Primary buttons, headers, PWA theme |
| Accent / Highlight (Red) | `#df2935` / `#a5000f` | Play button, FAB, warnings |
| Prepare Period | `#333333` (player) / `#ffbd00` (builder) | Warm-up / countdown |
| Rest Period | `#4f4f4f` | Rest interval rows |
| Work Cycle Palette (6 rotating) | `#ff5400`, `#f00081`, `#ffbd00`, `#109648`, `#1d4e89`, `#d15eff` | Cycle badges, progress bar stripes, active period headers |
| Display Font | `Prohibition` (condensed bold uppercase) | Headings, titles, cycle numbers |
| Body / Timer Font | `Antartican Mono` (monospace) | Timers, durations, lists, buttons |
| Max Content Width | `500px` (mobile-first single column) | Centered column on desktop |

---

## 3. Screen-by-Screen Feature Inventory

### 3.1 Landing Page (`/`)
- **Screenshots:** `screenshots/01-landing-mobile.png`, `screenshots/01-landing-desktop.png`
- **Features:**
  - Top-left auth CTA: `Login` (when logged out) or `Dashboard` (when signed in).
  - Hero wordmark (`HIIT CLOCK`) + primary CTA button: **+ Create A Timer** (`/timer/create`).
  - Curated category list (`Browse popular timers`) linking to all 8 preset categories:
    1. Kettlebell (`/browse/kettlebell`)
    2. Flexibility (`/browse/flexibility`)
    3. Fitness Blender (`/browse/fitness-blender`)
    4. CrossFit (`/browse/crossfit`)
    5. Powerlifting (`/browse/powerlifting`)
    6. Stronglifts (`/browse/stronglifts`)
    7. Tabata (`/browse/tabata`)
    8. Custom (`/browse/custom`)
  - Embedded overview video / feature walkthrough & marketing sections below the fold (SEO copy, feature highlights, FAQ/CTA).

### 3.2 Category Browse (`/browse/[category]`)
- **Screenshots:** `screenshots/02-browse-tabata-mobile.png`, `screenshots/02-browse-kettlebell-mobile.png`
- **Features:**
  - Top bar with back button, category title, and user/account avatar menu.
  - Searchable/filterable list of preset timers in that category.
  - Each row displays **total duration** (`MM:SS`), **timer name**, and chevron linking to Timer Detail (`/timer?id=...`).
  - Floating `+` FAB to create a new custom timer.

### 3.3 Login (`/login`)
- **Screenshots:** `screenshots/03-login-mobile.png`
- **Features (Updated for Rebuild):**
  - **Continue with Google** button.
  - **Email Magic Link** input + send link button (replaces Facebook login).
  - Helper notice for returning Facebook users: *"Used Facebook before? Enter your Facebook email above to get a sign-in link and keep your saved timers."*
  - **Guest Mode** button (anonymous/`localStorage` session) with clear note: *"Guests cannot upload images or share timers across devices."*
  - *(Removed: Facebook login button.)*

### 3.4 Dashboard (`/dashboard`)
- **Screenshots:** `screenshots/04-dashboard-mobile.png`
- **Features:**
  - Top bar: back/logo link to `/`, `DASHBOARD` title, and account avatar menu (links to `/settings`, `/support`, Sign Out / Link Google).
  - Live **Search** input with clear (`×`) button filtering user timers (and community/preset timers).
  - Chronological / searchable list of timers showing `MM:SS` duration, timer name, and chevron to open Timer Detail.
  - Floating `+` action button (FAB) to create a new timer (`/timer/create`).

### 3.5 Timer Detail (`/timer?id=<id>&userId=<uid>` / `/t/[uid]/[id]`)
- **Screenshots:** `screenshots/07-timer-detail-mobile.png`
- **Features:**
  - Top bar: back button, timer name, audio/settings shortcut.
  - Summary header: **Total Time** (`MM:SS`) and **Cycle Count** (e.g., `21 Cycles`).
  - Optional Markdown description + optional cover image (when uploaded).
  - Primary action row: **START** button (launches `/timer/play`) and **Share** button (copies shareable URL / invokes Web Share API).
  - Floating **Edit** FAB (for owned timers) or **Clone / Copy** FAB (for preset or other users' timers — duplicates into the user's account and opens `/timer/edit`).
  - Full scrollable **Cycles List**: color-coded numbered cycle blocks (`0` Prepare, `1..N` Work + Rest pairs) with each period's name and duration.

### 3.6 Timer Player (`/timer/play`) — Core Screen
- **Screenshots:**
  - Portrait: `screenshots/08-timer-play-portrait.png`
  - Landscape: `screenshots/08-timer-play-landscape.png`
  - Desktop: `screenshots/08-timer-play-desktop.png`
- **Layout:**
  - **Portrait:** Top bar → Dual progress bars → Large central readout → Upcoming periods preview (next 2–3 periods) → Bottom transport bar.
  - **Landscape:** Transport bar docks to a **vertical left rail**; right area expands for giant countdown + upcoming periods.
- **Features:**
  - **Top Bar:** Back button, timer title, Share button, Android Media Session toggle (headphone icon).
  - **Dual Progress Bars:**
    1. *Total workout progress bar* showing all color-coded work/rest stripes across the entire workout with elapsed overlay.
    2. *Current cycle progress bar* showing progress through the active work/rest cycle and remaining time (`:10`).
  - **Tap-to-Cycle Central Readout (6 modes):** Tapping the big countdown cycles through:
    1. `COUNTDOWN` — Large remaining time in current period + period name (default).
    2. `PERIOD` — Elapsed vs. total time of current period.
    3. `CYCLE` — Elapsed vs. total time of current cycle.
    4. `TIME` — Total workout elapsed vs. total duration.
    5. `DESCRIPTION` — Timer description (skipped automatically if empty).
    6. `IMAGE` — Current period's uploaded image (skipped automatically if none).
  - **Upcoming Periods List:** Shows current cycle + upcoming 1–2 periods with color badges so the athlete knows what's next without scrolling.
  - **Transport Controls:** Previous / Rewind (`-10s` or previous period), **Play / Pause** (prominent center button), Next / Skip (`+10s` or next period).
  - **Non-visual / Feedback Features to Support:**
    - **Visual Flash Alert:** Full-screen pulse/flash during the final 3 seconds of a period (when enabled in Settings).
    - **Sound Alerts:** Chime on period transitions + 3-second countdown ticks (respecting Settings).
    - **Screen Wake Lock:** Keeps screen awake while playing.
    - **Keyboard & Touch Gestures:** Spacebar play/pause, arrow keys skip, swipe left/right, long-press reset.
    - **Media Session API:** Lock-screen / Bluetooth headphone play/pause/skip controls.
  - *(Removed: Post-workout advertisement overlay, Chromecast cast button.)*

### 3.7 Timer Create & Edit (`/timer/create`, `/timer/edit`)
- **Screenshots:**
  - Builder form: `screenshots/09-timer-create-mobile.png`
  - Multi-select mode: `screenshots/09-timer-create-multiselect.png`
- **Features:**
  - **Metadata Section:**
    - Timer `Name` input (required).
    - `Description` textarea (supports Markdown).
    - **Cover Image Upload** dropzone (signed-in users: drag/drop or tap to upload, client-side WebP resize; guests: prompt to log in to upload).
    - `Publicly Searchable` checkbox toggle.
  - **Periods List:**
    - Always starts with the `Prepare` period (`00:10` default, editable).
    - Each period row shows duration (`MM:SS`), period name/type color bar (`Prepare` / `Work` / `Rest`), optional period image thumbnail, and `+` button to add a period directly below.
    - Tapping a period opens the **Period Sheet** (drawer/modal) to edit:
      - Period name
      - Period type (`work` / `rest` / `prepare`)
      - Duration (minutes + seconds)
      - Optional **per-period image upload** (with preview & remove)
    - Drag/reorder and duplicate support.
  - **Multi-Select Mode (`Toggle` button):**
    - Enables checkboxes on period rows and reveals `MultiSelectControls` bar: Select All, Duplicate Selected, Delete Selected, Move Up/Down (essential for building 10–20 round workouts quickly).
  - **Form Actions & Validation:**
    - `Delete` button with two-step confirmation (`Delete` → `Confirm`).
    - `Toggle` button (multi-select mode).
    - `Save` button (disabled until dirty and valid; shows inline error e.g. *"At least one period is required"*).

### 3.8 Settings (`/settings`)
- **Screenshots:** `screenshots/05-settings-mobile.png`
- **Features:**
  - Back button to `/dashboard`.
  - **Account section:**
    - Guest users: **Link Account** CTA (Google / Magic Link) to save timers across devices.
    - Signed-in users: `Username` text field (auto-saves to `profiles/{uid}`).
  - **Alert Toggles:**
    - `Sound Alerts` switch.
    - `Flash Alerts` switch.
  - **Sound Selection (Radio group with live audio preview on select):**
    - `Chime` (`double-chime.mp3`)
    - `Heartbeat` (`heartbeat.mp3`)
    - `Reverb` (`reverb-chime.mp3`)
  - **NEW — Appearance / Skin Switcher:**
    - `Classic` (default) vs. `Modern` toggle, persisted to `localStorage` and Firestore settings.

### 3.9 Support (`/support`)
- **Screenshots:** `screenshots/06-support-mobile.png`
- **Features:**
  - Help / FAQ content, usage tips (gestures, keyboard shortcuts, PWA install), and contact/feedback link.

---

## 4. Explicitly Removed Features (Do Not Design)

- **All advertisements** (post-workout ad modal, ad banners, Reddit pixel).
- **Chromecast** (Cast button in top bar, `/timer/chromecast` receiver view, `/timer/shared` live-sync view).
- **Facebook Login** button on `/login`.
- **Algolia** search branding/attribution.

---

## 5. Deliverables for the Design Agent

1. **Modern Skin Token Spec (`[data-skin="modern"]`):** Color palette (dark-first + optional light mode if desired, preserving high-contrast readability from 10 feet away during a workout), typography pairing, spacing, border radii, and the 6-color (or refreshed) work-cycle palette.
2. **Screen Designs (Mobile `390×844` primary, plus Landscape `844×390` for Player and Desktop `1280×800` for Landing/Player):**
   - Landing (`/`)
   - Category Browse (`/browse/[category]`)
   - Login (`/login` — Google + Magic Link + Guest + Facebook-email migration note)
   - Dashboard (`/dashboard`)
   - Timer Detail (`/timer`)
   - Timer Player (`/timer/play` — portrait, landscape, desktop, plus visual flash state & image-mode readout state)
   - Timer Builder (`/timer/create` — default state, Period Edit sheet/modal, Multi-Select batch bar)
   - Settings (`/settings` — including the Classic/Modern skin switcher)
   - Support (`/support`)
3. **Component States:** Empty states (new guest dashboard), validation errors, saving/loading states, delete confirmation, and cover/period image upload states (empty, uploading, preview, guest-locked).
