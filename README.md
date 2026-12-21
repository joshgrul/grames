# GRames 2027

[![Live Demo](https://img.shields.io/badge/Live%20Demo-grames.jogr.tech-7c3aed?style=for-the-badge&logo=vercel)](https://grames.jogr.tech)
[![React 19](https://img.shields.io/badge/React-19-3b82f6?style=for-the-badge&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-2563eb?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-06b6d4?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com)
[![CI](https://github.com/joshgrul/grames/actions/workflows/ci.yml/badge.svg)](https://github.com/joshgrul/grames/actions/workflows/ci.yml)

Joshua Grullon started GRames in college with two games and saved his ideas for more in [a text file](ideas.txt). Today you can play a quick round, invite friends to pick a turn order, or revisit browser games from the 2010s.

**[Play GRames](https://grames.jogr.tech)** · [View on GitHub](https://github.com/joshgrul/grames) · [MIT License](LICENSE) · [Contribute](CONTRIBUTING.md)

GRames is open source. The MIT license covers the original project code. See [credits and separate licenses](CREDITS.md) for games, music, artwork and tools.

## Pick a game

| Collection | Try it |
| --- | --- |
| Arcade | [Memory Flip](https://grames.jogr.tech/memory), [Flag Blitz](https://grames.jogr.tech/flaggame), [Country Silhouette](https://grames.jogr.tech/country) and [Simon Pulse](https://grames.jogr.tech/simon) |
| Quick rounds | [Comet Courier](https://grames.jogr.tech/comet-courier), [Who Goes First](https://grames.jogr.tech/whogoesfirst), [Reflex Arena](https://grames.jogr.tech/reflex) and [Neon 2048](https://grames.jogr.tech/2048) |
| FPS practice | [Aim Trainer](https://grames.jogr.tech/aim) has six drills. Use the separate [sensitivity calculator](https://grames.jogr.tech/sensitivity) to compare settings. |
| Browser classics | [Play on GRames](https://grames.online/classics), [try the Flash Arcade](https://grames.online/classics?shelf=flash) or [browse 2,445 official Coolmath links](https://grames.online/classics?shelf=coolmath). |
| Handheld | [GBA Homebrew](https://grames.jogr.tech/homebrew) has 10 cartridges. [The personal launcher](https://grames.jogr.tech/frlg) accepts a local GBA file or ZIP. |
| Two players | [Multiplayer](https://grames.online/multiplayer) has Beacon Lines and Circuit Chase for online or same-device play. |

The [Trophy Cabinet](https://grames.jogr.tech/stats) and supported game saves live in this browser. Clearing site data removes local progress. Files selected in the personal launcher stay on your device. Never include a private cartridge or save in a bug report.

### Personal cartridge setup

Open the [handheld](https://grames.jogr.tech/frlg) and choose a local GBA file or ZIP. For FRLG+ with FireRed USA v1.0, get `frlgPlus.bps` directly from [Deokishisu’s release](https://github.com/Deokishisu/FRLG-Plus/releases/tag/v1.5.1). Select **Choose .bps file** in the launcher, then select your cartridge. If you chose the cartridge first, use **Apply patch and play** or **Play original**. Existing saved cartridges can resume without a new patch. Keep personal files outside `public/`.

## Multiplayer

Choose **Invite a friend**, send the link privately and leave the match tab open. Your friend opens the invite and sends back a reply link. Paste that reply into the tab that made the invite. The direct WebRTC connection can be blocked on some networks. **Same device** works without a connection.

Exchange friend links to save each other in the friends list. The list and display name are stored in the current browser and do not sync between devices.

## Web Classics and Flash Arcade

[Play 2048](https://grames.jogr.tech/classics?game=2048-classic) or [try the Fibonacci variant](https://grames.jogr.tech/classics?game=2584). The collection includes other games from the same era, even if they never appeared on Coolmath. Games load on demand. Each game that uses browser storage gets a separate set of keys, so an old reset button only clears its own progress.

The [Flash Arcade](https://grames.online/classics?shelf=flash) hosts publisher-supplied originals, including [Papa's Freezeria](https://grames.online/classics?shelf=flash&game=papas-freezeria), Jacksmith, Duck Life 4 and the Red Ball 4 trilogy. The games are free to play with the locally served Ruffle player. Games that rely on arrow keys still need a keyboard. The [game register](public/classics/LICENSES.md) links to each publisher's hosting permission and source downloads.

[The Coolmath directory](https://grames.jogr.tech/classics?shelf=coolmath) opens official pages in a new tab. Search or filter by genre and first letter. The December 21, 2026 snapshot includes 2,416 of 2,424 unique entries in [Coolmath's public A-Z listing](https://www.coolmathgames.com/all-games/view-all) and 29 additional game pages checked against [Coolmath's sitemap](https://www.coolmathgames.com/sitemap.xml). Eight A-Z destinations returned a 404 or led to a category page and were omitted. The directory labels 420 entries that Coolmath marks unavailable. Individual games can have their own device or access requirements. The directory uses titles, tags and links.

### Preparing the games

The first dev, test or production build downloads pinned game archives and dependencies, checks their SHA-256 digests and prepares the playable files in the ignored directory `public/classics/<id>`. Later runs reuse verified files in `node_modules/.cache/grames-classics`. The browser serves games locally from GRames. No build scripts from the game archives run.

- See the [open-source manifest](scripts/classics/archives.json), [compatibility changes](scripts/classics/prepare.mjs), [game credits and publisher downloads](public/classics/LICENSES.md) and [dependency notices](public/classics/NOTICES.txt). The Flash game files are served unmodified and stay out of Git.
- When updating a game, review the source, asset rights and any remote requests before changing the pinned revision and digest. Rebuild and check gameplay on a fresh install. A mismatched download stops the build.
- WebGL games such as HexGL need browser support for hardware-accelerated graphics. The touch filter lists games with touch or tap controls. Some titles work best with a physical keyboard and mouse.

## Run it locally

Use Node.js 22 as in [continuous integration](.github/workflows/ci.yml), npm 10 and Git. The first run needs internet access for packages and the verified game downloads.

```bash
git clone https://github.com/joshgrul/grames.git
cd grames
npm ci
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173`. No project account, API key or private game file is required.

### Check your changes

```bash
npm run typecheck
npm test
npm run build
```

The build writes the static arcade and its 15 pages to `build/client`. To test direct links with Python installed, run the following from the project root.

```bash
python3 -m http.server 4173 --bind 127.0.0.1 --directory build/client
```

Open `http://127.0.0.1:4173/`. Keep the same host and port when testing saves. The browser gives each address its own storage.

## Find your way around

| Path | What lives there |
| --- | --- |
| `app/components/AppShell.tsx` | Shared navigation, project links, sound and achievements |
| `app/routes/` and `app/routes.ts` | React pages and route definitions |
| `app/data/` | Arcade and game catalogs, geography and themes |
| `app/lib/` | Game rules, audio, browser saves, patching and metadata |
| `scripts/` | Browser game preparation and the country outline generator |
| `tests/` | Vitest checks for games, assets, project links and saves |

New here? [Start with a small contribution](CONTRIBUTING.md) or read the [changelog](CHANGELOG.md). The site uses React, React Router, TypeScript, Tailwind CSS and Lucide.

## License and credits

Copyright (c) 2025-2026 Joshua Grullon. Keep the [original MIT notice](LICENSE) with copies of the GRames code. Check [asset credits](CREDITS.md) before reusing anything from another creator.
