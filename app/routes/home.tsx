import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Cpu,
  Crosshair,
  Dices,
  Flame,
  Gamepad2,
  Leaf,
  Monitor,
  Play,
  Ruler,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { CLASSIC_GAMES, getPlayedClassicIds } from "~/data/classic-games";
import { BLOXORZ, COOLMATH_DIRECTORY_PATH, COOLMATH_GAMES } from "~/data/coolmath";
import { CATEGORIES, GAMES, type GameCategory } from "~/data/games";
import { HOMEBREW_ROMS } from "~/data/homebrew-roms";
import { listAllSavedStateSummaries } from "~/lib/emulator-state-vault";
import { loadStoredCartridge } from "~/lib/rom-vault";
import { buildHomeJsonLd, buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import {
  ACHIEVEMENTS,
  createDefaultStats,
  getBestSummaryForGame,
  loadStats,
  subscribeStats,
  type PlayerStats,
} from "~/lib/storage";

export function meta() {
  return buildPageMeta({
    title: "GRames 2027 | Coolmath Favorites & 2010s Web Classics",
    description:
      "Find Bloxorz, Run 3 and more Coolmath favorites, play open-source 2010s games, train your FPS aim and explore the GBA arcade on GRames.",
    path: "/",
    keywords:
      "GRames, GRames 2027, 2010s browser games, Coolmath directory, 0h h1, 0h n0, Hextris, A Dark Room, GRames Aim Trainer, inches per 360 calculator, GBA homebrew online",
    jsonLd: buildHomeJsonLd(),
  });
}

const BADGE_STYLE: Record<string, string> = {
  Featured: "border-rose-400/50 bg-rose-500/20 text-rose-200",
  Upgraded: "border-violet-400/40 bg-violet-500/20 text-violet-200",
  "From Ideas": "border-emerald-400/40 bg-emerald-500/20 text-emerald-200",
  "New 2027": "border-cyan-400/40 bg-cyan-500/20 text-cyan-200",
};

export default function Home() {
  const navigate = useNavigate();
  const [category, setCategory] = useState<GameCategory>("All");
  const [stats, setStats] = useState<PlayerStats>(() => createDefaultStats());
  const [cachedCartName, setCachedCartName] = useState<string | null>(null);
  const [homebrewSavedCount, setHomebrewSavedCount] = useState<number>(0);
  const [classicsPlayedCount, setClassicsPlayedCount] = useState<number>(0);

  useEffect(() => {
    setStats(loadStats());
    setClassicsPlayedCount(getPlayedClassicIds().length);
    const unsub = subscribeStats(() => setStats(loadStats()));
    loadStoredCartridge().then((cart) => {
      if (cart) setCachedCartName(cart.name);
    });
    listAllSavedStateSummaries().then((rows) => {
      const uniqueGames = new Set(
        rows.filter((r) => r.slot === "auto").map((r) => r.gameId)
      );
      setHomebrewSavedCount(uniqueGames.size);
    });
    return unsub;
  }, []);

  const arcadeGames = GAMES.filter((g) => g.id !== "frlg");
  const filteredGames =
    category === "All"
      ? arcadeGames
      : GAMES.filter((g) => g.category === category);

  const launchRandomGame = () => {
    sound.playClick();
    const random = GAMES[Math.floor(Math.random() * GAMES.length)];
    navigate(random.path);
  };

  return (
    <div className="space-y-10 pb-8">
      <section
        aria-labelledby="coolmath-heading"
        className="grid items-center gap-6 rounded-[2rem] border border-amber-300/30 bg-gradient-to-br from-[#35251e] via-[#211832] to-[#111729] p-5 shadow-[0_20px_65px_-25px_rgba(251,191,36,0.32)] sm:gap-8 sm:p-8 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:p-10"
      >
        <div>
          <h1 id="coolmath-heading" className="font-display text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Coolmath <span className="text-amber-200">favorites</span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200 sm:text-base">
            Find {COOLMATH_GAMES.length} computer lab favorites, from Run 3 and Duck Life to Papa’s Freezeria.
          </p>
          <Link
            to={COOLMATH_DIRECTORY_PATH}
            onClick={() => sound.playClick()}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-2.5 text-center text-sm font-bold text-slate-950 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
          >
            <Monitor className="size-4 shrink-0" aria-hidden="true" /> Browse Coolmath games
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        <a
          href={BLOXORZ.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Play ${BLOXORZ.title} on Coolmath Games (opens in a new tab)`}
          className="group flex items-start gap-3 rounded-2xl border border-amber-300/25 bg-slate-950/55 p-4 transition hover:border-amber-200/70 hover:bg-slate-950/75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200 sm:gap-4 sm:p-5"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-amber-300/30 bg-amber-300/15 text-amber-200 sm:size-14" aria-hidden="true">
            <Box className="size-6 sm:size-8" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-2xl font-bold text-white sm:text-3xl">{BLOXORZ.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-slate-300">Roll the block to the goal without falling off the edge.</span>
            <span className="mt-2.5 flex items-center gap-1 text-xs font-bold text-amber-200 sm:text-sm">
              Play on Coolmath Games <ArrowUpRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </span>
          </span>
        </a>

        <Link
          to="/classics"
          onClick={() => sound.playClick()}
          className="justify-self-start text-sm font-semibold text-amber-100 underline decoration-amber-200/50 underline-offset-4 hover:decoration-amber-200 md:col-span-2"
        >
          Play {CLASSIC_GAMES.length} more classics on GRames
          {classicsPlayedCount > 0 && <span className="ml-2 text-xs text-slate-300">· {classicsPlayedCount} tried</span>}
        </Link>
      </section>

      <section aria-label="FPS tools and arcade stats" className="flex flex-col items-center text-center">
        <div className="flex w-full max-w-2xl flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Link
            to="/aim"
            onClick={() => sound.playClick()}
            className="group relative inline-flex flex-1 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-600 px-7 py-4 text-left text-slate-950 shadow-[0_18px_50px_-10px_rgba(6,182,212,0.65)] transition hover:scale-[1.02] hover:brightness-110"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-950/15">
              <Crosshair className="h-6 w-6 text-slate-950" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg font-black tracking-tight sm:text-xl">
                Launch GRames Aim Trainer
              </div>
              <div className="text-xs font-bold text-slate-900/80">
                3D Pointer Lock • Custom DPI &amp; Sens • 6 Drills
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            to="/sensitivity"
            onClick={() => sound.playClick()}
            className="group inline-flex items-center justify-center gap-2.5 rounded-2xl border border-violet-400/45 bg-violet-500/15 px-5 py-4 text-left text-white shadow-lg shadow-violet-500/15 transition hover:scale-[1.02] hover:border-violet-300/70 hover:bg-violet-500/25"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/35 bg-violet-500/20">
              <Ruler className="h-5 w-5 text-violet-200" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-white sm:text-base">
                Inches/360° Calc
              </div>
              <div className="text-[11px] font-medium text-violet-200/85">
                16 FPS Games • DPI • Accel
              </div>
            </div>
          </Link>
        </div>

        {/* Quick Stats & Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2 text-xs text-slate-300">
            <Gamepad2 className="h-3.5 w-3.5 text-violet-400" />
            <span className="font-mono-num font-bold text-white">
              {GAMES.length}
            </span>{" "}
            Cabinets
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2 text-xs text-slate-300">
            <Flame className="h-3.5 w-3.5 text-sky-400" />
            <span className="font-mono-num font-bold text-white">
              {stats.gamesPlayed}
            </span>{" "}
            Plays
          </div>
          <Link
            to="/stats"
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-mono-num">
              {stats.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </span>{" "}
            Trophies
          </Link>
          <button
            type="button"
            onClick={launchRandomGame}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-400/35 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25"
          >
            <Dices className="h-3.5 w-3.5" />
            Surprise Me
          </button>
        </div>
      </section>

      {/* FRLG+ Handheld Console */}
      <section className="relative overflow-hidden rounded-[2rem] border border-rose-500/35 bg-gradient-to-br from-[#1f1024]/95 via-[#111226]/95 to-[#0b1c1c]/95 p-6 shadow-[0_24px_70px_-16px_rgba(244,63,94,0.35)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-rose-600/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl"
        />

        <div className="relative z-10 grid items-center gap-7 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-rose-500/20 px-3 py-1 text-xs font-bold tracking-wide text-rose-200 uppercase">
                <Flame className="h-3.5 w-3.5 text-rose-400" />
                Handheld Console
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
                <Leaf className="h-3.5 w-3.5 text-emerald-400" />
                {cachedCartName
                  ? "Cartridge Cached & Ready"
                  : "Optional local patch"}
              </span>
            </div>

            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Pokemon FireRed &amp; LeafGreen+{" "}
                <span className="bg-gradient-to-r from-rose-400 via-amber-300 to-emerald-400 bg-clip-text text-transparent">
                  1.5.1
                </span>
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                Load a personal cartridge or pair FireRed USA v1.0 with the
                author’s optional FRLG+ patch. Your game and saves stay in
                this browser. Return for fast-forward and controller support.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                "FireRed / LeafGreen Switch",
                "Challenge & Easy Mode",
                "Built-in Nuzlocke",
                "Save States + SRAM",
                "Gamepad Ready",
              ].map((pill) => (
                <span
                  key={pill}
                  className="rounded-xl border border-white/12 bg-black/30 px-2.5 py-1 text-xs font-medium text-slate-200"
                >
                  {pill}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/frlg"
                onClick={() => sound.playClick()}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 via-orange-500 to-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-rose-500/30 transition hover:scale-[1.02] hover:brightness-110"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>
                  {cachedCartName
                    ? "Resume FRLG+ Console"
                    : "Launch FRLG+ Console"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Client-side patching &amp; local saves</span>
              </div>
            </div>
          </div>

          {/* Stylized Mini Handheld Preview */}
          <div className="lg:col-span-5">
            <Link
              to="/frlg"
              onClick={() => sound.playClick()}
              className="group block rounded-3xl border border-white/15 bg-gradient-to-b from-[#1a1830] to-[#0a0916] p-4 shadow-2xl transition hover:border-rose-400/50"
            >
              <div className="mb-2.5 flex items-center justify-between text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  GRames SP
                </span>
                <span className="inline-flex items-center gap-1 text-rose-300">
                  <Cpu className="h-3 w-3" />
                  mGBA WASM
                </span>
              </div>

              <div className="relative flex aspect-[3/2] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-black bg-[radial-gradient(circle_at_30%_30%,rgba(244,63,94,0.35),transparent_55%),radial-gradient(circle_at_75%_70%,rgba(16,185,129,0.3),transparent_55%),#060611] p-4 text-center">
                <div className="flex items-center gap-3 text-4xl transition-transform duration-300 group-hover:scale-110">
                  <span>🔥</span>
                  <span className="font-display text-lg font-black text-white/40">
                    +
                  </span>
                  <span>🍃</span>
                </div>
                <div className="font-display mt-3 text-lg font-bold text-white">
                  FRLG-Plus v1.5.1
                </div>
                <div className="mt-1 font-mono-num text-[11px] text-emerald-300">
                  {cachedCartName
                    ? "PRESS START TO RESUME"
                    : "DROP FIRERED v1.0 TO PLAY"}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between px-2">
                <div className="flex items-center gap-1.5">
                  <span className="h-5 w-5 rounded-md bg-white/10 border border-white/15" />
                  <span className="text-[10px] font-mono-num text-slate-500">
                    D-PAD
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/20 text-[10px] font-bold text-emerald-200">
                    B
                  </span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-rose-400/40 bg-rose-500/20 text-[10px] font-bold text-rose-200">
                    A
                  </span>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* SEPARATE INSTANT-PLAY GBA HOMEBREW ARCADE BANNER */}
      <section className="relative overflow-hidden rounded-[2rem] border border-cyan-400/35 bg-gradient-to-r from-[#0b1b2b]/95 via-[#0f162b]/95 to-[#16132d]/95 p-6 shadow-[0_20px_60px_-18px_rgba(34,211,238,0.28)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-cyan-500/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 lg:max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold tracking-wide text-cyan-200 uppercase">
                <Cpu className="h-3.5 w-3.5 text-cyan-300" />
                No ROM Upload Needed
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                {homebrewSavedCount > 0
                  ? `${homebrewSavedCount} Auto-Saved Game${homebrewSavedCount > 1 ? "s" : ""} Ready`
                  : `${HOMEBREW_ROMS.length} Built-In Homebrew Games`}
              </span>
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              GBA Homebrew Arcade{" "}
              <span className="bg-gradient-to-r from-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                Instant Play
              </span>
            </h2>

            <p className="text-sm leading-relaxed text-slate-300">
              Jump straight into 10 GBA homebrew games including{" "}
              <strong className="text-white">Butano Fighter</strong>,{" "}
              <strong className="text-white">Varooom 3D</strong>,{" "}
              <strong className="text-white">Skyland</strong>,{" "}
              <strong className="text-white">Blind Jump</strong>, and{" "}
              <strong className="text-white">uCity Advance</strong>. Speed up to
              8×, slow down, rewind in real time, add shaders or cheats, and
              resume automatically when you return.
            </p>

            <div className="flex flex-wrap gap-1.5">
              {HOMEBREW_ROMS.slice(0, 6).map((rom) => (
                <span
                  key={rom.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 text-[11px] font-medium text-slate-200"
                >
                  <span>{rom.emoji}</span>
                  <span>{rom.title}</span>
                </span>
              ))}
              <span className="inline-flex items-center rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">
                +{HOMEBREW_ROMS.length - 6} more
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-2.5 sm:flex-row lg:flex-col">
            <Link
              to="/homebrew"
              onClick={() => sound.playClick()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 px-6 py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-cyan-500/25 transition hover:scale-[1.02] hover:brightness-110"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              <span>
                {homebrewSavedCount > 0
                  ? "Resume GBA Homebrew"
                  : "Play 10 GBA Games Now"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div className="text-center text-[11px] text-slate-400">
              Separate from FRLG+ • Auto-Saves on Leave
            </div>
          </div>
        </div>
      </section>

      {/* Category Filter + Arcade Floor Grid */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Arcade Floor
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              {arcadeGames.length} playable games &amp; FPS tools — pick a
              cabinet or filter by genre.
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
