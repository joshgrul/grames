# Changelog

All notable changes to **GRames** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## 2026-12-21 · Play with friends

- Added Beacon Lines and Circuit Chase, two original games for two players online or on one device.
- Share a private match link and confirm your friend's reply in the original tab. Online matches use a direct browser connection and both players keep their tabs open.
- Add friends by exchanging friend cards. Nicknames and friends are saved in the current browser.

## 2026-12-21 · Hosted Flash Arcade

- Added original Flash games from Flipline Studios, GamesButler and Not Doppler under their website hosting grants. Play Papa's restaurant games, Jacksmith, Duck Life 4, Factory Balls 3 and more directly on GRames.
- Added local play links beside matching Coolmath listings. The official external destinations remain available.
- Serve the Ruffle player and original game files from GRames. Keep published game files out of the source repository and verify downloads against pinned checksums.

## 2026-12-21 · Browser arcade and Coolmath directory

- Redesigned the homepage with a featured game, compact game tiles, genre shortcuts and separate links for play on GRames and external games.
- Added Comet Courier, an original turn-based cargo puzzle with keyboard and touch controls and local best moves.
- Expanded the Coolmath directory from 275 to 2,445 official destinations. Added alphabetical browsing, genre filters, pagination and labels for entries marked unavailable by Coolmath.

## Coolmath homepage feature

- Make Coolmath favorites the first section on the homepage and the first link in the arcade navigation.
- Feature Bloxorz on the homepage with a direct link to the official Coolmath Games page.

## 2026-12-20 · Open-source links and local FRLG+ patching

- Open the public source from the arcade header. Find the MIT license and contribution guide in the footer.
- Follow the same locked installation and checks used by the project’s build workflow.
- Distinguish the project license from game and media credits. Correct the uCity Advance code license and identify separate music and artwork terms.
- Update the BPS specification link and Skyland source link. Keep the existing save keys and original copyright notice.
- Replace the bundled FRLG+ patch with the [author’s release page](https://github.com/Deokishisu/FRLG-Plus/releases/tag/v1.5.1) and a local file picker. Verify the file before applying it. Existing local cartridges can still resume.

## [2.5.0] · 2026-12-20 · 2010s Web Classics

### Added

- [Play 19 open-source browser games](https://grames.jogr.tech/classics), including 2048, 2584, Hextris, A Dark Room and HexGL. Each game has a shareable link, control guide, fullscreen option and creator credits.
- [Find 275 Coolmath favorites](https://grames.jogr.tech/classics?shelf=coolmath) in a searchable directory of official game pages. Search handles spaces, ampersands and apostrophes.
- Filter by genre or touch controls, pick a random game or return to the last title played. Launching a built-in game unlocks Computer Lab Legend.

### Changed

- Verify the pinned game downloads at build time. Remove remote loaders and keep separate storage for legacy games that use the same save keys.
- Improve narrow-screen navigation and add the collection to the homepage, menu, sitemap and prerendered routes.

---

## [2.4.0] · 2026-12-12 (Instant-Play GBA Homebrew Arcade, Emulator Speed/Mods & Auto-Save States)

### Added
- **Standalone GBA Homebrew Arcade (`/homebrew`)**: Completely separate from the `/frlg` FireRed & LeafGreen+ launcher, shipping **10 GBA homebrew cartridges** (`public/roms/*.zip` with full attributions in `public/roms/LICENSES.md`) ready for instant 1-click browser play with zero manual ROM uploads: *Butano Fighter*, *Varooom 3D*, *Skyland*, *Blind Jump*, *The Hat Chooses the Wizard*, *The Purple Night*, *uCity Advance*, *Attack on Voxelburg*, *MeteoRain*, and *GRIMLIGHT: The Hollow Bell*.
- **Full Emulator Speed, Rewind & Mod Controls**: Upgraded `public/emulator-frame.html` with a live bidirectional control bridge supporting slow motion (`0.25×`, `0.5×`), normal (`1×`), fast-forward (`1.5×`, `2×`, `3×`, `4×`, `MAX`, plus custom `0.25×–8×` slider and `[` / `]` / `\` hotkeys), real-time hold-to-rewind (`Backspace` or button), pause/resume, reset, volume/mute, PNG screenshots, 7 WebGL CRT/Smooth shaders + GBA LCD pixel-grid overlay, and a per-game GameShark / Action Replay / CodeBreaker cheat mod manager.
- **Automatic Leave & Return Save States (`app/lib/emulator-state-vault.ts`)**: Shared same-origin IndexedDB state persistence (`grames_emulator_states_v1`) that automatically captures your exact frame every 8 seconds, on tab hide (`visibilitychange`), page unload (`pagehide`), pause, React route navigation away, and before cartridge hot-swaps · then automatically restores your last played game and exact save state when you return. Includes 3 manual quick-save slots per cartridge plus `.state` import/export and `.sav` SRAM export.
- **Vitest ROM Integrity & Mod Engine Suite**: Added automated tests verifying all 10 bundled `.zip` ROMs extract cleanly to valid GBA `0x96` cartridges alongside speed-mode mapping, cheat normalization, and save-state formatting checks.

---

## [2.3.0] · 2026-12-12 (GRames Aim Trainer, Inches/360° FPS Calculator & GBA Auto-Boot)

### Added
- **GRames Aim Trainer (`/aim`)**: Dedicated 3D first-person perspective aim trainer powered by HTML5 Canvas + analytical ray-sphere hit detection, Raw Input Pointer Lock (`unadjustedMovement: true` with 2D fallback), adjustable DPI & sensitivity matched to 16 FPS game profiles, custom crosshairs, procedural audio feedback, 6 drills (Gridshot Ultimate, Sixshot Precision, Spidershot Flick, Strafe Track, Target Switch, Headshot Reflex), Bronze-to-Radiant ranks, and 2 new Trophy Cabinet achievements.
- **Standalone Inches/360° Sensitivity Calculator (`/sensitivity`)**: Dedicated FPS sensitivity and physical turn-distance calculator covering 16 popular shooters (VALORANT, CS2, Overwatch 2, Apex Legends, Call of Duty, Fortnite, Rainbow Six Siege with Default `0.02` & Kixstar `0.00223` multipliers, Marvel Rivals, THE FINALS, non-linear exponential PUBG, Quake, TF2, Halo Infinite, Destiny 2, Rust, Battlefield 2042). Includes Windows 1/11–11/11 pointer scaling, Raw Input toggle, Mouse Acceleration velocity curve lab (Off, Windows EPP, RawAccel Linear), 0% Monitor Distance Vertical (MDV) FOV conversion, reverse `in/360°` / `cm/360°` solver, interactive mousepad & pro-range visualizer, and 1-click launch into GRames Aim Trainer.
- **Direct `.zip` ROM Support & Private Auto-Boot (`/frlg`)**: Added a zero-dependency client-side ZIP extractor (`app/lib/rom-archive.ts`), GBA header reader, direct playback for LeafGreen / FireRed v1.1 / custom `.gba` cartridges alongside automatic `frlgPlus.bps` patching for FireRed v1.0, multi-cartridge local IndexedDB shelf, and an Auto-Boot toggle that launches your locally cached ROM automatically on visit.
- **Prominent Homepage Top CTAs**: Added a bold top launch button for **GRames Aim Trainer** alongside a separate button for the **Inches/360° Calculator** on `/` and quick header shortcuts in `AppShell`.

---

## [2.2.0] · 2026-12-12 (Google SEO, Static Pre-Rendering & QA Polish)

### Added
- **Static Pre-Rendering (`prerender`)**: All 10 routes (`/`, `/frlg`, `/memory`, `/flaggame`, `/country`, `/simon`, `/whogoesfirst`, `/reflex`, `/2048`, `/stats`) now pre-render full crawlable static HTML at build time instead of a client-only loading shell.
- **Per-Route SEO & Structured Data (`app/lib/seo.ts`)**: Unique `<title>`, meta descriptions, keywords, `<link rel="canonical">` targeting `https://grames.jogr.tech`, Open Graph, Twitter Cards, and Schema.org `WebSite` / `ItemList` / `VideoGame` JSON-LD across every route.
- **Crawl & Social Assets**: Added plain-text `public/robots.txt`, `public/sitemap.xml`, `public/site.webmanifest`, and a bespoke 1200×630 branded `public/og-card.png` social preview card.

### Fixed
- **Hydration Consistency (React #418)**: Replaced non-deterministic initial render state (`loadStats()`, `Math.random()`, `Date.now()`) across routes and `AppShell` with deterministic defaults hydrated in `useEffect`.
- **Mobile Accessibility**: Added `aria-label="Games menu"` and `aria-haspopup="menu"` to the header Games switcher button (which hides its text label below `sm`), plus an accessible label on the Trophy Cabinet header link.
- **Stale Metadata & Copy**: Updated `og:description`, GitHub repo description, home lobby version badge, and README achievement/route counts to reflect all 8 cabinets (FRLG+ 1.5.1 + 7 mini-games) and 11 achievements.

---

## [2.1.0] · 2026-12-12 (Custom Domain & FRLG+ 1.5.1 Handheld Console)

### Added
- **Featured FRLG+ 1.5.1 Handheld Console (`/frlg`)**: Front-and-center GBA emulator powered by EmulatorJS (`mGBA` WebAssembly core) inside a custom 2027 handheld console bezel with fullscreen, save states, SRAM battery saves, fast-forward, and USB/Bluetooth controller support.
- **Built-In Beat BPS1 Patcher (`app/lib/bps-patcher.ts`)**: Pure TypeScript client-side BPS1 patcher with full CRC32 verification bundled with Deokishisu's official `frlgPlus.bps` v1.5.1 patch. Dropping a clean FireRed USA v1.0 backup (`DD88761C`) automatically patches and boots FRLG+ 1.5.1 (`964763C0`).
- **IndexedDB Cartridge Vault (`app/lib/rom-vault.ts`)**: Caches the user's patched cartridge privately in-browser for 1-click resume and `.gba` export.
- **Custom Domain (`grames.jogr.tech`)**: Connected `grames.jogr.tech` via Vercel + GoDaddy DNS with automatic SSL.

---

## [2.0.0] · 2026-12-12 (The 2027 Arcade Overhaul)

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

## [1.0.0] · 2025-04-30 (Original College Release)

### Added
- Initial React Router v7 + Tailwind CSS v4 deployment on Vercel (`grames.vercel.app`).
- Original **Memory Flip** card game with 4 difficulty options and Twemoji icons.
- Original **Guess the Flag** multiple-choice game with countdown bar.
- Custom GRames branding (`toplogo.png`, `icon.png`, `favicon.ico`) and `ideas.txt` roadmap.
