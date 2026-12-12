export type Board = number[][];
export type Direction = "up" | "down" | "left" | "right";

export interface MoveResult {
  board: Board;
  scoreGain: number;
  moved: boolean;
  mergedValues: number[];
}

export function createEmptyBoard(size = 4): Board {
  return Array.from({ length: size }, () => Array<number>(size).fill(0));
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function getEmptyCells(board: Board): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      if (board[r][c] === 0) cells.push([r, c]);
    }
  }
  return cells;
}

export function spawnTile(board: Board, rng = Math.random): Board {
  const empty = getEmptyCells(board);
  if (empty.length === 0) return cloneBoard(board);
  const next = cloneBoard(board);
  const [r, c] = empty[Math.floor(rng() * empty.length)];
  next[r][c] = rng() < 0.9 ? 2 : 4;
  return next;
}

export function createInitialBoard(rng = Math.random): Board {
  return spawnTile(spawnTile(createEmptyBoard(4), rng), rng);
}

function slideLineLeft(line: readonly number[]): {
  line: number[];
  scoreGain: number;
  mergedValues: number[];
} {
  const nonZero = line.filter((v) => v !== 0);
  const merged: number[] = [];
  const mergedValues: number[] = [];
  let scoreGain = 0;

  let i = 0;
  while (i < nonZero.length) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      mergedValues.push(val);
      scoreGain += val;
      i += 2;
    } else {
      merged.push(nonZero[i]);
      i += 1;
    }
  }

  while (merged.length < line.length) {
    merged.push(0);
  }

  return { line: merged, scoreGain, mergedValues };
}

function rotateClockwise(board: Board): Board {
  const n = board.length;
  const result = createEmptyBoard(n);
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      result[c][n - 1 - r] = board[r][c];
    }
  }
  return result;
}

function rotateTimes(board: Board, times: number): Board {
  let current = cloneBoard(board);
  for (let i = 0; i < ((times % 4) + 4) % 4; i += 1) {
    current = rotateClockwise(current);
  }
  return current;
}

export function moveBoard(board: Board, direction: Direction): MoveResult {
  // Normalize direction so we always slide left, then rotate back
  const rotationsToLeft: Record<Direction, number> = {
    left: 0,
    down: 1,
    right: 2,
    up: 3,
  };

  const preRot = rotationsToLeft[direction];
  const oriented = rotateTimes(board, preRot);

  let scoreGain = 0;
  const mergedValues: number[] = [];
  const slid: Board = oriented.map((row) => {
    const res = slideLineLeft(row);
    scoreGain += res.scoreGain;
    mergedValues.push(...res.mergedValues);
    return res.line;
  });

  const finalBoard = rotateTimes(slid, (4 - preRot) % 4);
  let moved = false;
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      if (board[r][c] !== finalBoard[r][c]) {
        moved = true;
        break;
      }
    }
    if (moved) break;
  }

  return {
    board: finalBoard,
    scoreGain,
    moved,
    mergedValues,
  };
}

export function getMaxTile(board: Board): number {
  let max = 0;
  for (const row of board) {
    for (const val of row) {
      if (val > max) max = val;
    }
  }
  return max;
}

export function hasWon2048(board: Board): boolean {
  return getMaxTile(board) >= 2048;
}

export function canMoveBoard(board: Board): boolean {
  const n = board.length;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const val = board[r][c];
      if (val === 0) return true;
      if (r + 1 < n && board[r + 1][c] === val) return true;
      if (c + 1 < n && board[r][c + 1] === val) return true;
    }
  }
  return false;
}
