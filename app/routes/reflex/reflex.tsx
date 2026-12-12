import { useCallback, useEffect, useRef, useState } from "react";
import { Crosshair, Flame, RotateCcw, Timer, Zap } from "lucide-react";
import { ConfettiBurst } from "~/components/ConfettiBurst";
import { GameHeader } from "~/components/GameHeader";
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
    "Measure your millisecond reaction speed in Reflex Arena! Compete across a 5-round Lightning Reflex timer with false-start detection and a 30-second neon Target Grid aim sprint.";
  return buildPageMeta({
    title: "Reflex Arena — Free Millisecond Reaction Time Test | GRames 2027",
    description,
    path: "/reflex",
    keywords:
      "reaction time test, reflex speed test online, aim trainer grid rush, millisecond reflex benchmark, GRames Reflex Arena",
    jsonLd: buildGameJsonLd({
      name: "Reflex Arena",
      description,
      path: "/reflex",
      genre: "Action / Speed",
    }),
  });
}

type ReflexMode = "lightning" | "grid";
type LightningPhase = "idle" | "waiting" | "ready" | "early" | "result" | "done";

const LIGHTNING_ROUNDS = 5;
const GRID_DURATION_SEC = 30;
const GRID_CELLS = 16;

function getReflexTier(avgMs: number): { label: string; color: string } {
  if (avgMs <= 190) return { label: "Cybernetic Pro", color: "text-cyan-300" };
  if (avgMs <= 235) return { label: "Esports Ready", color: "text-emerald-300" };
  if (avgMs <= 290) return { label: "Sharp Reflex", color: "text-violet-300" };
  return { label: "Warming Up", color: "text-amber-300" };
}

export default function ReflexArenaRoute() {
  const [mode, setMode] = useState<ReflexMode>("lightning");

  // Lightning Reflex state
  const [phase, setPhase] = useState<LightningPhase>("idle");
  const [roundTimes, setRoundTimes] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const readyAtRef = useRef<number>(0);
  const waitTimerRef = useRef<number | null>(null);

  // Grid Rush state
  const [gridRunning, setGridRunning] = useState(false);
  const [gridFinished, setGridFinished] = useState(false);
  const [gridTimeLeft, setGridTimeLeft] = useState(GRID_DURATION_SEC);
  const [activeTarget, setActiveTarget] = useState<number>(5);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [combo, setCombo] = useState(0);
  const [gridScore, setGridScore] = useState(0);

  const [bestAvgMs, setBestAvgMs] = useState<number | null>(null);
  const [bestGrid, setBestGrid] = useState<number>(0);

  useEffect(() => {
    const sync = () => {
      const s = loadStats();
      setBestAvgMs(s.bests.reflexBestAvgMs);
      setBestGrid(s.bests.reflexBestGridScore);
    };
    sync();
    return subscribeStats(sync);
  }, []);

  const clearWaitTimer = useCallback(() => {
    if (waitTimerRef.current) {
      window.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearWaitTimer();
  }, [clearWaitTimer]);

  const queueNextSignal = useCallback(() => {
    clearWaitTimer();
    setPhase("waiting");
    const delayMs = 1350 + Math.random() * 2400;
    waitTimerRef.current = window.setTimeout(() => {
      readyAtRef.current = performance.now();
      setPhase("ready");
      sound.playTone(880, 0.08, "sine", 0.12);
    }, delayMs);
  }, [clearWaitTimer]);

  const handleLightningTap = useCallback(() => {
    if (phase === "idle" || phase === "done") {
      setRoundTimes([]);
      setLastMs(null);
      queueNextSignal();
      return;
    }

    if (phase === "waiting") {
      clearWaitTimer();
      sound.playError();
      setPhase("early");
      return;
    }

    if (phase === "early" || phase === "result") {
      queueNextSignal();
      return;
    }

    if (phase === "ready") {
      const reactionMs = Math.max(
        1,
        Math.round(performance.now() - readyAtRef.current)
      );
      sound.playSuccess();
      const updated = [...roundTimes, reactionMs];
      setRoundTimes(updated);
      setLastMs(reactionMs);

      if (updated.length >= LIGHTNING_ROUNDS) {
        const avg = Math.round(
          updated.reduce((acc, v) => acc + v, 0) / updated.length
        );
        setPhase("done");
        sound.playWin();
        recordGamePlay("reflex", (stats) => {
          if (
            stats.bests.reflexBestAvgMs === null ||
            avg < stats.bests.reflexBestAvgMs
          ) {
            stats.bests.reflexBestAvgMs = avg;
          }
          if (avg < 240) {
            unlockAchievement(stats, "lightning_reflex");
          }
        });
      } else {
        setPhase("result");
      }
    }
  }, [clearWaitTimer, phase, queueNextSignal, roundTimes]);

  // Spacebar shortcut for Lightning mode
  useEffect(() => {
    if (mode !== "lightning") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        handleLightningTap();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleLightningTap, mode]);

  // Grid Rush timer
  useEffect(() => {
    if (!gridRunning) return;
    const id = window.setInterval(() => {
      setGridTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          setGridRunning(false);
          setGridFinished(true);
          sound.playWin();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [gridRunning]);

  // Record Grid Rush score on finish
  useEffect(() => {
    if (!gridFinished) return;
    recordGamePlay("reflex", (stats) => {
      if (gridScore > stats.bests.reflexBestGridScore) {
        stats.bests.reflexBestGridScore = gridScore;
      }
      if (hits >= 25) {
        unlockAchievement(stats, "grid_sharpshooter");
      }
    });
  }, [gridFinished, gridScore, hits]);

  const startGridRush = () => {
    sound.playClick();
    setHits(0);
    setMisses(0);
    setCombo(0);
    setGridScore(0);
    setGridTimeLeft(GRID_DURATION_SEC);
    setGridFinished(false);
    setActiveTarget(Math.floor(Math.random() * GRID_CELLS));
    setGridRunning(true);
  };

  const handleCellClick = (index: number) => {
    if (!gridRunning) return;
    if (index === activeTarget) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setHits((h) => h + 1);
      setGridScore((s) => s + 10 + Math.min(nextCombo, 10) * 2);
      sound.playTone(540 + Math.min(nextCombo, 12) * 28, 0.06, "triangle", 0.1);

      let next = Math.floor(Math.random() * GRID_CELLS);
      while (next === index) {
        next = Math.floor(Math.random() * GRID_CELLS);
      }
      setActiveTarget(next);
    } else {
      setCombo(0);
      setMisses((m) => m + 1);
      sound.playError();
    }
  };

  const avgMs =
    roundTimes.length > 0
      ? Math.round(roundTimes.reduce((a, b) => a + b, 0) / roundTimes.length)
      : null;

  const gridAccuracy =
    hits + misses > 0 ? Math.round((hits / (hits + misses)) * 100) : 100;

  return (
    <div className="space-y-6 pb-8">
      <ConfettiBurst
        active={
          (mode === "lightning" && phase === "done" && (avgMs ?? 999) < 260) ||
          (mode === "grid" && gridFinished && hits >= 20)
        }
      />

      <GameHeader
        emoji="⚡"
        title="Reflex Arena"
        subtitle="Measure raw millisecond reaction speed or sprint through a 30-second neon target grid."
        badge="New 2027"
        bestLabel={
          mode === "lightning"
            ? bestAvgMs !== null
              ? `Best Avg: ${bestAvgMs} ms`
              : null
            : bestGrid > 0
              ? `Best Grid: ${bestGrid} pts`
              : null
        }
        controlsHint={
          mode === "lightning" ? "Click pad or press Space" : "Click glowing targets"
        }
      />

      {/* Mode Switcher */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              clearWaitTimer();
              setGridRunning(false);
              setMode("lightning");
              setPhase("idle");
            }}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              mode === "lightning"
                ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30"
                : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <Zap className="h-4 w-4" />
            Lightning Reflex (5 Rounds)
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              clearWaitTimer();
              setMode("grid");
            }}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              mode === "grid"
                ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30"
                : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <Crosshair className="h-4 w-4" />
            30s Target Grid
          </button>
        </div>
      </div>

      {mode === "lightning" ? (
        <div className="mx-auto max-w-2xl space-y-5">
          {/* Interactive Reaction Surface */}
          <button
            type="button"
            onMouseDown={handleLightningTap}
            className={`flex min-h-[300px] w-full cursor-pointer flex-col items-center justify-center rounded-3xl border-2 p-8 text-center transition-colors duration-150 select-none ${
              phase === "waiting"
                ? "border-rose-400/60 bg-rose-600/25 text-rose-100"
                : phase === "ready"
                  ? "border-emerald-300 bg-emerald-500/85 text-slate-950 shadow-[0_0_60px_rgba(16,185,129,0.65)]"
                  : phase === "early"
                    ? "border-amber-400/60 bg-amber-500/20 text-amber-100"
                    : "glass-panel border-cyan-400/35 text-white hover:border-cyan-400/70"
            }`}
          >
            {phase === "idle" && (
              <>
                <Zap className="h-12 w-12 text-cyan-400" />
                <div className="font-display mt-4 text-3xl font-bold">
                  Tap or Press Space to Start
                </div>
                <p className="mt-2 max-w-md text-sm text-slate-300">
                  Wait for the pad to flash{" "}
                  <strong className="text-emerald-300">neon green</strong>, then
                  react instantly. Five rounds determine your average latency.
                </p>
              </>
            )}

            {phase === "waiting" && (
              <>
                <div className="text-xs font-bold tracking-widest uppercase">
                  Round {roundTimes.length + 1} of {LIGHTNING_ROUNDS}
                </div>
                <div className="font-display mt-3 text-4xl font-bold">
                  Wait for Green...
                </div>
                <p className="mt-2 text-sm opacity-80">
                  Don&apos;t jump the gun!
                </p>
              </>
            )}

            {phase === "ready" && (
              <>
                <div className="font-display text-5xl font-black tracking-tight">
                  CLICK NOW!
                </div>
              </>
            )}

            {phase === "early" && (
              <>
                <div className="font-display text-3xl font-bold">
                  Too Early! False Start
                </div>
                <p className="mt-2 text-sm">
                  Tap anywhere or press Space to retry this round.
                </p>
              </>
            )}

            {phase === "result" && lastMs !== null && (
              <>
                <div className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
                  Round {roundTimes.length} of {LIGHTNING_ROUNDS}
                </div>
                <div className="font-mono-num mt-2 text-6xl font-bold text-white">
                  {lastMs}
                  <span className="ml-1 text-2xl text-cyan-300">ms</span>
                </div>
                <p className="mt-3 text-sm text-slate-300">
                  Tap or press Space for the next round.
                </p>
              </>
            )}

            {phase === "done" && avgMs !== null && (
              <>
                <div
                  className={`text-xs font-bold tracking-widest uppercase ${getReflexTier(avgMs).color}`}
                >
                  {getReflexTier(avgMs).label}
                </div>
                <div className="font-mono-num mt-2 text-6xl font-bold text-white">
                  {avgMs}
                  <span className="ml-1 text-2xl text-cyan-300">ms avg</span>
                </div>
                <p className="mt-2 text-sm text-slate-300">
                  Fastest split: {Math.min(...roundTimes)} ms • Tap to run it
                  back!
                </p>
              </>
            )}
          </button>

          {/* 5-Round Visual Breakdown */}
          {roundTimes.length > 0 && (
            <div className="glass-panel rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold uppercase">Round Splits</span>
                {avgMs !== null && (
                  <span className="font-mono-num text-cyan-300">
                    Current Avg: {avgMs} ms
                  </span>
                )}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: LIGHTNING_ROUNDS }, (_, idx) => {
                  const val = roundTimes[idx];
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-white/10 bg-black/30 p-2.5 text-center"
                    >
                      <div className="text-[10px] text-slate-500">
                        R{idx + 1}
                      </div>
                      <div className="font-mono-num mt-0.5 text-sm font-bold text-white">
                        {val !== undefined ? `${val}ms` : "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 30s Target Grid Rush */
        <div className="mx-auto max-w-xl space-y-5">
          <div className="grid grid-cols-4 gap-3">
            <div className="glass-panel rounded-2xl px-3 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                <Timer className="h-3 w-3 text-cyan-400" />
                Time
              </div>
              <div className="font-mono-num text-lg font-bold text-white">
                {gridTimeLeft}s
              </div>
            </div>
            <div className="glass-panel rounded-2xl px-3 py-2.5 text-center">
              <div className="text-[10px] font-semibold text-slate-400 uppercase">
                Score
              </div>
              <div className="font-mono-num text-lg font-bold text-cyan-300">
                {gridScore}
              </div>
            </div>
            <div className="glass-panel rounded-2xl px-3 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                <Flame className="h-3 w-3 text-amber-400" />
                Combo
              </div>
              <div className="font-mono-num text-lg font-bold text-amber-300">
                {combo}x
              </div>
            </div>
            <div className="glass-panel rounded-2xl px-3 py-2.5 text-center">
              <div className="text-[10px] font-semibold text-slate-400 uppercase">
                Accuracy
              </div>
              <div className="font-mono-num text-lg font-bold text-emerald-300">
                {gridAccuracy}%
              </div>
            </div>
          </div>

          <div className="glass-panel relative rounded-3xl p-5">
            <div className="grid aspect-square grid-cols-4 gap-3">
              {Array.from({ length: GRID_CELLS }, (_, idx) => {
                const isTarget = gridRunning && idx === activeTarget;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!gridRunning}
                    onMouseDown={() => handleCellClick(idx)}
                    aria-label={isTarget ? "Active target" : "Empty grid cell"}
                    className={`flex cursor-pointer items-center justify-center rounded-2xl border-2 transition-all duration-75 disabled:cursor-default ${
                      isTarget
                        ? "scale-[1.03] border-cyan-200 bg-gradient-to-br from-cyan-400 to-blue-500 shadow-[0_0_32px_rgba(6,182,212,0.85)]"
                        : "border-white/10 bg-white/[0.04] hover:border-white/20"
                    }`}
                  >
                    {isTarget && (
                      <Crosshair className="h-7 w-7 text-slate-950" />
                    )}
                  </button>
                );
              })}
            </div>

            {!gridRunning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl bg-[#070711]/82 p-6 text-center backdrop-blur-sm">
                {gridFinished ? (
                  <>
                    <div className="text-4xl">🎯</div>
                    <h2 className="font-display mt-2 text-2xl font-bold text-white">
                      Sprint Complete!
                    </h2>
                    <p className="mt-1 text-sm text-slate-300">
                      <strong className="font-mono-num text-cyan-300">
                        {gridScore} pts
                      </strong>{" "}
                      • {hits} hits • {gridAccuracy}% accuracy
                    </p>
                  </>
                ) : (
                  <>
                    <Crosshair className="h-10 w-10 text-cyan-400" />
                    <h2 className="font-display mt-3 text-2xl font-bold text-white">
                      30-Second Target Sprint
                    </h2>
                    <p className="mt-1 max-w-xs text-xs text-slate-300">
                      Hit glowing cyan tiles as fast as possible. Misses reset
                      your combo multiplier!
                    </p>
                  </>
                )}

                <button
                  type="button"
                  onClick={startGridRush}
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/30 transition hover:brightness-110"
                >
                  <RotateCcw className="h-4 w-4" />
                  {gridFinished ? "Sprint Again" : "Start 30s Sprint"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
