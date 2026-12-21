import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import {
  ChevronDown,
  CodeXml,
  ArrowUpRight,
  Cpu,
  Crosshair,
  Gamepad2,
  Monitor,
  Ruler,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { COOLMATH_DIRECTORY_PATH } from "~/data/coolmath-featured";
import { GAMES } from "~/data/games";
import { sound } from "~/lib/sound";
import {
  ACHIEVEMENTS,
  createDefaultStats,
  loadStats,
  subscribeAchievements,
  subscribeStats,
  type AchievementDef,
  type PlayerStats,
} from "~/lib/storage";

const repository = "https://github.com/joshgrul/grames";
const sourceLinks = [
  { label: "View on GitHub", href: repository },
  { label: "MIT License", href: repository + "/blob/master/LICENSE" },
  { label: "Contribute", href: repository + "/blob/master/CONTRIBUTING.md" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [soundOn, setSoundOn] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState<PlayerStats>(() => createDefaultStats());
  const [toast, setToast] = useState<AchievementDef | null>(null);

  useEffect(() => {
    setSoundOn(sound.isEnabled());
    setStats(loadStats());

    const unsubSound = sound.subscribe(() => setSoundOn(sound.isEnabled()));
    const unsubStats = subscribeStats(() => setStats(loadStats()));
    const unsubAch = subscribeAchievements((def) => {
      setToast(def);
      sound.playWin();
      window.setTimeout(() => {
        setToast((current) => (current?.id === def.id ? null : current));
      }, 4200);
    });

    return () => {
      unsubSound();
      unsubStats();
      unsubAch();
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  const unlockedCount = stats.unlockedAchievements.length;
  const inCoolmathDirectory =
    location.pathname === "/classics" &&
    new URLSearchParams(location.search).get("shelf") === "coolmath";

  return (
    <div className="relative flex min-h-screen flex-col arcade-grid-bg">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070711]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-1 px-2 min-[420px]:px-4 md:px-5 lg:px-6">
          <Link
            to="/"
            aria-label="GRames home"
            className="group flex min-h-10 shrink-0 items-center gap-1.5 sm:gap-2.5"
          >
            <img
              src="/icon.png"
              alt=""
              className="h-9 w-9 min-[360px]:max-[420px]:hidden rounded-xl shadow-md shadow-violet-600/30 transition-transform duration-200 group-hover:scale-105"
            />
            <div className="hidden items-baseline gap-1.5 min-[360px]:flex">
              <span className="font-display text-xl font-bold tracking-tight text-white">
                GRames
              </span>
              <span className="hidden min-[1180px]:inline rounded-md bg-gradient-to-r from-violet-500/30 to-blue-500/30 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-violet-200 uppercase border border-violet-400/30">
                2027
              </span>
            </div>
          </Link>

          <nav aria-label="Arcade" className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              to={COOLMATH_DIRECTORY_PATH}
              aria-label="Coolmath directory"
              aria-current={inCoolmathDirectory ? "page" : undefined}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-300 px-2.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-200 sm:px-3 sm:text-sm"
            >
              <Monitor className="h-4 w-4" aria-hidden="true" />
              <span className="hidden min-[400px]:inline">Coolmath</span>
            </Link>

            <Link
              to="/aim"
              aria-label="GRames Aim Trainer"
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition sm:px-3 sm:text-sm ${
                location.pathname === "/aim"
                  ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-100"
                  : "border-white/10 bg-white/5 text-slate-200 hover:border-cyan-400/40 hover:bg-white/10"
              }`}
            >
              <Crosshair className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span className="hidden min-[540px]:inline">Aim Trainer</span>
            </Link>

            {/* Separate Sensitivity Calculator Shortcut */}
            <Link
              to="/sensitivity"
              aria-label="Inches per 360 Sensitivity Calculator"
              className={`hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition md:inline-flex md:text-sm ${
                location.pathname === "/sensitivity"
                  ? "border-violet-400/50 bg-violet-500/20 text-violet-100"
                  : "border-white/10 bg-white/5 text-slate-200 hover:border-violet-400/40 hover:bg-white/10"
              }`}
            >
              <Ruler className="h-4 w-4 text-violet-400" />
              <span>Sens Calc</span>
            </Link>

            {/* Separate Instant GBA Homebrew Arcade Shortcut */}
            <Link
              to="/homebrew"
              aria-label="GBA Homebrew Arcade"
              className={`hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition lg:inline-flex lg:text-sm ${
                location.pathname === "/homebrew"
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100"
                  : "border-white/10 bg-white/5 text-slate-200 hover:border-emerald-400/40 hover:bg-white/10"
              }`}
            >
              <Cpu className="h-4 w-4 text-emerald-400" />
              <span>GBA Arcade</span>
            </Link>

            {/* Quick Game Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Games menu"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2 py-2 text-xs font-medium sm:px-3 text-slate-200 transition hover:border-violet-400/40 hover:bg-white/10 sm:text-sm"
              >
                <Gamepad2 className="h-4 w-4 text-violet-400" />
                <span className="hidden sm:inline">Games</span>
                <ChevronDown
                  className={`hidden min-[460px]:inline h-3.5 w-3.5 text-slate-400 transition-transform ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close game menu"
                    className="fixed inset-0 z-30 cursor-default"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="glass-panel animate-pop-in fixed right-3 top-14 z-40 mt-2 w-72 max-w-[94vw] sm:absolute sm:top-auto sm:right-0 rounded-2xl p-2 shadow-2xl shadow-black/80">
                    <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      Jump to Game
                    </div>
                    <div className="mt-1 max-h-[68vh] space-y-1 overflow-y-auto pr-0.5">
                      <Link
                        to="/multiplayer"
                        aria-current={location.pathname === "/multiplayer" ? "page" : undefined}
                        className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium text-cyan-200 transition hover:bg-white/8 hover:text-white"
                      >
                        <Users className="size-5" aria-hidden="true" />
                        Play with friends
                      </Link>
                      {GAMES.map((g) => {
                        const active = location.pathname === g.path;
                        return (
                          <Link
                            key={g.id}
                            to={g.path}
                            className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition ${
                              active
                                ? "bg-violet-500/20 text-white border border-violet-400/30"
                                : "text-slate-300 hover:bg-white/8 hover:text-white"
                            }`}
                          >
                            <span className="text-lg">{g.emoji}</span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-medium">
                                {g.title}
                              </div>
                              <div className="truncate text-xs text-slate-400">
                                {g.category}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Trophy Cabinet / Stats */}
            <Link
              to="/stats"
              aria-label={`Trophy Cabinet: ${unlockedCount} of ${ACHIEVEMENTS.length} achievements unlocked`}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition sm:px-3 sm:text-sm ${
                location.pathname === "/stats"
                  ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                  : "border-white/10 bg-white/5 text-slate-200 hover:border-amber-400/40 hover:bg-white/10"
              }`}
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              <span className="hidden min-[1120px]:inline font-mono-num">
                {unlockedCount}/{ACHIEVEMENTS.length}
              </span>
            </Link>

            {/* Audio toggle */}
            <button
              type="button"
              onClick={() => sound.toggle()}
              aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}
              title={soundOn ? "Sound FX: On" : "Sound FX: Off"}
              className="inline-flex h-10 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-violet-400/40 hover:bg-white/10 hover:text-white"
            >
              {soundOn ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>

            <a
              href={repository}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-violet-400/25 bg-violet-400/10 px-2 text-xs font-semibold text-violet-100 transition hover:border-violet-300/60 hover:bg-violet-400/20 sm:px-2.5"
            >
              <CodeXml aria-hidden="true" className="h-4 w-4 text-violet-300" />
              <span className="sr-only min-[440px]:not-sr-only">Open source</span>
              <span className="sr-only"> on GitHub (opens in a new tab)</span>
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-white/8 bg-[#070711]/60 py-5 text-center text-xs text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 lg:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-slate-300">
              GRames 2027
            </span>
            <span>•</span>
            <span>Built by Joshua Grullon</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/aim" className="hover:text-slate-300 transition">
              Aim Trainer
            </Link>
            <Link to="/sensitivity" className="hover:text-slate-300 transition">
              Inches/360° Calc
            </Link>
            <Link to="/homebrew" className="hover:text-slate-300 transition">
              GBA Homebrew
            </Link>
            <Link to="/classics" className="hover:text-slate-300 transition">
              Web Classics
            </Link>
            <Link to="/stats" className="hover:text-slate-300 transition">
              Trophy Cabinet
            </Link>
          </div>
        </div>
        <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-4 md:flex-row md:text-left">
            <p className="leading-5">
              <span className="block font-semibold text-slate-200 lg:inline">GRames code is open source.</span>{" "}
              Games and media have separate licenses.
            </p>
            <nav aria-label="Project resources" className="flex shrink-0 flex-wrap items-center justify-center gap-x-1 sm:gap-x-2">
              {sourceLinks.map(({ href, label }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-lg px-1.5 font-semibold text-violet-200 transition hover:bg-violet-400/10 hover:text-white sm:px-2.5"
                >
                  {label}
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 max-[375px]:hidden" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ))}
            </nav>
          </div>
        </div>
      </footer>

      {/* Achievement Unlocked Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-pop-in fixed right-4 bottom-5 z-50 flex max-w-sm items-center gap-3.5 rounded-2xl border border-amber-400/45 bg-[#121329]/95 px-4 py-3.5 shadow-2xl shadow-amber-500/20 backdrop-blur-xl"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-2xl border border-amber-400/30">
            {toast.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-amber-300 uppercase">
              <Sparkles className="h-3 w-3" />
              Achievement Unlocked
            </div>
            <div className="font-display text-sm font-bold text-white">
              {toast.title}
            </div>
            <div className="text-xs text-slate-300">{toast.description}</div>
          </div>
        </div>
      )}
    </div>
  );
}
