import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Globe2,
  Heart,
  RotateCcw,
  Timer,
  XCircle,
} from "lucide-react";
import { ConfettiBurst } from "~/components/ConfettiBurst";
import { FlagImage } from "~/components/FlagImage";
import { GameHeader } from "~/components/GameHeader";
import { REGIONS, type RegionFilter } from "~/data/flags";
import {
  createFlagDeck,
  createFlagRound,
  getFlagsByRegion,
  type FlagRound,
} from "~/lib/flag-engine";
import { buildGameJsonLd, buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import {
  loadStats,
  recordGamePlay,
  subscribeStats,
  unlockAchievement,
} from "~/lib/storage";

export function meta() {
  const description =
    "Test your world geography in Flag Blitz: identify 100+ crisp SVG country flags across Blitz, Zen practice, and 15-Flag Speedrun modes with region filters and keyboard shortcuts.";
  return buildPageMeta({
    title: "Flag Blitz — Free World Flag Quiz Game | GRames 2027",
    description,
    path: "/flaggame",
    keywords:
      "guess the flag game, world flag quiz online, geography flag trivia, free flag speedrun game, GRames Flag Blitz",
    jsonLd: buildGameJsonLd({
      name: "Flag Blitz",
      description,
      path: "/flaggame",
      genre: "Trivia / Geography",
    }),
  });
}

type FlagMode = "blitz" | "zen" | "speedrun";
type RoundState = "playing" | "correct" | "wrong" | "timeout";

const BLITZ_TIME_MS = 8500;
const SPEEDRUN_COUNT = 15;

export default function FlagGameRoute() {
  const [mode, setMode] = useState<FlagMode>("blitz");
  const [region, setRegion] = useState<RegionFilter>("All");
  const pool = useMemo(() => getFlagsByRegion(region), [region]);

  const [round, setRound] = useState<FlagRound>(() => ({
    target: pool[0],
    options: pool.slice(0, 4),
  }));
  const [deck, setDeck] = useState<FlagRound[]>([]);
  const [deckIndex, setDeckIndex] = useState(0);

  const [roundState, setRoundState] = useState<RoundState>("playing");
  const [pickedCode, setPickedCode] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);

  const [timeLeftMs, setTimeLeftMs] = useState(BLITZ_TIME_MS);
  const [speedrunElapsedMs, setSpeedrunElapsedMs] = useState(0);
  const [bestScore, setBestScore] = useState(0);

  const nextTimerRef = useRef<number | null>(null);
  const speedrunStartRef = useRef<number>(0);

  useEffect(() => {
    setRound(createFlagRound(getFlagsByRegion("All")));
    setBestScore(loadStats().bests.flagBestScore);
    return subscribeStats(() =>
      setBestScore(loadStats().bests.flagBestScore)
    );
  }, []);

  const clearPendingNext = () => {
    if (nextTimerRef.current) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  };

  const startSession = useCallback(
    (nextMode: FlagMode, nextRegion: RegionFilter) => {
      clearPendingNext();
      const nextPool = getFlagsByRegion(nextRegion);
      setMode(nextMode);
      setRegion(nextRegion);
      setScore(0);
      setStreak(0);
      setBestSessionStreak(0);
      setCorrectCount(0);
      setTotalAnswered(0);
      setLives(3);
      setGameOver(false);
      setRoundState("playing");
      setPickedCode(null);
      setTimeLeftMs(BLITZ_TIME_MS);
      speedrunStartRef.current = Date.now();
      setSpeedrunElapsedMs(0);

      if (nextMode === "speedrun") {
        const newDeck = createFlagDeck(nextPool, SPEEDRUN_COUNT);
        setDeck(newDeck);
        setDeckIndex(0);
        setRound(newDeck[0]);
      } else {
        setDeck([]);
        setDeckIndex(0);
        setRound(createFlagRound(nextPool));
      }
    },
    []
  );

  useEffect(() => {
    return () => clearPendingNext();
  }, []);

  const finishSession = useCallback(
    (finalScore: number, finalBestStreak: number) => {
      setGameOver(true);
      recordGamePlay("flaggame", (stats) => {
        if (finalScore > stats.bests.flagBestScore) {
          stats.bests.flagBestScore = finalScore;
        }
        if (finalBestStreak > stats.bests.flagBestStreak) {
          stats.bests.flagBestStreak = finalBestStreak;
        }
        if (finalBestStreak >= 10) {
          unlockAchievement(stats, "flag_savant");
        }
      });
    },
    []
  );

  const advanceRound = useCallback(
    (currentScore: number, currentBestStreak: number) => {
      if (mode === "speedrun") {
        const nextIdx = deckIndex + 1;
        if (nextIdx >= deck.length) {
          setSpeedrunElapsedMs(Date.now() - speedrunStartRef.current);
          sound.playWin();
          finishSession(currentScore, currentBestStreak);
          return;
        }
        setDeckIndex(nextIdx);
        setRound(deck[nextIdx]);
      } else {
        setRound((prev) => createFlagRound(pool, prev.target.code));
      }
      setRoundState("playing");
      setPickedCode(null);
      setTimeLeftMs(BLITZ_TIME_MS);
    },
    [deck, deckIndex, finishSession, mode, pool]
  );

  // Blitz countdown timer
  useEffect(() => {
    if (mode !== "blitz" || roundState !== "playing" || gameOver) return;

    const tick = window.setInterval(() => {
      setTimeLeftMs((prev) => {
        if (prev <= 50) {
          window.clearInterval(tick);
          sound.playError();
          setRoundState("timeout");
          setTotalAnswered((t) => t + 1);
          setStreak(0);
          const remaining = lives - 1;
          setLives(remaining);

          nextTimerRef.current = window.setTimeout(() => {
            if (remaining <= 0) {
              finishSession(score, bestSessionStreak);
            } else {
              advanceRound(score, bestSessionStreak);
            }
          }, 1350);
          return 0;
        }
        return prev - 50;
      });
    }, 50);

    return () => window.clearInterval(tick);
  }, [
    advanceRound,
    bestSessionStreak,
    finishSession,
    gameOver,
    lives,
    mode,
    roundState,
    score,
  ]);

  // Live speedrun timer
  useEffect(() => {
    if (mode !== "speedrun" || gameOver) return;
    const id = window.setInterval(() => {
      setSpeedrunElapsedMs(Date.now() - speedrunStartRef.current);
    }, 100);
    return () => window.clearInterval(id);
  }, [gameOver, mode]);

  const handleSelect = useCallback(
    (code: string) => {
      if (roundState !== "playing" || gameOver) return;

      setPickedCode(code);
      setTotalAnswered((t) => t + 1);

      if (code === round.target.code) {
        sound.playSuccess();
        const nextStreak = streak + 1;
        const nextBestStreak = Math.max(bestSessionStreak, nextStreak);
        const speedBonus =
          mode === "blitz" ? Math.round((timeLeftMs / BLITZ_TIME_MS) * 50) : 0;
        const pointsEarned = 100 + Math.min(nextStreak - 1, 10) * 15 + speedBonus;
        const nextScore = score + pointsEarned;

        setRoundState("correct");
        setStreak(nextStreak);
        setBestSessionStreak(nextBestStreak);
        setCorrectCount((c) => c + 1);
        setScore(nextScore);

        if (nextStreak >= 10) {
          recordGamePlay("flaggame", (stats) => {
            if (nextScore > stats.bests.flagBestScore) {
              stats.bests.flagBestScore = nextScore;
            }
            if (nextBestStreak > stats.bests.flagBestStreak) {
              stats.bests.flagBestStreak = nextBestStreak;
            }
            unlockAchievement(stats, "flag_savant");
          });
        }

        nextTimerRef.current = window.setTimeout(() => {
          advanceRound(nextScore, nextBestStreak);
        }, 720);
      } else {
        sound.playError();
        setRoundState("wrong");
        setStreak(0);
        const remaining = mode === "blitz" ? lives - 1 : lives;
        if (mode === "blitz") setLives(remaining);

        nextTimerRef.current = window.setTimeout(() => {
          if (mode === "blitz" && remaining <= 0) {
            finishSession(score, bestSessionStreak);
          } else {
            advanceRound(score, bestSessionStreak);
          }
        }, 1250);
      }
    },
    [
      advanceRound,
      bestSessionStreak,
      finishSession,
      gameOver,
      lives,
      mode,
      round.target.code,
      roundState,
      score,
      streak,
      timeLeftMs,
    ]
  );

  // Keyboard shortcuts 1-4
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameOver || roundState !== "playing") return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < round.options.length) {
        handleSelect(round.options[idx].code);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gameOver, handleSelect, round.options, roundState]);

  const accuracy =
    totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 100;
  const progressPct = Math.max(0, (timeLeftMs / BLITZ_TIME_MS) * 100);

  return (
    <div className="space-y-6 pb-8">
      <ConfettiBurst active={gameOver && mode === "speedrun"} />

      <GameHeader
        emoji="🏁"
        title="Flag Blitz"
        subtitle="Identify world flags under pressure, train in Zen mode, or race a 15-flag Speedrun."
        badge="Upgraded"
        bestLabel={bestScore > 0 ? `Best: ${bestScore} pts` : null}
        controlsHint="Click or press keys 1–4"
      />

      {/* Mode & Region Selector */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "blitz", label: "Blitz (3 Lives)" },
              { id: "speedrun", label: "Speedrun 15" },
              { id: "zen", label: "Zen Practice" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                sound.playClick();
                startSession(m.id, region);
              }}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                mode === m.id
                  ? "bg-sky-600 text-white shadow-md shadow-sky-600/30"
                  : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Globe2 className="mr-1 h-4 w-4 text-slate-400" />
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                sound.playClick();
                startSession(mode, r);
              }}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                region === r
                  ? "border border-violet-400/50 bg-violet-500/20 text-violet-200"
                  : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Live HUD */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="text-[11px] font-semibold text-slate-400 uppercase">
            Score
          </div>
          <div className="font-mono-num mt-0.5 text-xl font-bold text-white">
            {score}
          </div>
        </div>
        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 uppercase">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            Streak
          </div>
          <div className="font-mono-num mt-0.5 text-xl font-bold text-amber-300">
            {streak}
          </div>
        </div>
        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="text-[11px] font-semibold text-slate-400 uppercase">
            Accuracy
          </div>
          <div className="font-mono-num mt-0.5 text-xl font-bold text-emerald-300">
            {accuracy}%
          </div>
        </div>
        <div className="glass-panel rounded-2xl px-4 py-3">
          {mode === "blitz" ? (
            <>
              <div className="text-[11px] font-semibold text-slate-400 uppercase">
                Lives
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`h-5 w-5 transition ${
                      i < lives
                        ? "fill-rose-500 text-rose-500"
                        : "text-slate-700"
                    }`}
                  />
                ))}
              </div>
            </>
          ) : mode === "speedrun" ? (
            <>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 uppercase">
                <Timer className="h-3.5 w-3.5 text-sky-400" />
                Progress
              </div>
              <div className="font-mono-num mt-0.5 text-xl font-bold text-sky-300">
                {Math.min(deckIndex + 1, SPEEDRUN_COUNT)}/{SPEEDRUN_COUNT}{" "}
                <span className="text-xs text-slate-400">
                  ({(speedrunElapsedMs / 1000).toFixed(1)}s)
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="text-[11px] font-semibold text-slate-400 uppercase">
                Solved
              </div>
              <div className="font-mono-num mt-0.5 text-xl font-bold text-sky-300">
                {correctCount}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Arena */}
      {gameOver ? (
        <div className="glass-panel animate-pop-in mx-auto max-w-xl rounded-3xl p-8 text-center">
          <div className="text-5xl">{mode === "speedrun" ? "🏆" : "🏁"}</div>
          <h2 className="font-display mt-3 text-3xl font-bold text-white">
            {mode === "speedrun" ? "Speedrun Complete!" : "Blitz Finished"}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Final score:{" "}
            <span className="font-mono-num font-bold text-white">{score}</span>{" "}
            • Best streak:{" "}
            <span className="font-mono-num font-bold text-amber-300">
              {bestSessionStreak}
            </span>{" "}
            • Accuracy:{" "}
            <span className="font-mono-num font-bold text-emerald-300">
              {accuracy}%
            </span>
            {mode === "speedrun" && (
              <>
                {" "}
                • Time:{" "}
                <span className="font-mono-num font-bold text-sky-300">
                  {(speedrunElapsedMs / 1000).toFixed(2)}s
                </span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              startSession(mode, region);
            }}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      ) : (
        <div className="glass-panel mx-auto max-w-2xl overflow-hidden rounded-3xl p-6 sm:p-8">
          {/* Timer bar in Blitz */}
          {mode === "blitz" && (
            <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  progressPct > 45
                    ? "bg-gradient-to-r from-sky-400 to-violet-500"
                    : progressPct > 22
                      ? "bg-amber-400"
                      : "bg-rose-500"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}

          <div className="text-center">
            <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Which country does this flag belong to?
            </div>

            <div className="my-6 flex justify-center">
              <FlagImage
                code={round.target.code}
                name={round.target.name}
                emoji={round.target.flag}
                className="h-36 w-56 sm:h-44 sm:w-68"
              />
            </div>

            {/* Feedback Banner */}
            <div className="mb-5 min-h-[32px]">
              {roundState === "correct" && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-sm font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Correct! Capital: {round.target.capital}
                </div>
              )}
              {roundState === "wrong" && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-3.5 py-1 text-sm font-semibold text-rose-200">
                  <XCircle className="h-4 w-4" />
                  That was {round.target.name}
                </div>
              )}
              {roundState === "timeout" && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-sm font-semibold text-amber-200">
                  <Timer className="h-4 w-4" />
                  Time&apos;s up! It was {round.target.name}
                </div>
              )}
            </div>
          </div>

          {/* 4 Answer Options */}
          <div className="grid gap-3 sm:grid-cols-2">
            {round.options.map((opt, idx) => {
              const isTarget = opt.code === round.target.code;
              const isPicked = opt.code === pickedCode;

              let style =
                "border-white/12 bg-white/6 text-white hover:border-sky-400/60 hover:bg-white/12";
              if (roundState !== "playing") {
                if (isTarget) {
                  style =
                    "border-emerald-400 bg-emerald-500/25 text-emerald-100 shadow-lg shadow-emerald-500/20";
                } else if (isPicked) {
                  style =
                    "border-rose-400 bg-rose-500/25 text-rose-100 animate-shake";
                } else {
                  style = "border-white/8 bg-white/[0.03] text-slate-500";
                }
              }

              return (
                <button
                  key={opt.code}
                  type="button"
                  disabled={roundState !== "playing"}
                  onClick={() => handleSelect(opt.code)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition sm:text-base disabled:cursor-default ${style}`}
                >
                  <span className="truncate">{opt.name}</span>
                  <span className="font-mono-num shrink-0 rounded-md border border-white/15 bg-black/25 px-1.5 py-0.5 text-xs text-slate-300">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
