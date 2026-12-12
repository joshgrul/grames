import { useEffect, useState } from "react";
import { GameHeader } from "~/components/GameHeader";
import { MEMORY_THEMES } from "~/data/memory-themes";
import { MEMORY_DIFFICULTIES } from "~/lib/memory-engine";
import { buildGameJsonLd, buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import { loadStats, subscribeStats } from "~/lib/storage";
import MemoryGame from "./components/memory-game";

export function meta() {
  const description =
    "Play Memory Flip free online: 3D card matching with 4 difficulty grids (Easy to Expert), 4 themed card decks, combo streaks, timers, and star ratings.";
  return buildPageMeta({
    title: "Memory Flip — Free 3D Card Matching Game | GRames 2027",
    description,
    path: "/memory",
    keywords:
      "memory card game online, free memory match game, 3D card flip game, concentration puzzle, GRames Memory Flip",
    jsonLd: buildGameJsonLd({
      name: "Memory Flip",
      description,
      path: "/memory",
      genre: "Memory / Puzzle",
    }),
  });
}

export default function MemoryRoute() {
  const [selectedPairs, setSelectedPairs] = useState<number | null>(null);
  const [themeId, setThemeId] = useState<string>(MEMORY_THEMES[0].id);
  const [bestMovesMap, setBestMovesMap] = useState<Partial<Record<number, number>>>(
    {}
  );

  useEffect(() => {
    setBestMovesMap(loadStats().bests.memoryBestMoves);
    return subscribeStats(() =>
      setBestMovesMap(loadStats().bests.memoryBestMoves)
    );
  }, []);

  const activeTheme =
    MEMORY_THEMES.find((t) => t.id === themeId) ?? MEMORY_THEMES[0];

  const overallBest = Object.values(bestMovesMap).filter(
    (v): v is number => typeof v === "number"
  );

  return (
    <div className="space-y-6 pb-8">
      <GameHeader
        emoji="🧠"
        title="Memory Flip"
        subtitle="Flip cards, chain combo matches, and clear the board in as few moves as possible."
        badge="Upgraded"
        bestLabel={
          overallBest.length > 0
            ? `Best: ${Math.min(...overallBest)} moves`
            : null
        }
        controlsHint="Click / Tap cards"
      />

      {selectedPairs === null ? (
        <div className="space-y-6">
          {/* Theme Picker */}
          <section className="glass-panel rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-sm font-bold tracking-wider text-slate-300 uppercase">
              1. Pick Your Card Theme
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {MEMORY_THEMES.map((theme) => {
                const selected = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setThemeId(theme.id);
                    }}
                    className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? "border-violet-400 bg-violet-500/20 shadow-lg shadow-violet-500/20"
                        : "border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10"
                    }`}
                  >
                    <div className="text-2xl">{theme.icon}</div>
                    <div className="font-display mt-2 text-sm font-bold text-white">
                      {theme.name}
                    </div>
                    <div className="mt-1 truncate text-xs tracking-widest opacity-80">
                      {theme.symbols.slice(0, 5).join(" ")}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Difficulty Picker */}
          <section className="glass-panel rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-sm font-bold tracking-wider text-slate-300 uppercase">
              2. Select Grid Difficulty
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MEMORY_DIFFICULTIES.map((dif) => {
                const best = bestMovesMap[dif.pairs];
                return (
                  <button
                    key={dif.pairs}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedPairs(dif.pairs);
                    }}
                    className="group relative cursor-pointer overflow-hidden rounded-2xl border border-white/12 bg-white/5 p-5 text-left transition hover:-translate-y-1 hover:border-violet-400/50 hover:bg-white/10"
                  >
                    <div
                      className={`inline-flex rounded-xl bg-gradient-to-r ${dif.accent} px-3 py-1 text-xs font-bold text-white shadow`}
                    >
                      {dif.gridLabel}
                    </div>
                    <div className="font-display mt-3 text-xl font-bold text-white">
                      {dif.label}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {dif.pairs} pairs ({dif.pairs * 2} cards)
                    </div>
                    <div className="font-mono-num mt-4 text-xs font-semibold text-amber-300">
                      {best ? `Best: ${best} moves` : "No record yet"}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <MemoryGame
          difficulty={selectedPairs}
          theme={activeTheme}
          onChangeDifficulty={() => {
            sound.playClick();
            setSelectedPairs(null);
          }}
        />
      )}
    </div>
  );
}
