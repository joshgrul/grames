import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Compass,
  Flame,
  Lightbulb,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import { ConfettiBurst } from "~/components/ConfettiBurst";
import { GameHeader } from "~/components/GameHeader";
import {
  COUNTRY_SILHOUETTES,
  type CountrySilhouette,
} from "~/data/countries";
import { shuffle } from "~/lib/memory-engine";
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
    "Guess the nation from 52 real Natural Earth SVG country outlines! Play 10-Round Challenge, Endless, or Pro Type autocomplete mode with progressive continent, capital, and fact hints.";
  return buildPageMeta({
    title: "Country Silhouette — Guess the Country Outline Quiz | GRames 2027",
    description,
    path: "/country",
    keywords:
      "country silhouette game, guess the country outline, geography map quiz online, worldle alternative, GRames Country Silhouette",
    jsonLd: buildGameJsonLd({
      name: "Country Silhouette",
      description,
      path: "/country",
      genre: "Trivia / Geography",
    }),
  });
}

type InputMode = "choice" | "type";
type SessionMode = "challenge10" | "endless";

const CHALLENGE_ROUNDS = 10;

interface CountryRound {
  target: CountrySilhouette;
  options: CountrySilhouette[];
}

function buildCountryRound(
  previousCode?: string,
  excludedCodes: Set<string> = new Set()
): CountryRound {
  const remaining = COUNTRY_SILHOUETTES.filter(
    (c) => c.code !== previousCode && !excludedCodes.has(c.code)
  );
  const pool = remaining.length > 0 ? remaining : COUNTRY_SILHOUETTES;
  const target = pool[Math.floor(Math.random() * pool.length)];
  const distractors = shuffle(
    COUNTRY_SILHOUETTES.filter((c) => c.code !== target.code)
  ).slice(0, 3);
  return {
    target,
    options: shuffle([target, ...distractors]),
  };
}

export default function CountrySilhouetteRoute() {
  const [inputMode, setInputMode] = useState<InputMode>("choice");
  const [sessionMode, setSessionMode] = useState<SessionMode>("challenge10");
  const [usedCodes, setUsedCodes] = useState<Set<string>>(() => new Set());
  const [round, setRound] = useState<CountryRound>(() => ({
    target: COUNTRY_SILHOUETTES[0],
    options: COUNTRY_SILHOUETTES.slice(0, 4),
  }));
  const [roundNumber, setRoundNumber] = useState(1);

  const [hintsRevealed, setHintsRevealed] = useState(0); // 0..3
  const [status, setStatus] = useState<"playing" | "correct" | "wrong">(
    "playing"
  );
  const [pickedCode, setPickedCode] = useState<string | null>(null);
  const [typedGuess, setTypedGuess] = useState("");

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const [bestScore, setBestScore] = useState(0);

  useEffect(() => {
    setRound(buildCountryRound());
    setBestScore(loadStats().bests.countryBestScore);
    return subscribeStats(() =>
      setBestScore(loadStats().bests.countryBestScore)
    );
  }, []);

  const suggestions = useMemo(() => {
    const q = typedGuess.trim().toLowerCase();
    if (!q) return [];
    return COUNTRY_SILHOUETTES.filter((c) =>
      c.name.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [typedGuess]);

  const restartGame = useCallback(
    (nextSession: SessionMode = sessionMode, nextInput: InputMode = inputMode) => {
      sound.playClick();
      setSessionMode(nextSession);
      setInputMode(nextInput);
      const fresh = buildCountryRound();
      setUsedCodes(new Set([fresh.target.code]));
      setRound(fresh);
      setRoundNumber(1);
      setHintsRevealed(0);
      setStatus("playing");
      setPickedCode(null);
      setTypedGuess("");
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setCorrectCount(0);
      setGameOver(false);
    },
    [inputMode, sessionMode]
  );

  const saveOutcome = useCallback(
    (finalScore: number, finalBestStreak: number) => {
      recordGamePlay("country", (stats) => {
        if (finalScore > stats.bests.countryBestScore) {
          stats.bests.countryBestScore = finalScore;
        }
        if (finalBestStreak > stats.bests.countryBestStreak) {
          stats.bests.countryBestStreak = finalBestStreak;
        }
        if (finalScore >= 800) {
          unlockAchievement(stats, "cartographer");
        }
      });
    },
    []
  );

  const nextRound = useCallback(() => {
    sound.playClick();
    if (sessionMode === "challenge10" && roundNumber >= CHALLENGE_ROUNDS) {
      sound.playWin();
      saveOutcome(score, bestStreak);
      setGameOver(true);
      return;
    }

    const nextUsed = new Set(usedCodes);
    nextUsed.add(round.target.code);
    const next = buildCountryRound(round.target.code, nextUsed);
    nextUsed.add(next.target.code);
    setUsedCodes(nextUsed);
    setRound(next);
    setRoundNumber((r) => r + 1);
    setHintsRevealed(0);
    setStatus("playing");
    setPickedCode(null);
    setTypedGuess("");
  }, [
    bestStreak,
    round.target.code,
    roundNumber,
    saveOutcome,
    score,
    sessionMode,
    usedCodes,
  ]);

  const submitAnswer = useCallback(
    (guessName: string, code?: string) => {
      if (status !== "playing" || gameOver) return;
      const normalizedGuess = guessName.trim().toLowerCase();
      const normalizedTarget = round.target.name.toLowerCase();
      const isCorrect =
        (code && code === round.target.code) ||
        normalizedGuess === normalizedTarget;

      setPickedCode(code ?? null);

      if (isCorrect) {
        sound.playSuccess();
        const basePoints = inputMode === "type" ? 160 : 120;
        const hintPenalty = hintsRevealed * 25;
        const nextStreak = streak + 1;
        const nextBest = Math.max(bestStreak, nextStreak);
        const earned = Math.max(40, basePoints - hintPenalty) + Math.min(nextStreak - 1, 5) * 10;
        const nextScore = score + earned;

        setStatus("correct");
        setScore(nextScore);
        setStreak(nextStreak);
        setBestStreak(nextBest);
        setCorrectCount((c) => c + 1);

        if (sessionMode === "endless" || nextScore >= 800) {
          saveOutcome(nextScore, nextBest);
        }
      } else {
        sound.playError();
        setStatus("wrong");
        setStreak(0);
      }
    },
    [
      bestStreak,
      gameOver,
      hintsRevealed,
      inputMode,
      round.target.code,
      round.target.name,
      saveOutcome,
      score,
      sessionMode,
      status,
      streak,
    ]
  );

  // Keyboard shortcuts 1-4 in multiple-choice mode, Enter for Next Round
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameOver) return;
      if (status !== "playing" && e.key === "Enter") {
        e.preventDefault();
        nextRound();
        return;
      }
      if (inputMode === "choice" && status === "playing") {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < round.options.length) {
          const opt = round.options[idx];
          submitAnswer(opt.name, opt.code);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gameOver, inputMode, nextRound, round.options, status, submitAnswer]);

  const maxRoundPoints = Math.max(
    40,
    (inputMode === "type" ? 160 : 120) - hintsRevealed * 25
  );

  return (
    <div className="space-y-6 pb-8">
      <ConfettiBurst active={gameOver} />

      <GameHeader
        emoji="🗺️"
        title="Country Silhouette"
        subtitle="Born from ideas.txt: identify 52 nations purely from their real geographic outlines."
        badge="From Ideas"
        bestLabel={bestScore > 0 ? `Best: ${bestScore} pts` : null}
        controlsHint="Keys 1–4 or Type • Enter for next"
      />

      {/* Mode Controls */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => restartGame("challenge10", inputMode)}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              sessionMode === "challenge10"
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            10-Round Challenge
          </button>
          <button
            type="button"
            onClick={() => restartGame("endless", inputMode)}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              sessionMode === "endless"
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            Endless Radar
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => restartGame(sessionMode, "choice")}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              inputMode === "choice"
                ? "border border-violet-400/50 bg-violet-500/20 text-violet-200"
                : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
            }`}
          >
            4 Choices
          </button>
          <button
            type="button"
            onClick={() => restartGame(sessionMode, "type")}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              inputMode === "type"
                ? "border border-violet-400/50 bg-violet-500/20 text-violet-200"
                : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
            }`}
          >
            Pro Type (+40 pts)
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="text-[11px] font-semibold text-slate-400 uppercase">
            Round
          </div>
          <div className="font-mono-num mt-0.5 text-lg font-bold text-white">
            {sessionMode === "challenge10"
              ? `${roundNumber}/${CHALLENGE_ROUNDS}`
              : `#${roundNumber}`}
          </div>
        </div>
        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="text-[11px] font-semibold text-slate-400 uppercase">
            Score
          </div>
          <div className="font-mono-num mt-0.5 text-lg font-bold text-emerald-300">
            {score}
          </div>
        </div>
        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 uppercase">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            Streak
          </div>
          <div className="font-mono-num mt-0.5 text-lg font-bold text-amber-300">
            {streak}
          </div>
        </div>
      </div>

      {gameOver ? (
        <div className="glass-panel animate-pop-in mx-auto max-w-xl rounded-3xl p-8 text-center">
          <div className="text-5xl">🗺️</div>
          <h2 className="font-display mt-3 text-3xl font-bold text-white">
            Expedition Complete!
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            You identified{" "}
            <span className="font-mono-num font-bold text-white">
              {correctCount}/{CHALLENGE_ROUNDS}
            </span>{" "}
            countries for{" "}
            <span className="font-mono-num font-bold text-emerald-300">
              {score} pts
            </span>{" "}
            (best streak: {bestStreak}).
          </p>
          <button
            type="button"
            onClick={() => restartGame(sessionMode, inputMode)}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Topographic Silhouette Viewport */}
          <div className="glass-panel relative flex flex-col items-center justify-center overflow-hidden rounded-3xl p-5 lg:col-span-7">
            <div className="mb-3 flex w-full items-center justify-between text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Compass className="h-3.5 w-3.5 text-emerald-400" />
                GEO-SCANNER
              </span>
              <span className="font-mono-num text-emerald-300">
                Worth +{maxRoundPoints} pts
              </span>
            </div>

            <div className="relative flex w-full items-center justify-center rounded-2xl border border-emerald-400/20 bg-[#07111a] p-4 shadow-inner">
              {/* Subtle topographic crosshair lines */}
              <svg
                viewBox="0 0 320 240"
                role="img"
                aria-label="Country silhouette to guess"
                className="h-56 w-full max-w-md sm:h-72"
              >
                <defs>
                  <linearGradient
                    id="countryFill"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                  <filter id="neonGlow">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Radar grid */}
                <g stroke="rgba(52,211,153,0.12)" strokeWidth="0.75">
                  <line x1="0" y1="60" x2="320" y2="60" />
                  <line x1="0" y1="120" x2="320" y2="120" />
                  <line x1="0" y1="180" x2="320" y2="180" />
                  <line x1="80" y1="0" x2="80" y2="240" />
                  <line x1="160" y1="0" x2="160" y2="240" />
                  <line x1="240" y1="0" x2="240" y2="240" />
                </g>

                <path
                  d={round.target.path}
                  fill="url(#countryFill)"
                  fillOpacity="0.82"
                  stroke="#a7f3d0"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  filter="url(#neonGlow)"
                />
              </svg>
            </div>

            {/* Progressive Hints */}
            <div className="mt-4 w-full space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  Intel Hints ({hintsRevealed}/3)
                </span>
                {status === "playing" && hintsRevealed < 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setHintsRevealed((h) => Math.min(3, h + 1));
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Reveal Hint (-25 pts)
                  </button>
                )}
              </div>

              {(hintsRevealed > 0 || status !== "playing") && (
                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  {(hintsRevealed >= 1 || status !== "playing") && (
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-slate-200">
                      <span className="text-slate-400">Continent: </span>
                      <strong className="text-white">
                        {round.target.continent}
                      </strong>
                    </div>
                  )}
                  {(hintsRevealed >= 2 || status !== "playing") && (
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-slate-200">
                      <span className="text-slate-400">Capital: </span>
                      <strong className="text-white">
                        {round.target.capital}
                      </strong>
                    </div>
                  )}
                  {(hintsRevealed >= 3 || status !== "playing") && (
                    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-slate-200 sm:col-span-2">
                      <span className="text-slate-400">Clue: </span>
                      <span>{round.target.fact}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Answer Panel */}
          <div className="glass-panel flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-5">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Identify This Country
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {inputMode === "choice"
                  ? "Select one of the four nations below."
                  : "Type the country name or pick from autocomplete."}
              </p>

              {inputMode === "choice" ? (
                <div className="mt-5 space-y-2.5">
                  {round.options.map((opt, idx) => {
                    const isTarget = opt.code === round.target.code;
                    const isPicked = opt.code === pickedCode;
                    let cls =
                      "border-white/12 bg-white/6 text-white hover:border-emerald-400/60 hover:bg-white/12";
                    if (status !== "playing") {
                      if (isTarget) {
                        cls =
                          "border-emerald-400 bg-emerald-500/25 text-emerald-100";
                      } else if (isPicked) {
                        cls =
                          "border-rose-400 bg-rose-500/25 text-rose-100 animate-shake";
                      } else {
                        cls = "border-white/8 bg-white/[0.03] text-slate-500";
                      }
                    }

                    return (
                      <button
                        key={opt.code}
                        type="button"
                        disabled={status !== "playing"}
                        onClick={() => submitAnswer(opt.name, opt.code)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition disabled:cursor-default ${cls}`}
                      >
                        <span>{opt.name}</span>
                        <span className="font-mono-num rounded-md border border-white/15 bg-black/25 px-1.5 py-0.5 text-xs text-slate-300">
                          {idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form
                  className="mt-5 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (typedGuess.trim()) {
                      submitAnswer(typedGuess);
                    }
                  }}
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={typedGuess}
                      disabled={status !== "playing"}
                      onChange={(e) => setTypedGuess(e.target.value)}
                      placeholder="e.g. Japan, Brazil, Italy..."
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={status !== "playing" || !typedGuess.trim()}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-emerald-600 px-4 text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>

                  {status === "playing" && suggestions.length > 0 && (
                    <div className="space-y-1 rounded-xl border border-white/10 bg-black/40 p-1.5">
                      {suggestions.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setTypedGuess(c.name);
                            submitAnswer(c.name, c.code);
                          }}
                          className="block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-emerald-500/20 hover:text-white"
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Result + Next Button */}
            {status !== "playing" && (
              <div className="animate-pop-in mt-6 space-y-3 border-t border-white/10 pt-5">
                {status === "correct" ? (
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span>Spot on! That&apos;s {round.target.name}.</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm font-semibold text-rose-300">
                    <XCircle className="h-5 w-5 shrink-0" />
                    <span>
                      Not quite — that silhouette is{" "}
                      <strong className="text-white">{round.target.name}</strong>.
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={nextRound}
                  className="w-full cursor-pointer rounded-2xl bg-gradient-to-r from-emerald-600 to-cyan-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:brightness-110"
                >
                  {sessionMode === "challenge10" &&
                  roundNumber >= CHALLENGE_ROUNDS
                    ? "See Final Score"
                    : "Next Silhouette →"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
