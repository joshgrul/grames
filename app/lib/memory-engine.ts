export interface MemoryCard {
  id: string;
  symbol: string;
  isFlipped: boolean;
  isMatched: boolean;
}

export interface MemoryDifficulty {
  pairs: number;
  label: string;
  gridLabel: string;
  colsClass: string;
  accent: string;
}

export const MEMORY_DIFFICULTIES: MemoryDifficulty[] = [
  {
    pairs: 3,
    label: "Easy",
    gridLabel: "3 × 2",
    colsClass: "grid-cols-3 max-w-md",
    accent: "from-emerald-500 to-green-600",
  },
  {
    pairs: 5,
    label: "Normal",
    gridLabel: "5 × 2",
    colsClass: "grid-cols-2 sm:grid-cols-5 max-w-2xl",
    accent: "from-sky-500 to-blue-600",
  },
  {
    pairs: 8,
    label: "Hard",
    gridLabel: "4 × 4",
    colsClass: "grid-cols-4 max-w-xl",
    accent: "from-amber-500 to-orange-600",
  },
  {
    pairs: 12,
    label: "Expert",
    gridLabel: "6 × 4",
    colsClass: "grid-cols-4 sm:grid-cols-6 max-w-3xl",
    accent: "from-rose-500 to-red-600",
  },
];

export function shuffle<T>(items: readonly T[], rng = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createMemoryDeck(
  symbols: readonly string[],
  numPairs: number,
  rng = Math.random
): MemoryCard[] {
  const chosen = shuffle(symbols, rng).slice(0, numPairs);
  const deck: MemoryCard[] = [];
  chosen.forEach((symbol, index) => {
    deck.push({
      id: `${index}-a`,
      symbol,
      isFlipped: false,
      isMatched: false,
    });
    deck.push({
      id: `${index}-b`,
      symbol,
      isFlipped: false,
      isMatched: false,
    });
  });
  return shuffle(deck, rng);
}

export function getDifficultyMeta(pairs: number): MemoryDifficulty {
  return (
    MEMORY_DIFFICULTIES.find((d) => d.pairs === pairs) ?? MEMORY_DIFFICULTIES[0]
  );
}

export function calculateStarRating(pairs: number, moves: number): 1 | 2 | 3 {
  if (moves <= Math.ceil(pairs * 1.45)) return 3;
  if (moves <= Math.ceil(pairs * 2.15)) return 2;
  return 1;
}
