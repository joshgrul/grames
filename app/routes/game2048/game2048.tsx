import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import { ConfettiBurst } from "~/components/ConfettiBurst";
import { GameHeader } from "~/components/GameHeader";
import {
  canMoveBoard,
  cloneBoard,
  createInitialBoard,
  getMaxTile,
  hasWon2048,
  moveBoard,
  spawnTile,
  type Board,
  type Direction,
} from "~/lib/game2048-engine";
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
    "Play Neon 2048 free in your browser with Arrow/WASD and touch-swipe controls, 1-step Undo, Endless mode past 2048, and pitch-scaled Web Audio merge sounds.";
  return buildPageMeta({
    title: "Neon 2048 — Free Sliding Tile Puzzle Game | GRames 2027",
    description,
    path: "/2048",
    keywords:
      "play 2048 online free, 2048 with undo, neon 2048 browser game, endless 2048 puzzle, GRames",
    jsonLd: buildGameJsonLd({
      name: "Neon 2048",
      description,
      path: "/2048",
      genre: "Puzzle / Strategy",
    }),
  });
}

const TILE_STYLES: Record<number, string> = {
  0: "bg-white/[0.04] border-white/[0.06] text-transparent",
  2: "bg-slate-800/90 border-slate-600/50 text-slate-100",
  4: "bg-indigo-900/80 border-indigo-500/40 text-indigo-100",
  8: "bg-violet-700/85 border-violet-400/50 text-white shadow-md shadow-violet-600/30",
  16: "bg-purple-600/90 border-purple-300/60 text-white shadow-md shadow-purple-500/35",
  32: "bg-fuchsia-600/90 border-fuchsia-300/60 text-white shadow-md shadow-fuchsia-500/35",
  64: "bg-rose-600/90 border-rose-300/60 text-white shadow-lg shadow-rose-500/40",
  128: "bg-amber-500/90 border-amber-200/70 text-slate-950 shadow-lg shadow-amber-500/40",
  256: "bg-yellow-400/95 border-yellow-100 text-slate-950 shadow-lg shadow-yellow-400/45",
  512: "bg-emerald-400/95 border-emerald-100 text-slate-950 shadow-lg shadow-emerald-400/50",
  1024: "bg-cyan-400/95 border-cyan-100 text-slate-950 shadow-xl shadow-cyan-400/55",
  2048: "bg-gradient-to-br from-violet-400 via-cyan-300 to-amber-300 border-white text-slate-950 shadow-[0_0_32px_rgba(139,92,246,0.9)]",
};

function getTileClass(val: number): string {
  return (
    TILE_STYLES[val] ??
    "bg-gradient-to-br from-fuchsia-500 to-cyan-400 border-white text-white shadow-[0_0_36px_rgba(236,72,153,0.8)]"
  );
}

const STATIC_STARTER_BOARD: Board = [
  [0, 0, 0, 0],
  [0, 2, 0, 0],
  [0, 0, 2, 0],
  [0, 0, 0, 0],
];

export default function Game2048Route() {
  const [board, setBoard] = useState<Board>(STATIC_STARTER_BOARD);
  const [prevSnapshot, setPrevSnapshot] = useState<{
    board: Board;
    score: number;
  } | null>(null);
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);
  const [keepPlaying, setKeepPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const [bestScore, setBestScore] = useState(0);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setBoard(createInitialBoard());
    setBestScore(loadStats().bests.game2048BestScore);
    return subscribeStats(() =>
      setBestScore(loadStats().bests.game2048BestScore)
    );
  }, []);

  const persistProgress = useCallback((nextScore: number, nextBoard: Board) => {
    const maxTile = getMaxTile(nextBoard);
    recordGamePlay("2048", (stats) => {
      if (nextScore > stats.bests.game2048BestScore) {
        stats.bests.game2048BestScore = nextScore;
      }
      if (maxTile > stats.bests.game2048MaxTile) {
        stats.bests.game2048MaxTile = maxTile;
      }
      if (maxTile >= 512) {
        unlockAchievement(stats, "club_512");
      }
    });
  }, []);

  const performMove = useCallback(
    (direction: Direction) => {
      if (gameOver || (won && !keepPlaying)) return;

      const result = moveBoard(board, direction);
      if (!result.moved) return;

      setPrevSnapshot({ board: cloneBoard(board), score });
      const withSpawn = spawnTile(result.board);
      const nextScore = score + result.scoreGain;

      setBoard(withSpawn);
      setScore(nextScore);

      if (result.mergedValues.length > 0) {
        sound.playMerge(Math.max(...result.mergedValues));
      } else {
        sound.playClick();
      }

      const maxTile = getMaxTile(withSpawn);
      if (maxTile >= 512) {
        persistProgress(nextScore, withSpawn);
      }

      if (!won && hasWon2048(withSpawn)) {
        setWon(true);
        sound.playWin();
        persistProgress(nextScore, withSpawn);
        return;
      }

      if (!canMoveBoard(withSpawn)) {
        setGameOver(true);
        sound.playError();
        persistProgress(nextScore, withSpawn);
      }
    },
    [board, gameOver, keepPlaying, persistProgress, score, won]
  );

  const handleUndo = () => {
    if (!prevSnapshot) return;
    sound.playClick();
    setBoard(prevSnapshot.board);
    setScore(prevSnapshot.score);
    setGameOver(false);
    setPrevSnapshot(null);
  };

  const resetGame = () => {
    sound.playClick();
    setBoard(createInitialBoard());
    setPrevSnapshot(null);
    setScore(0);
    setWon(false);
    setKeepPlaying(false);
    setGameOver(false);
  };

  // Keyboard controls
  useEffect(() => {
    const keyMap: Record<string, Direction> = {
      ArrowUp: "up",
      w: "up",
      W: "up",
      ArrowDown: "down",
      s: "down",
      S: "down",
      ArrowLeft: "left",
      a: "left",
      A: "left",
      ArrowRight: "right",
      d: "right",
      D: "right",
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const dir = keyMap[e.key];
      if (!dir) return;
      e.preventDefault();
      performMove(dir);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [performMove]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 28) return;

    if (absX > absY) {
      performMove(dx > 0 ? "right" : "left");
    } else {
      performMove(dy > 0 ? "down" : "up");
    }
    touchStartRef.current = null;
  };

  const displayedBest = Math.max(bestScore, score);

  return (
    <div className="space-y-6 pb-8">
      <ConfettiBurst active={won && !keepPlaying} />

      <GameHeader
        emoji="💎"
        title="Neon 2048"
        subtitle="Slide, merge matching powers of two, and reach the 2048 tile (or push into Endless mode)."
        badge="New 2027"
        bestLabel={
          displayedBest > 0 ? `Best: ${displayedBest.toLocaleString()}` : null
        }
        controlsHint="Arrow Keys / WASD / Swipe"
      />

      <div className="mx-auto max-w-md space-y-4">
        {/* HUD */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2.5">
            <div className="glass-panel rounded-2xl px-4 py-2.5">
              <div className="text-[10px] font-semibold text-slate-400 uppercase">
                Score
              </div>
              <div className="font-mono-num text-xl font-bold text-white">
                {score.toLocaleString()}
              </div>
            </div>
            <div className="glass-panel rounded-2xl px-4 py-2.5">
              <div className="text-[10px] font-semibold text-slate-400 uppercase">
                Best
              </div>
              <div className="font-mono-num text-xl font-bold text-amber-300">
                {displayedBest.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prevSnapshot}
              onClick={handleUndo}
              title="Undo last move"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={resetGame}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-violet-400/40 hover:bg-white/12"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New
            </button>
          </div>
        </div>

        {/* 4x4 Neon Grid */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="glass-panel relative touch-none rounded-3xl p-3.5 sm:p-4"
        >
          <div className="grid aspect-square grid-cols-4 gap-2.5 sm:gap-3">
            {board.flatMap((row, r) =>
              row.map((val, c) => (
                <div
                  key={`${r}-${c}`}
                  className={`font-display flex items-center justify-center rounded-2xl border font-bold transition-all duration-150 select-none ${
                    val >= 1024
                      ? "text-xl sm:text-2xl"
                      : val >= 128
                        ? "text-2xl sm:text-3xl"
                        : "text-3xl sm:text-4xl"
                  } ${getTileClass(val)}`}
                >
                  {val > 0 ? val : ""}
                </div>
              ))
            )}
          </div>

          {/* Win Overlay */}
          {won && !keepPlaying && (
            <div className="animate-pop-in absolute inset-0 flex flex-col items-center justify-center rounded-3xl bg-[#070711]/85 p-6 text-center backdrop-blur-sm">
              <div className="text-5xl">💎</div>
              <h2 className="font-display mt-2 text-3xl font-bold text-white">
                You Hit 2048!
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Score: <strong className="font-mono-num">{score.toLocaleString()}</strong>
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setKeepPlaying(true);
                  }}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110"
                >
                  Keep Playing (Endless)
                </button>
                <button
                  type="button"
                  onClick={resetGame}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15"
                >
                  New Game
                </button>
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameOver && (
            <div className="animate-pop-in absolute inset-0 flex flex-col items-center justify-center rounded-3xl bg-[#070711]/85 p-6 text-center backdrop-blur-sm">
              <div className="text-4xl">🕹️</div>
              <h2 className="font-display mt-2 text-3xl font-bold text-white">
                No Moves Left
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Final Score:{" "}
                <strong className="font-mono-num text-white">
                  {score.toLocaleString()}
                </strong>{" "}
                • Max Tile:{" "}
                <strong className="font-mono-num text-violet-300">
                  {getMaxTile(board)}
                </strong>
              </p>
              <button
                type="button"
                onClick={resetGame}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
              >
                <RotateCcw className="h-4 w-4" />
                Try Again
              </button>
            </div>
          )}
        </div>

        {/* Mobile D-Pad fallback for easy one-handed play */}
        <div className="grid grid-cols-3 gap-2 pt-1 sm:hidden">
          <div />
          <button
            type="button"
            onClick={() => performMove("up")}
            className="rounded-xl border border-white/12 bg-white/8 py-3 text-sm font-bold text-white active:bg-violet-600"
          >
            ↑
          </button>
          <div />
          <button
            type="button"
            onClick={() => performMove("left")}
            className="rounded-xl border border-white/12 bg-white/8 py-3 text-sm font-bold text-white active:bg-violet-600"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => performMove("down")}
            className="rounded-xl border border-white/12 bg-white/8 py-3 text-sm font-bold text-white active:bg-violet-600"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => performMove("right")}
            className="rounded-xl border border-white/12 bg-white/8 py-3 text-sm font-bold text-white active:bg-violet-600"
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
