# Changelog

All notable changes to **GRames** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [2.3.0] — 2026-12-12 (GRames Aim Trainer, Inches/360° FPS Calculator & GBA Auto-Boot)

### Added
- **GRames Aim Trainer (`/aim`)**: Dedicated 3D first-person perspective aim trainer powered by HTML5 Canvas + analytical ray-sphere hit detection, Raw Input Pointer Lock (`unadjustedMovement: true` with 2D fallback), adjustable DPI & sensitivity matched to 16 FPS game profiles, custom crosshairs, procedural audio feedback, 6 drills (Gridshot Ultimate, Sixshot Precision, Spidershot Flick, Strafe Track, Target Switch, Headshot Reflex), Bronze-to-Radiant ranks, and 2 new Trophy Cabinet achievements.
- **Standalone Inches/360° Sensitivity Calculator (`/sensitivity`)**: Dedicated FPS sensitivity and physical turn-distance calculator covering 16 popular shooters (VALORANT, CS2, Overwatch 2, Apex Legends, Call of Duty, Fortnite, Rainbow Six Siege with Default `0.02` & Kixstar `0.00223` multipliers, Marvel Rivals, THE FINALS, non-linear exponential PUBG, Quake, TF2, Halo Infinite, Destiny 2, Rust, Battlefield 2042). Includes Windows 1/11–11/11 pointer scaling, Raw Input toggle, Mouse Acceleration velocity curve lab (Off, Windows EPP, RawAccel Linear), 0% Monitor Distance Vertical (MDV) FOV conversion, reverse `in/360°` / `cm/360°` solver, interactive mousepad & pro-range visualizer, and 1-click launch into GRames Aim Trainer.
- **Direct `.zip` ROM Support & Private Auto-Boot (`/frlg`)**: Added a zero-dependency client-side ZIP extractor (`app/lib/rom-archive.ts`), GBA header reader, direct playback for LeafGreen / FireRed v1.1 / custom `.gba` cartridges alongside automatic `frlgPlus.bps` patching for FireRed v1.0, multi-cartridge local IndexedDB shelf, and an Auto-Boot toggle that launches your locally cached ROM automatically on visit.
- **Prominent Homepage Top CTAs**: Added a bold top launch button for **GRames Aim Trainer** alongside a separate button for the **Inches/360° Calculator** on `/` and quick header shortcuts in `AppShell`.

---

## [2.2.0] — 2026-12-12 (Google SEO, Static Pre-Rendering & QA Polish)

### Added
- **Static Pre-Rendering (`prerender`)**: All 10 routes (`/`, `/frlg`, `/memory`, `/flaggame`, `/country`, `/simon`, `/whogoesfirst`, `/reflex`, `/2048`, `/stats`) now pre-render full crawlable static HTML at build time instead of a client-only loading shell.
- **Per-Route SEO & Structured Data (`app/lib/seo.ts`)**: Unique `<title>`, meta descriptions, keywords, `<link rel="canonical">` targeting `https://grames.jogr.tech`, Open Graph, Twitter Cards, and Schema.org `WebSite` / `ItemList` / `VideoGame` JSON-LD across every route.
- **Crawl & Social Assets**: Added plain-text `public/robots.txt`, `public/sitemap.xml`, `public/site.webmanifest`, and a bespoke 1200×630 branded `public/og-card.png` social preview card.

### Fixed
- **Hydration Consistency (React #418)**: Replaced non-deterministic initial render state (`loadStats()`, `Math.random()`, `Date.now()`) across routes and `AppShell` with deterministic defaults hydrated in `useEffect`.
- **Mobile Accessibility**: Added `aria-label="Games menu"` and `aria-haspopup="menu"` to the header Games switcher button (which hides its text label below `sm`), plus an accessible label on the Trophy Cabinet header link.
- **Stale Metadata & Copy**: Updated `og:description`, GitHub repo description, home lobby version badge, and README achievement/route counts to reflect all 8 cabinets (FRLG+ 1.5.1 + 7 mini-games) and 11 achievements.

---

## [2.1.0] — 2026-12-12 (Custom Domain & FRLG+ 1.5.1 Handheld Console)

### Added
- **Featured FRLG+ 1.5.1 Handheld Console (`/frlg`)**: Front-and-center GBA emulator powered by EmulatorJS (`mGBA` WebAssembly core) inside a custom 2027 handheld console bezel with fullscreen, save states, SRAM battery saves, fast-forward, and USB/Bluetooth controller support.
- **Built-In Beat BPS1 Patcher (`app/lib/bps-patcher.ts`)**: Pure TypeScript client-side BPS1 patcher with full CRC32 verification bundled with Deokishisu's official `frlgPlus.bps` v1.5.1 patch. Dropping a clean FireRed USA v1.0 backup (`DD88761C`) automatically patches and boots FRLG+ 1.5.1 (`964763C0`).
- **IndexedDB Cartridge Vault (`app/lib/rom-vault.ts`)**: Caches the user's patched cartridge privately in-browser for 1-click resume and `.gba` export.
- **Custom Domain (`grames.jogr.tech`)**: Connected `grames.jogr.tech` via Vercel + GoDaddy DNS with automatic SSL.

---

## [2.0.0] — 2026-12-12 (The 2027 Arcade Overhaul)

### Added
- **Country Silhouette (`/country`)**: Implemented from `ideas.txt` with 52 geographically accurate Natural Earth SVG country outlines, progressive hints (Continent, Capital, Clue), 10-Round Challenge & Endless modes, and 4-Choice or Pro Type autocomplete input.
- **Simon Pulse (`/simon`)**: Implemented from `ideas.txt` with 4 glowing neon pads, live Web Audio harmonic tones, Classic / Turbo / Mirror (reverse!) modes, and keyboard shortcuts (`Q/W/A/S`, `1–4`, Arrow keys).
- **Who Goes First (`/whogoesfirst`)**: Implemented from `ideas.txt` with customizable 2–8 player rosters, neon color customization, spotlight spin winner selection, full turn-order shuffle, and an interactive Orb Touch Pad.
- **Reflex Arena (`/reflex`)**: Brand-new 2027 game featuring a 5-round millisecond Lightning Reflex timer (with false-start detection & split chart) plus a 30-second neon Target Grid sprint.
- **Neon 2048 (`/2048`)**: Brand-new 2027 sliding-tile puzzle with Arrow/WASD & mobile swipe support, 1-step Undo, Endless mode past 2048, and pitch-scaled merge audio.
- **Trophy Cabinet (`/stats`) & Achievements**: LocalStorage-backed high scores across all 7 games plus 10 unlockable achievements with toast notifications.
- **Web Audio Synth Engine (`app/lib/sound.ts`)**: Zero-dependency procedural arcade sound effects with persistent mute toggle.
- **HTML5 Canvas Confetti (`app/components/ConfettiBurst.tsx`)**: Smooth 60fps particle celebration replacing the legacy stretched GIF overlay.
- **Engineering & CI Foundation**: Added pure testable engine modules under `app/lib/`, Vitest unit test suite (`tests/engines.test.ts`), GitHub Actions CI workflow (`.github/workflows/ci.yml`), `CONTRIBUTING.md`, `LICENSE`, and issue/PR templates.

### Changed
- **Complete 2027 UI Redesign**: Replaced legacy CSS and `window.location.href` navigation with a unified glassmorphic neon-arcade shell (`AppShell`), category-filtered lobby, quick game switcher, proper `<Link>` client routing, and `HydrateFallback`.
- **Memory Flip (`/memory`)**: Rebuilt with immutable state, 4 icon themes, combo streak tracking, move timer, 1–3 star ratings, and personal best persistence.
- **Flag Blitz (`/flaggame`)**: Rebuilt with crisp SVG flags (`flagcdn` + emoji fallback), region filters, Blitz (3 lives + time bonus), Zen practice, 15-flag Speedrun, and keyboard shortcuts (`1–4`).
- **Removed unused legacy dependencies**: Cleaned up `react-timer-hook` and `react-twemoji` in favor of native timers and crisp SVG flags.

### Fixed
- Fixed Memory Flip bug where clicking an already-flipped card could match it with itself.
- Fixed Memory Flip difficulty label showing `"Hard"` for `"Expert"` (12 pairs).
- Fixed Flag Game distractor generator that could occasionally produce duplicate answer buttons.
- Fixed uncleaned `setTimeout` timers on unmount and eliminated the Remix/React Router `HydrateFallback` console warning.

---

## [1.0.0] — 2025-04-30 (Original College Release)

### Added
- Initial React Router v7 + Tailwind CSS v4 deployment on Vercel (`grames.vercel.app`).
- Original **Memory Flip** card game with 4 difficulty options and Twemoji icons.
- Original **Guess the Flag** multiple-choice game with countdown bar.
- Custom GRames branding (`toplogo.png`, `icon.png`, `favicon.ico`) and `ideas.txt` roadmap.
