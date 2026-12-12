# Contributing to GRames

Contributions, bug fixes, and new arcade game ideas are always welcome!

## Adding a New Game

GRames is structured so every game is self-contained and testable:

1. **Create a pure game engine** in `app/lib/<game>-engine.ts` for state transitions, scoring, and win/loss logic so it can be unit-tested cleanly without a browser.
2. **Register game metadata** in `app/data/games.ts` (title, tagline, category, controls, route path, modes).
3. **Add the route** in `app/routes.ts` and implement the UI in `app/routes/<game>/<game>.tsx` using `<GameHeader>` and `sound` / `recordGamePlay`.
4. **Write unit tests** in `tests/engines.test.ts` covering your engine's core rules and edge cases.

## Local Checks Before Opening a PR

Run all three verification checks locally:

```bash
npm run typecheck
npm test
npm run build
```

All PRs are automatically validated by GitHub Actions CI.
