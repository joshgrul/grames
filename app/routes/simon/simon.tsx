import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Sparkles, Zap } from "lucide-react";
import { ConfettiBurst } from "~/components/ConfettiBurst";
import { GameHeader } from "~/components/GameHeader";
import {
  SIMON_PADS,
  evaluateSimonInput,
  getPlaybackStepMs,
  nextSequenceStep,
  type SimonMode,
} from "~/lib/simon-engine";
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
    "Play Simon Pulse free online: a neon audio-pattern memory game with live Web Audio synth harmonies, Classic, Turbo, and reverse Mirror modes, plus Q/W/A/S keyboard shortcuts.";
  return buildPageMeta({
    title: "Simon Pulse — Free Neon Audio Memory Game | GRames 2027",
    description,
    path: "/simon",
    keywords:
      "simon says game online, memory pattern game, audio synth memory game, mirror simon mode, GRames Simon Pulse",
    jsonLd: buildGameJsonLd({
      name: "Simon Pulse",
      description,
      path: "/simon",
      genre: "Memory / Rhythm",
    }),
  });
}

type Phase = "idle" | "watching" | "playing" | "gameover";

const KEY_TO_PAD: Record<string, number> = {
  q: 0,
  "1": 0,
  arrowup: 0,
  w: 1,
  "2": 1,
  arrowright: 1,
  a: 2,
  "3": 2,
  arrowleft: 2,
  s: 3,
  "4": 3,
  arrowdown: 3,
};

export default function SimonRoute() {
  const [mode, setMode] = useState<SimonMode>("classic");
  const [phase, setPhase] = useState<Phase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState(
    "Press Start to hear and repeat the synth pattern."
  );
  const [celebrate, setCelebrate] = useState(false);

  const [bestByMode, setBestByMode] = useState<Partial<Record<string, number>>>(
    {}
  );

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setBestByMode(loadStats().bests.simonBestRound);
    return subscribeStats(() =>
      setBestByMode(loadStats().bests.simonBestRound)
    );
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const flashPad = useCallback(
    (padId: number, durationMs: number) => {
      setActivePad(padId);
      sound.playSimonPad(padId, durationMs / 1000);
      schedule(() => {
        setActivePad((curr) => (curr === padId ? null : curr));
      }, Math.max(120, durationMs - 60));
    },
    [schedule]
  );

  const playSequence = useCallback(
    (seq: number[], currentMode: SimonMode) => {
      clearTimers();
      setPhase("watching");
      setInputIndex(0);
      setStatusMessage(
        currentMode === "mirror"
          ? `Watch Round ${seq.length} — then repeat it BACKWARDS!`
          : `Watch Round ${seq.length}...`
      );

      const stepMs = getPlaybackStepMs(seq.length, currentMode);
      seq.forEach((padId, i) => {
        schedule(() => {
          flashPad(padId, stepMs * 0.72);
        }, 420 + i * stepMs);
      });

      schedule(() => {
        setPhase("playing");
        setStatusMessage(
          currentMode === "mirror"
            ? "Your turn! Repeat in REVERSE order."
            : "Your turn! Repeat the sequence."
        );
      }, 420 + seq.length * stepMs + 140);
    },
    [clearTimers, flashPad, schedule]
  );

  const startGame = useCallback(
    (selectedMode: SimonMode = mode) => {
      clearTimers();
      setMode(selectedMode);
      setCelebrate(false);
      const firstSeq = nextSequenceStep([]);
      setSequence(firstSeq);
      playSequence(firstSeq, selectedMode);
    },
    [clearTimers, mode, playSequence]
  );

  const handlePadPress = useCallback(
    (padId: number) => {
      if (phase !== "playing") return;

      flashPad(padId, 240);
      const outcome = evaluateSimonInput(sequence, inputIndex, padId, mode);

      if (outcome === "wrong") {
        clearTimers();
        sound.playError();
        const completedRounds = Math.max(0, sequence.length - 1);
        setPhase("gameover");
        setStatusMessage(
          `Missed on Round ${sequence.length}! You completed ${completedRounds} round${completedRounds === 1 ? "" : "s"}.`
        );

        recordGamePlay("simon", (stats) => {
          const prev = stats.bests.simonBestRound[mode] ?? 0;
          if (completedRounds > prev) {
            stats.bests.simonBestRound[mode] = completedRounds;
          }
          if (completedRounds >= 8) {
            unlockAchievement(stats, "simon_pro");
          }
        });
        return;
      }

      if (outcome === "round-complete") {
        const cleared = sequence.length;
        setPhase("watching");
        setStatusMessage(`Round ${cleared} cleared!`);

        if (cleared >= 8) {
          setCelebrate(true);
          recordGamePlay("simon", (stats) => {
            const prev = stats.bests.simonBestRound[mode] ?? 0;
            if (cleared > prev) stats.bests.simonBestRound[mode] = cleared;
            unlockAchievement(stats, "simon_pro");
          });
        }

        const nextSeq = nextSequenceStep(sequence);
        setSequence(nextSeq);
        schedule(() => {
          playSequence(nextSeq, mode);
        }, 680);
      } else {
        setInputIndex((idx) => idx + 1);
      }
    },
    [clearTimers, flashPad, inputIndex, mode, phase, playSequence, schedule, sequence]
  );

  // Keyboard support Q / W / A / S or 1-4 or Arrows
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const padId = KEY_TO_PAD[e.key.toLowerCase()];
      if (padId !== undefined) {
        e.preventDefault();
        handlePadPress(padId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePadPress]);

  const currentBest = bestByMode[mode] ?? 0;

  return (
    <div className="space-y-6 pb-8">
      <ConfettiBurst active={celebrate} />

      <GameHeader
        emoji="🎵"
        title="Simon Pulse"
        subtitle="Born from ideas.txt: neon synth pads powered by live Web Audio harmonies."
        badge="From Ideas"
        bestLabel={currentBest > 0 ? `Best (${mode}): Round ${currentBest}` : null}
        controlsHint="Click pads or Q / W / A / S"
      />

      {/* Mode Switcher */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              {
                id: "classic",
                label: "Classic",
                desc: "Steady tempo build-up",
              },
              {
                id: "turbo",
                label: "Turbo",
                desc: "Accelerates rapidly",
              },
              {
                id: "mirror",
                label: "Mirror",
                desc: "Repeat in reverse!",
              },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                sound.playClick();
                clearTimers();
                setMode(m.id);
                setPhase("idle");
                setSequence([]);
                setInputIndex(0);
                setStatusMessage(`Mode set to ${m.label}: ${m.desc}`);
              }}
              className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                mode === m.id
                  ? "bg-fuchsia-600 text-white shadow-md shadow-fuchsia-600/30"
                  : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-300">
          <span className="font-mono-num rounded-lg border border-white/10 bg-black/30 px-3 py-1.5">
            Round: <strong className="text-white">{sequence.length}</strong>
          </span>
          {phase === "playing" && (
            <span className="font-mono-num rounded-lg border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-1.5 text-fuchsia-200">
              Step {inputIndex}/{sequence.length}
            </span>
          )}
        </div>
      </div>

      {/* Main Synth Console */}
      <div className="glass-panel mx-auto flex max-w-xl flex-col items-center rounded-3xl p-6 sm:p-8">
        <div className="mb-5 flex items-center gap-2 rounded-full border border-white/12 bg-black/30 px-4 py-1.5 text-xs font-medium text-slate-200 sm:text-sm">
          {phase === "watching" && (
            <Sparkles className="h-4 w-4 animate-pulse text-fuchsia-400" />
          )}
          {phase === "playing" && <Zap className="h-4 w-4 text-emerald-400" />}
          <span>{statusMessage}</span>
        </div>

        {/* 2x2 Neon Pad Grid with Center Core */}
        <div className="relative grid aspect-square w-full max-w-[360px] grid-cols-2 gap-4">
          {SIMON_PADS.map((pad) => {
            const isLit = activePad === pad.id;
            const cornerClasses = [
              "rounded-tl-[72px] rounded-tr-2xl rounded-bl-2xl rounded-br-2xl",
              "rounded-tr-[72px] rounded-tl-2xl rounded-bl-2xl rounded-br-2xl",
              "rounded-bl-[72px] rounded-tl-2xl rounded-tr-2xl rounded-br-2xl",
              "rounded-br-[72px] rounded-tl-2xl rounded-tr-2xl rounded-bl-2xl",
            ][pad.id];

            return (
              <button
                key={pad.id}
                type="button"
                disabled={phase !== "playing"}
                onClick={() => handlePadPress(pad.id)}
                aria-label={`${pad.label} pad (${pad.keyHint})`}
                className={`relative flex cursor-pointer flex-col items-center justify-center border-2 bg-gradient-to-br transition-all duration-100 disabled:cursor-default ${cornerClasses} ${
                  isLit ? pad.activeClass : pad.baseClass
                }`}
              >
                <span className="font-mono-num rounded-lg border border-white/20 bg-black/30 px-2 py-0.5 text-xs font-bold text-white/85">
                  {pad.keyHint}
                </span>
              </button>
            );
          })}

          {/* Center Core Button */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <button
              type="button"
              onClick={() => startGame(mode)}
              className="pointer-events-auto flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-full border-2 border-white/20 bg-[#0b0c1d] text-white shadow-2xl shadow-black transition hover:scale-105 hover:border-fuchsia-400/70"
            >
              {phase === "idle" || phase === "gameover" ? (
                <>
                  {phase === "gameover" ? (
                    <RotateCcw className="h-5 w-5 text-fuchsia-300" />
                  ) : (
                    <Play className="h-5 w-5 fill-fuchsia-300 text-fuchsia-300" />
                  )}
                  <span className="font-display mt-1 text-xs font-bold tracking-wider uppercase">
                    {phase === "gameover" ? "Retry" : "Start"}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase">
                    Round
                  </span>
                  <span className="font-mono-num text-2xl font-bold text-white">
                    {sequence.length}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
