# GRames 2027

[![Live Demo](https://img.shields.io/badge/Live%20Demo-grames.jogr.tech-7c3aed?style=for-the-badge&logo=vercel)](https://grames.jogr.tech)
[![React 19](https://img.shields.io/badge/React-19-3b82f6?style=for-the-badge&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-2563eb?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-06b6d4?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com)
[![CI](https://github.com/joshgrul/grames/actions/workflows/ci.yml/badge.svg)](https://github.com/joshgrul/grames/actions/workflows/ci.yml)

**GRames** started as a college project with two games and a list of ideas. Today it includes original arcade games, a 3D aim trainer, a sensitivity calculator, Game Boy Advance homebrew and a [2010s browser game collection](https://grames.jogr.tech/classics).

Play it live at **[grames.jogr.tech](https://grames.jogr.tech)** (also mirrored at [grames.vercel.app](https://grames.vercel.app)).

---

## Arcade Lineup

| Game | Category | Status | Highlights |
| --- | --- | --- | --- |
| **GRames Aim Trainer** (`/aim`) | FPS | Featured | True 3D perspective arena with Raw Input Pointer Lock (`unadjustedMovement`), adjustable DPI & per-game sensitivity, custom crosshairs, and 6 drills (Gridshot, Sixshot, Spidershot, Strafe Track, Target Switch, Headshot Reflex) |
| **Inches/360° Calculator** (`/sensitivity`) | FPS | New in 2027 | Dedicated FPS sensitivity & turn-distance calculator across 16 popular games (Valorant, CS2, Overwatch 2, Apex, CoD, Fortnite, R6 Siege, Marvel Rivals, THE FINALS, PUBG, etc.) with Windows 1/11–11/11 scaling, Raw Input, Mouse Accel curves, mousepad visualizer, and 0% MDV FOV matching |
| **GBA Homebrew Arcade** (`/homebrew`) | Emulator | New in 2027 | 10 built-in open-source GBA cartridges ready to play immediately (Butano Fighter, Varooom 3D, Skyland, Blind Jump, uCity Advance, The Purple Night, The Hat Chooses the Wizard, Attack on Voxelburg, MeteoRain, GRIMLIGHT) with 0.25×–8×/MAX speed mods, real-time rewind, CRT/LCD shaders, cheat code injection, 3 quick-save slots, and automatic leave-and-return save states |
| [**2010s Web Classics**](https://grames.jogr.tech/classics) | Classics | New in v2.5 | Play 19 open-source games here or search 275 [official Coolmath destinations](https://grames.jogr.tech/classics?shelf=coolmath). |
| **FRLG+ 1.5.1 Handheld** (`/frlg`) | Emulator | Featured | Separate built-in mGBA WebAssembly console with `.gba` & `.zip` drop-in, automatic client-side `frlgPlus.bps` patching, private IndexedDB auto-boot cartridge vault, save states, fast-forward & gamepad support |
| **Memory Flip** (`/memory`) | Memory | Upgraded | 4 grid difficulties (Easy to Expert), 4 themed card packs, combo streaks, star ratings, and speed timers |
| **Flag Blitz** (`/flaggame`) | Geography | Upgraded | 100+ crisp SVG flags, region filters, Blitz (3 lives + speed bonus), Zen practice, 15-flag Speedrun, keys `1–4` |
| **Country Silhouette** (`/country`) | Geography | Built from `ideas.txt` | 52 real Natural Earth SVG outlines, progressive hints (continent, capital, clue), 4-choice & Pro Type autocomplete |
| **Simon Pulse** (`/simon`) | Memory | Built from `ideas.txt` | Web Audio API harmonic synth pads, Classic / Turbo / Mirror (reverse!) modes, keyboard & mouse/touch controls |
| **Who Goes First** (`/whogoesfirst`) | Party | Built from `ideas.txt` | 2–8 customizable colored players, spotlight winner spin, full turn-order generator, and interactive Orb Touch Pad |
| **Reflex Arena** (`/reflex`) | Speed | New in 2027 | 5-round millisecond reaction test with false-start detection & splits + 30-second neon Target Grid sprint |
| **Neon 2048** (`/2048`) | Strategy | New in 2027 | Arrow/WASD + touch-swipe sliding tiles, harmonic merge audio, 1-step Undo, Endless mode past 2048 |

---

## 2010s Web Classics

[Play 2048](https://grames.jogr.tech/classics?game=2048-classic) or [try the Fibonacci variant](https://grames.jogr.tech/classics?game=2584). The collection includes other games from the same era, even if they never appeared on Coolmath. Games load on demand. Each game that uses browser storage gets a separate set of keys, so an old reset button only clears its own progress.

[Coolmath favorites](https://grames.jogr.tech/classics?shelf=coolmath) is a separate directory. Its links open the official pages in a new tab. Some favorites were first released before 2010. No third-party catalog artwork, games or site code came from Coolmath.

### Preparing the games

The first dev, test or production build downloads pinned game archives and dependencies, checks their SHA-256 digests and prepares the playable files in the ignored directory `public/classics/<id>`. Later runs reuse verified files in `node_modules/.cache/grames-classics`. The browser serves games locally from GRames. No build scripts from the game archives run.

- See the [manifest](scripts/classics/archives.json), [compatibility changes](scripts/classics/prepare.mjs), [game credits](public/classics/LICENSES.md) and [dependency notices](public/classics/NOTICES.txt).
- When updating a game, review the source, asset rights and any remote requests before changing the pinned revision and digest. Rebuild and check gameplay on a fresh install. A mismatched download stops the build.
- WebGL games such as HexGL need browser support for hardware-accelerated graphics. The touch filter lists games with touch or tap controls. Some titles work best with a physical keyboard and mouse.

## Platform Features

- **Unified 2027 Arcade Shell**: Persistent glassmorphic navigation, instant client-side routing (`React Router v7`), quick game switcher, and mobile-first responsive layouts.
- **Zero-Asset Web Audio Engine (`app/lib/sound.ts`)**: All UI clicks, card flips, Simon harmonies, 2048 merge pitches, and win fanfares are synthesized live via the Web Audio API with a global mute toggle.
- **Trophy Cabinet (`/stats`)**: LocalStorage persistence tracks personal bests across every game and unlocks 16 arcade achievements with live toast notifications.
- **Search-Engine Optimized Static Pre-Rendering**: Every route pre-renders full crawlable HTML at build time with unique `<title>`, meta descriptions, canonical links (`https://grames.jogr.tech`), `robots.txt`, `sitemap.xml`, `og-card.png`, and `VideoGame`/`WebSite` JSON-LD structured data.
- **Reproducible Geographic Data (`scripts/generate-country-paths.mjs`)**: Country silhouettes are projected from Natural Earth (`world-atlas`) TopoJSON into distortion-free Azimuthal Equal-Area SVG paths.
- **Tested Pure Game Engines**: Core mechanics live in framework-agnostic TypeScript modules under `app/lib/` covered by Vitest unit tests.

---

## Tech Stack

- **Framework**: React 19 + React Router v7 (Static Pre-Rendering + SPA hydration)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4 + custom 3D flip & neon keyframes
- **Icons**: Lucide React
- **Testing**: Vitest
- **CI / Deployment**: GitHub Actions + Vercel

---

## Project Structure

```text
grames/
├── .github/                  # CI workflow, issue & PR templates
├── app/
│   ├── components/           # AppShell, GameHeader, ConfettiBurst, FlagImage
│   ├── data/                 # Game catalog, 100+ flags, 52 country paths, card themes
│   ├── lib/                  # Pure game engines, BPS1 patcher, SEO helpers, Web Audio, storage
│   ├── routes/               # Home lobby, Trophy Cabinet, FRLG+ console, and all 7 mini-games
│   ├── app.css               # 2027 Neon Arcade design system
│   ├── root.tsx              # Layout, metadata, HydrateFallback, ErrorBoundary
│   └── routes.ts             # Route manifest
├── public/                   # Branding assets, og-card.png, robots.txt, sitemap.xml, patches/frlgPlus.bps, roms/*.zip, classics/* + LICENSES.md
├── scripts/                  # Natural Earth SVG silhouette generator
├── tests/                    # Vitest unit tests for game engines & datasets
├── CHANGELOG.md              # Dated release history
└── ideas.txt                 # Original college brainstorming notes (now checked off!)
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+

### Local Development

```bash
git clone https://github.com/joshgrul/grames.git
cd grames
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Scripts

| Command | Description |
| --- | --- |
| `npm run classics` | Verify and prepare just the browser games |
| `npm run dev` | Start Vite + React Router dev server with HMR |
| `npm run typecheck` | Generate React Router route types and run `tsc` |
| `npm test` | Run Vitest unit test suite |
| `npm run build` | Build production SPA bundle for deployment |
| `npm run generate:countries` | Regenerate `app/data/countries.ts` from `world-atlas` |

---

## License

GRames code is MIT © Joshua Grullon. See [LICENSE](./LICENSE). The [web classics](public/classics/LICENSES.md) and [GBA homebrew](public/roms/LICENSES.md) have their own licenses.
