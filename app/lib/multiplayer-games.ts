export type MultiplayerGame = "beacon-lines" | "circuit-chase";
export type PlayerSeat = 0 | 1;

type Cell = PlayerSeat | "start" | null;

interface MultiplayerBoard {
  cells: Cell[];
  legalMoves: number[];
  nextPlayer: PlayerSeat;
  scores: [number, number];
  outcome: PlayerSeat | "draw" | null;
  lastMove: number | null;
}

export const multiplayerGames: {
  id: MultiplayerGame;
  title: string;
  description: string;
  rules: string;
}[] = [
  {
    id: "beacon-lines",
    title: "Beacon Lines",
    description: "Claim tiles and build more three-tile lines than your friend.",
    rules: "Take turns claiming any empty tile. Every line of three of your tiles earns a point, including diagonals and overlapping lines. The higher score wins when the board fills.",
  },
  {
    id: "circuit-chase",
    title: "Circuit Chase",
    description: "Keep a shared trail moving and leave your friend trapped.",
    rules: "Start in the center. Add one tile beside the end of the trail, moving up, down, left, or right to an unvisited tile. The last player able to move wins.",
  },
];

const boardSize = 5;
const cellCount = boardSize * boardSize;
const centerCell = Math.floor(cellCount / 2);
const lineDirections = [[0, 1], [1, 0], [1, 1], [1, -1]] as const;

export function isMultiplayerGame(value: unknown): value is MultiplayerGame {
  return multiplayerGames.some((game) => game.id === value);
}

function areNeighbors(from: number, to: number): boolean {
  const rowDistance = Math.abs(Math.floor(from / boardSize) - Math.floor(to / boardSize));
  const columnDistance = Math.abs(from % boardSize - to % boardSize);
  return rowDistance + columnDistance === 1;
}

function scoreLines(cells: Cell[]): [number, number] {
  const scores: [number, number] = [0, 0];
  cells.forEach((seat, index) => {
    if (seat !== 0 && seat !== 1) return;

    const row = Math.floor(index / boardSize);
    const column = index % boardSize;
    for (const [rowStep, columnStep] of lineDirections) {
      const endRow = row + 2 * rowStep;
      const endColumn = column + 2 * columnStep;
      if (endRow >= boardSize || endColumn < 0 || endColumn >= boardSize) continue;

      const step = rowStep * boardSize + columnStep;
      if (cells[index + step] === seat && cells[index + 2 * step] === seat) {
        scores[seat] += 1;
      }
    }
  });
  return scores;
}

export function getMultiplayerBoard(
  game: MultiplayerGame,
  moves: readonly number[],
): MultiplayerBoard {
  const circuit = game === "circuit-chase";
  const cells = Array<Cell>(cellCount).fill(null);
  const claimed: [number, number] = [0, 0];
  if (circuit) cells[centerCell] = "start";

  let nextPlayer: PlayerSeat = 0;
  let lastMove: number | null = null;
  for (const move of moves) {
    if (!Number.isInteger(move) || cells[move] !== null) {
      throw new Error("Invalid multiplayer move");
    }
    if (circuit && !areNeighbors(lastMove ?? centerCell, move)) {
      throw new Error("Circuit moves must extend the trail");
    }
    cells[move] = nextPlayer;
    claimed[nextPlayer] += 1;
    nextPlayer = nextPlayer === 0 ? 1 : 0;
    lastMove = move;
  }

  const legalMoves: number[] = [];
  cells.forEach((seat, index) => {
    if (seat === null && (!circuit || areNeighbors(lastMove ?? centerCell, index))) {
      legalMoves.push(index);
    }
  });

  const scores = circuit ? claimed : scoreLines(cells);
  let outcome: MultiplayerBoard["outcome"] = null;
  if (legalMoves.length === 0) {
    if (circuit) outcome = nextPlayer === 0 ? 1 : 0;
    else if (scores[0] === scores[1]) outcome = "draw";
    else outcome = scores[0] > scores[1] ? 0 : 1;
  }

  return { cells, legalMoves, nextPlayer, scores, outcome, lastMove };
}
