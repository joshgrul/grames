import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  Dices,
  Flame,
  Gamepad2,
  Sparkles,
  Trophy,
} from "lucide-react";
import { CATEGORIES, GAMES, type GameCategory } from "~/data/games";
import { sound } from "~/lib/sound";
import {
  ACHIEVEMENTS,
  getBestSummaryForGame,
  loadStats,
  subscribeStats,
  type PlayerStats,
} from "~/lib/storage";

const BADGE_STYLE: Record<string, string> = {
  Upgraded: "border-violet-400/40 bg-violet-500/20 text-violet-200",
  "From Ideas": "border-emerald-400/40 bg-emerald-500/20 text-emerald-200",
  "New 2027": "border-cyan-400/40 bg-cyan-500/20 text-cyan-200",
};

export default function Home() {
  const navigate = useNavigate();
  const [category, setCategory] = useState<GameCategory>("All");
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());

  useEffect(() => {
    setStats(loadStats());
    return subscribeStats(() => setStats(loadStats()));
  }, []);

  const filteredGames =
    category === "All"
      ? GAMES
      : GAMES.filter((g) => g.category === category);

  const launchRandomGame = () => {
    sound.playClick();
    const random = GAMES[Math.floor(Math.random() * GAMES.length)];
    navigate(random.path);
  };

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Banner */}
      <section className="glass-panel relative overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-violet-600/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-10 h-56 w-72 rounded-full bg-blue-600/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col items-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3.5 py-1 text-xs font-semibold text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-violet-300" />
            <span>v2.0 — The 2027 Arcade Overhaul</span>
          </div>

          <img
            src="/toplogo.png"
            alt="GRames"
            className="animate-float-slow w-full max-w-sm drop-shadow-[0_12px_36px_rgba(124,58,237,0.45)] sm:max-w-md"
          />

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            From college prototype to full 2027 browser arcade. Play all seven
            instant-load games with live synthesized audio, local high scores,
            and unlockable trophies — zero sign-up required.
          </p>

          {/* Hero Actions & Live Arcade Stats */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={launchRandomGame}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99]"
            >
              <Dices className="h-4 w-4" />
              <span>Surprise Me</span>
            </button>

            <Link
              to="/stats"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/6 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-amber-400/40 hover:bg-white/10"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              <span>Trophy Cabinet</span>
            </Link>
          </div>

          {/* Quick Metrics Bar */}
          <div className="mt-8 grid w-full max-w-xl grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-black/25 px-3 py-3">
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                <Gamepad2 className="h-3.5 w-3.5 text-violet-400" />
                <span>Cabinets</span>
              </div>
              <div className="font-mono-num mt-1 text-xl font-bold text-white">
                {GAMES.length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 px-3 py-3">
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                <Flame className="h-3.5 w-3.5 text-sky-400" />
                <span>Plays</span>
              </div>
              <div className="font-mono-num mt-1 text-xl font-bold text-white">
                {stats.gamesPlayed}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 px-3 py-3">
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                <span>Trophies</span>
              </div>
              <div className="font-mono-num mt-1 text-xl font-bold text-white">
                {stats.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Filter + Grid */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Arcade Floor
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Choose a game below or filter by category.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter games by category"
            className="flex flex-wrap gap-1.5"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => {
                    sound.playClick();
                    setCategory(cat);
                  }}
                  className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                      : "border border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGames.map((game) => {
            const best = getBestSummaryForGame(stats, game.id);
            return (
              <Link
                key={game.id}
                to={game.path}
                onClick={() => sound.playClick()}
                className="glass-card group relative flex flex-col overflow-hidden rounded-3xl p-5"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-br ${game.gradient} opacity-75 transition-opacity group-hover:opacity-100`}
                />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-black/35 text-3xl shadow-inner transition-transform duration-200 group-hover:scale-110">
                    {game.emoji}
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${BADGE_STYLE[game.badge]}`}
                    >
                      {game.badge}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {game.category}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 mt-5 flex-1">
                  <h3 className="font-display text-xl font-bold text-white transition-colors group-hover:text-violet-200">
                    {game.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-violet-300/90">
                    {game.tagline}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300/90">
                    {game.description}
                  </p>
                </div>

                <div className="relative z-10 mt-5 flex flex-wrap gap-1.5">
                  {game.modes.map((mode) => (
                    <span
                      key={mode}
                      className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"
                    >
                      {mode}
                    </span>
                  ))}
                </div>

                <div className="relative z-10 mt-5 flex items-center justify-between border-t border-white/10 pt-3.5">
                  <div className="text-xs font-medium text-slate-400">
                    {best ? (
                      <span className="font-mono-num inline-flex items-center gap-1 text-amber-300">
                        <Trophy className="h-3.5 w-3.5" />
                        {best}
                      </span>
                    ) : (
                      <span>{game.controls}</span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300 transition-transform group-hover:translate-x-1 group-hover:text-white">
                    Play
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
