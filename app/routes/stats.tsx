import { useEffect, useState } from "react";
import { Link } from "react-router";
import { CheckCircle2, Lock, RotateCcw, Trophy } from "lucide-react";
import { GameHeader } from "~/components/GameHeader";
import { GAMES } from "~/data/games";
import { buildPageMeta } from "~/lib/seo";
import {
  ACHIEVEMENTS,
  createDefaultStats,
  getBestSummaryForGame,
  loadStats,
  resetStats,
  subscribeStats,
  type PlayerStats,
} from "~/lib/storage";

export function meta() {
  return buildPageMeta({
    title: "Trophy Cabinet & High Scores — GRames 2027",
    description:
      `Track your GRames 2027 personal bests, Aim Trainer records, session counts, and all ${ACHIEVEMENTS.length} unlockable arcade achievements across every cabinet.`,
    path: "/stats",
    keywords: "GRames stats, browser arcade high scores, game achievements, trophy cabinet",
  });
}

export default function StatsPage() {
  const [stats, setStats] = useState<PlayerStats>(() => createDefaultStats());
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setStats(loadStats());
    return subscribeStats(() => setStats(loadStats()));
  }, []);

  const unlockedSet = new Set(stats.unlockedAchievements);
  const progressPct = Math.round(
    (stats.unlockedAchievements.length / ACHIEVEMENTS.length) * 100
  );

  const handleReset = () => {
    resetStats();
    setConfirmReset(false);
  };

  return (
    <div className="space-y-8 pb-8">
      <GameHeader
        emoji="🏆"
        title="Trophy Cabinet"
        subtitle="Your local personal bests and unlocked Grames 2027 achievements."
        badge={`${stats.unlockedAchievements.length}/${ACHIEVEMENTS.length} Unlocked`}
        actions={
          confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="cursor-pointer rounded-xl border border-rose-400/50 bg-rose-600/80 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-400/40 hover:text-rose-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Stats</span>
            </button>
          )
        }
      />

      {/* Overall Summary */}
      <section className="glass-panel rounded-3xl p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold tracking-wider text-violet-300 uppercase">
              Arcade Mastery
            </div>
            <div className="font-display mt-1 text-2xl font-bold text-white">
              {progressPct}% Complete
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {stats.gamesPlayed} total sessions played across{" "}
              {stats.playedGames.length} of {GAMES.length} cabinets.
            </p>
          </div>
          <div className="w-full sm:w-64">
            <div className="h-3 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-blue-500 to-amber-400 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Personal Bests */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white">
          Personal Bests by Game
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((game) => {
            const summary = getBestSummaryForGame(stats, game.id);
            return (
              <Link
                key={game.id}
                to={game.path}
                className="glass-panel flex items-center justify-between rounded-2xl p-4 transition hover:border-violet-400/40"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{game.emoji}</span>
                  <div>
                    <div className="font-display text-sm font-bold text-white">
                      {game.title}
                    </div>
                    <div className="text-xs text-slate-400">{game.category}</div>
                  </div>
                </div>
                <div className="font-mono-num text-right text-xs font-semibold">
                  {summary ? (
                    <span className="text-amber-300">{summary}</span>
                  ) : (
                    <span className="text-slate-500">Not played</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Achievements */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white">
          Achievements
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`flex items-start gap-3.5 rounded-2xl border p-4 transition ${
                  unlocked
                    ? "border-amber-400/35 bg-amber-500/10"
                    : "border-white/10 bg-white/[0.03] opacity-70"
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${
                    unlocked
                      ? "border border-amber-400/40 bg-amber-500/20"
                      : "border border-white/10 bg-white/5 grayscale"
                  }`}
                >
                  {ach.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display font-bold text-white">
                      {ach.title}
                    </div>
                    {unlocked ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-300" />
                    ) : (
                      <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
