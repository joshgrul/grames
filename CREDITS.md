# GRames credits

Joshua Grullon created GRames as a college project. The [MIT license](LICENSE) covers the original GRames code. Keep that notice and the credits of each contributor. A link to a public project tells you where to read its source. Check its terms separately before republishing a game or asset.

## Games and the handheld

- **Original arcade**. The game rules, interface, aim trainer and calculator live in [app](app/). The [Web Audio engine](app/lib/sound.ts) generates the arcade tones. See the [contributors](https://github.com/joshgrul/grames/graphs/contributors) and [project history](https://github.com/joshgrul/grames/commits/master/).
- **Web Classics and Flash Arcade**. The [game register](public/classics/LICENSES.md) lists authors, original downloads, licenses and compatibility changes. Retain the [dependency, font and audio notices](public/classics/NOTICES.txt). Flash games use the publishers' website hosting terms. The Coolmath directory keeps official links alongside games also hosted on GRames.
- **GBA Homebrew Arcade**. See the [cartridge register](public/roms/LICENSES.md) for authors and separate game and media credits. The existing ZIPs contain compiled games. Before packaging them elsewhere, match each binary to its source revision and review the complete asset terms and required notices.
- **Emulation**. [EmulatorJS](https://github.com/EmulatorJS/EmulatorJS) provides the browser player and [mGBA](https://github.com/mgba-emu/mgba) provides the GBA core. The [player page](public/emulator-frame.html) loads components at runtime from the EmulatorJS CDN. Check each upstream license before bundling those components.
- **Patch**. Deokishisu’s [FRLG-Plus v1.5.1](https://github.com/Deokishisu/FRLG-Plus/tree/v1.5.1) is the source of the BPS patch. The [author’s release notes](https://github.com/Deokishisu/FRLG-Plus/releases/tag/v1.5.1) ask other sites to avoid hosting the patch or a patched game. GRames accepts a file chosen on the player’s device. Keep it out of the repository and build. The [BPS specification](https://github.com/Sir-Walrus/Flips/blob/master/bps_spec.md) describes the file format. Players supply their own base game locally.

## Visuals, sound and data

| Material | Credit and scope |
| --- | --- |
| Branding | The original GRames wordmark, app icon, favicon and social preview are in `public/`. The two older GIFs have no recorded source and are unused by the current interface. Verify their origin before reuse. |
| Interface icons | [Lucide](https://github.com/lucide-icons/lucide) and its contributors. Retain the included license notices. |
| Interface type | Google Fonts serves [Inter](https://github.com/google/fonts/tree/main/ofl/inter), [JetBrains Mono](https://github.com/google/fonts/tree/main/ofl/jetbrainsmono) and [Space Grotesk](https://github.com/google/fonts/tree/main/ofl/spacegrotesk). Each family includes its own OFL notice. |
| Flags | [FlagCDN](https://flagcdn.com/) supplies the external SVGs. The [flag component](app/components/FlagImage.tsx) falls back to emoji. |
| Country outlines | [world-atlas](https://github.com/topojson/world-atlas) packages Natural Earth data. The [generator](scripts/generate-country-paths.mjs) creates the game outlines. |
| In-game music, speech and effects | See the individual [browser game notices](public/classics/LICENSES.md) and [cartridge credits](public/roms/LICENSES.md). |

Personal files and save states stay in the player’s browser. Do not add them to the project or its documentation.
