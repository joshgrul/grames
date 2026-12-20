# Contributing to GRames

A small fix, a test or a reproducible bug report is a good first contribution. Browse [existing issues](https://github.com/joshgrul/grames/issues) before opening a new one.

## Start a change

1. Fork [GRames](https://github.com/joshgrul/grames) and clone your fork. Branch from the latest `master`.
2. Use Node.js 22 and npm 10. Run `npm ci`, then `npm run dev`. The first launch downloads the pinned web classics. [Setup details](README.md#run-it-locally) explain what gets downloaded.
3. Keep the change focused. Describe the original behavior, how to reproduce it, and what should happen instead. Use made-up names and sample data in examples.

## Add an original arcade game

- Put scoring, win conditions and state transitions in `app/lib/<game>-engine.ts`. Cover normal play, an edge case and a restart in `tests/`.
- Register the game in `app/data/games.ts` and `app/routes.ts`. Build the page in `app/routes/` with `GameHeader`. Use the shared sound and statistics helpers.
- Include the route in `react-router.config.ts`, add its public URL to `public/sitemap.xml` and give it a unique title and description.
- Test keyboard and touch controls. Make focused buttons visible and keep game shortcuts from stealing input intended for other controls.
- Keep existing save names and formats compatible. Test an old save on the same browser origin and check that resetting one game leaves other progress intact.

## Respect creators and players

Keep the [MIT copyright notice](LICENSE) and existing creator credits. For third-party material, document its origin, exact revision, notices, permissions, changes and any corresponding source. Review code, art, fonts and audio separately. Link to the creator’s page when redistribution terms are unclear. See [credits](CREDITS.md).

Keep personal game files, save states, credentials and browser data out of commits and reports. Use a small synthetic fixture when reproducing a file-handling problem.

## Before opening a pull request

```bash
npm run typecheck
npm test
npm run build
```

Open the arcade and your changed routes directly from the [production build](README.md#check-your-changes). Play a round, reload and check the result. For a layout change, check a phone width and desktop keyboard navigation. Verify public links while signed out.

Open the pull request against `master`. Include the reason for the change, checks run, any gaps and relevant screenshots without personal information. Add a short player-facing entry under **Unreleased** in [the changelog](CHANGELOG.md).
