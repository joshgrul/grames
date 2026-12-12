import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flame, RotateCcw, SlidersHorizontal, Star, Timer } from "lucide-react";
import { ConfettiBurst } from "~/components/ConfettiBurst";
import type { MemoryTheme } from "~/data/memory-themes";
import {
  calculateStarRating,
  createMemoryDeck,
  getDifficultyMeta,
  type MemoryCard,
} from "~/lib/memory-engine";
import { sound } from "~/lib/sound";
import { recordGamePlay, unlockAchievement } from "~/lib/storage";

interface MemoryGameProps {
  difficulty: number;
  theme: MemoryTheme;
  onChangeDifficulty: () => void;
}

export default function MemoryGame({
  difficulty,
  theme,
  onChangeDifficulty,
}: MemoryGameProps) {
  const [cards, setCards] = useState<MemoryCard[]>(() =>
    createMemoryDeck(theme.symbols, difficulty)
  );
  const [firstIndex, setFirstIndex] = useState<number | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [started, setStarted] = useState(false);
  const [recordedWin, setRecordedWin] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const meta = getDifficultyMeta(difficulty);
  const matchedPairs = useMemo(
    () => cards.filter((c) => c.isMatched).length / 2,
    [cards]
  );
  const isGameWon = cards.length > 0 && cards.every((c) => c.isMatched);

  const resetBoard = useCallback(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    sound.playClick();
    setCards(createMemoryDeck(theme.symbols, difficulty));
    setFirstIndex(null);
    setIsChecking(false);
    setMoves(0);
    setStreak(0);
    setBestStreak(0);
    setElapsedSec(0);
    setStarted(false);
    setRecordedWin(false);
  }, [difficulty, theme.symbols]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!started || isGameWon) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, isGameWon]);

  useEffect(() => {
    if (!isGameWon || recordedWin) return;
    setRecordedWin(true);
    sound.playWin();
    recordGamePlay("memory", (stats) => {
      const prevMoves = stats.bests.memoryBestMoves[difficulty];
      if (prevMoves === undefined || moves < prevMoves) {
        stats.bests.memoryBestMoves[difficulty] = moves;
      }
      const prevTime = stats.bests.memoryBestTimeSec[difficulty];
      if (prevTime === undefined || elapsedSec < prevTime) {
        stats.bests.memoryBestTimeSec[difficulty] = elapsedSec;
      }
      if (difficulty >= 8) {
        unlockAchievement(stats, "memory_master");
      }
    });
  }, [difficulty, elapsedSec, isGameWon, moves, recordedWin]);

  const handleFlip = (index: number) => {
    if (isChecking || isGameWon) return;
    const target = cards[index];
    if (!target || target.isFlipped || target.isMatched) return;
    if (firstIndex === index) return;

    if (!started) setStarted(true);
    sound.playFlip();

    const revealed = cards.map((card, i) =>
      i === index ? { ...card, isFlipped: true } : card
    );
    setCards(revealed);

    if (firstIndex === null) {
      setFirstIndex(index);
      return;
    }

    const firstCard = revealed[firstIndex];
    const secondCard = revealed[index];
    setMoves((m) => m + 1);
    setIsChecking(true);

    if (firstCard.symbol === secondCard.symbol) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      sound.playSuccess();

      timeoutRef.current = window.setTimeout(() => {
        setCards((prev) =>
          prev.map((card, i) =>
            i === firstIndex || i === index
              ? { ...card, isMatched: true, isFlipped: true }
              : card
          )
        );
        setFirstIndex(null);
        setIsChecking(false);
      }, 240);
    } else {
      setStreak(0);
      sound.playError();
      const prevIndex = firstIndex;

      timeoutRef.current = window.setTimeout(() => {
        setCards((prev) =>
          prev.map((card, i) =>
            i === prevIndex || i === index
              ? { ...card, isFlipped: false }
              : card
          )
        );
        setFirstIndex(null);
        setIsChecking(false);
      }, 720);
    }
  };

  const stars = calculateStarRating(difficulty, Math.max(1, moves));

  return (
    <div className="space-y-6">
      <ConfettiBurst active={isGameWon} />

      {/* Live HUD */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Difficulty
            </div>
            <div className="font-display text-sm font-bold text-white">
              {meta.label} ({meta.gridLabel})
            </div>
          </div>
          <div className="h-7 w-px bg-white/10" />
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Moves
            </div>
            <div className="font-mono-num text-sm font-bold text-white">
              {moves}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Pairs
            </div>
            <div className="font-mono-num text-sm font-bold text-violet-300">
              {matchedPairs}/{difficulty}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <Timer className="h-3 w-3" />
              Time
            </div>
            <div className="font-mono-num text-sm font-bold text-sky-300">
              {elapsedSec}s
            </div>
          </div>
          {streak > 1 && (
            <div className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-200">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              {streak}x Combo
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetBoard}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-violet-400/40 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          <button
            type="button"
            onClick={onChangeDifficulty}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-violet-400/40 hover:bg-white/10"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Setup
          </button>
        </div>
      </div>

      {/* Win Banner */}
      {isGameWon && (
        <div className="glass-panel animate-pop-in flex flex-col items-center justify-between gap-4 rounded-3xl border-emerald-400/40 bg-emerald-500/10 p-6 text-center sm:flex-row sm:text-left">
          <div>
            <div className="flex items-center justify-center gap-1 sm:justify-start">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`h-5 w-5 ${
                    n <= stars
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-600"
                  }`}
                />
              ))}
            </div>
            <h2 className="font-display mt-2 text-2xl font-bold text-white">
              Board Cleared!
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Finished {meta.label} in{" "}
              <span className="font-mono-num font-bold text-white">
                {moves} moves
              </span>{" "}
              ({elapsedSec}s) with a best combo of{" "}
              <span className="font-mono-num font-bold text-amber-300">
                {bestStreak}x
              </span>
              .
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={resetBoard}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={onChangeDifficulty}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Change Difficulty
            </button>
          </div>
        </div>
      )}

      {/* Card Grid */}
      <div className={`mx-auto grid w-full gap-3 sm:gap-4 ${meta.colsClass}`}>
        {cards.map((card, index) => {
          const revealed = card.isFlipped || card.isMatched;
          return (
            <button
              key={card.id}
              type="button"
              disabled={revealed || isChecking}
              onClick={() => handleFlip(index)}
              aria-label={
                revealed ? `Card showing ${card.symbol}` : "Face-down memory card"
              }
              className="perspective-1000 aspect-square w-full cursor-pointer disabled:cursor-default"
            >
              <div
                className={`card-3d relative h-full w-full ${
                  revealed ? "is-flipped" : ""
                }`}
              >
                {/* Card Back (Unflipped) */}
                <div className="card-face absolute inset-0 flex items-center justify-center rounded-2xl border border-violet-400/25 bg-gradient-to-br from-[#1b1e3d] to-[#101228] shadow-lg transition hover:border-violet-400/60">
                  <span className="font-display text-2xl font-bold text-violet-300/70 select-none">
                    ?
                  </span>
                </div>

                {/* Card Front (Revealed) */}
                <div
                  className={`card-face card-face-back absolute inset-0 flex items-center justify-center rounded-2xl border text-4xl shadow-xl sm:text-5xl ${
                    card.isMatched
                      ? "border-emerald-400/60 bg-emerald-500/20 shadow-emerald-500/20"
                      : "border-violet-300/50 bg-[#232752]"
                  }`}
                >
                  <span className="select-none">{card.symbol}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
