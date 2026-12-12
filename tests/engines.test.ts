import { describe, expect, it } from "vitest";
import { COUNTRY_SILHOUETTES } from "~/data/countries";
import { FLAGS } from "~/data/flags";
import { GAMES } from "~/data/games";
import { MEMORY_THEMES } from "~/data/memory-themes";
import { createFlagDeck, createFlagRound, getFlagsByRegion } from "~/lib/flag-engine";
import {
  canMoveBoard,
  createEmptyBoard,
  createInitialBoard,
  getMaxTile,
  hasWon2048,
  moveBoard,
} from "~/lib/game2048-engine";
import {
  calculateStarRating,
  createMemoryDeck,
  getDifficultyMeta,
} from "~/lib/memory-engine";
import {
  createDefaultPlayers,
  generateTurnOrder,
  pickRandomWinner,
} from "~/lib/picker-engine";
import {
  evaluateSimonInput,
  getExpectedSequence,
  getPlaybackStepMs,
  nextSequenceStep,
} from "~/lib/simon-engine";

describe("Memory Flip engine", () => {
  it("generates exact matching pairs with unique IDs", () => {
    const deck = createMemoryDeck(MEMORY_THEMES[0].symbols, 8);
    expect(deck).toHaveLength(16);

    const idSet = new Set(deck.map((c) => c.id));
    expect(idSet.size).toBe(16);

    const counts = new Map<string, number>();
    for (const card of deck) {
      counts.set(card.symbol, (counts.get(card.symbol) ?? 0) + 1);
      expect(card.isFlipped).toBe(false);
      expect(card.isMatched).toBe(false);
    }
    expect(counts.size).toBe(8);
    for (const count of counts.values()) {
      expect(count).toBe(2);
    }
  });

  it("maps every difficulty level including Expert accurately", () => {
    expect(getDifficultyMeta(3).label).toBe("Easy");
    expect(getDifficultyMeta(5).label).toBe("Normal");
    expect(getDifficultyMeta(8).label).toBe("Hard");
    expect(getDifficultyMeta(12).label).toBe("Expert");
  });

  it("awards 1-3 stars based on move efficiency", () => {
    expect(calculateStarRating(8, 10)).toBe(3);
    expect(calculateStarRating(8, 16)).toBe(2);
    expect(calculateStarRating(8, 25)).toBe(1);
  });
});

describe("Flag Blitz engine", () => {
  it("always produces 4 unique options containing the target flag", () => {
    for (let i = 0; i < 40; i += 1) {
      const round = createFlagRound(FLAGS);
      expect(round.options).toHaveLength(4);
      const codes = new Set(round.options.map((o) => o.code));
      expect(codes.size).toBe(4);
      expect(codes.has(round.target.code)).toBe(true);
    }
  });

  it("filters regions cleanly and creates non-repeating speedrun decks", () => {
    const europe = getFlagsByRegion("Europe");
    expect(europe.length).toBeGreaterThanOrEqual(20);
    expect(europe.every((f) => f.region === "Europe")).toBe(true);

    const deck = createFlagDeck(FLAGS, 15);
    expect(deck).toHaveLength(15);
    const targetCodes = new Set(deck.map((r) => r.target.code));
    expect(targetCodes.size).toBe(15);
  });
});

describe("Simon Pulse engine", () => {
  it("evaluates classic and mirror (reversed) sequences accurately", () => {
    const seq = [0, 2, 1, 3];
    expect(getExpectedSequence(seq, "classic")).toEqual([0, 2, 1, 3]);
    expect(getExpectedSequence(seq, "mirror")).toEqual([3, 1, 2, 0]);

    expect(evaluateSimonInput(seq, 0, 0, "classic")).toBe("correct-step");
    expect(evaluateSimonInput(seq, 3, 3, "classic")).toBe("round-complete");
    expect(evaluateSimonInput(seq, 1, 0, "classic")).toBe("wrong");

    expect(evaluateSimonInput(seq, 0, 3, "mirror")).toBe("correct-step");
    expect(evaluateSimonInput(seq, 3, 0, "mirror")).toBe("round-complete");
  });

  it("accelerates playback faster in turbo mode than classic mode", () => {
    expect(getPlaybackStepMs(5, "turbo")).toBeLessThan(
      getPlaybackStepMs(5, "classic")
    );
    const next = nextSequenceStep([1, 2], () => 0.75);
    expect(next).toEqual([1, 2, 3]);
  });
});

describe("Neon 2048 engine", () => {
  it("spawns two tiles on initialization", () => {
    const board = createInitialBoard();
    const nonZero = board.flat().filter((v) => v > 0);
    expect(nonZero).toHaveLength(2);
  });

  it("merges tiles once per pair and computes score gain", () => {
    const board = [
      [2, 2, 2, 2],
      [4, 0, 4, 0],
      [0, 0, 0, 0],
      [2, 4, 8, 16],
    ];
    const res = moveBoard(board, "left");
    expect(res.moved).toBe(true);
    expect(res.board[0]).toEqual([4, 4, 0, 0]);
    expect(res.board[1]).toEqual([8, 0, 0, 0]);
    expect(res.scoreGain).toBe(16);
    expect(res.mergedValues).toEqual([4, 4, 8]);
  });

  it("detects win state and deadlocked game-over boards", () => {
    const winBoard = createEmptyBoard();
    winBoard[0][0] = 2048;
    expect(hasWon2048(winBoard)).toBe(true);
    expect(getMaxTile(winBoard)).toBe(2048);

    const locked = [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ];
    expect(canMoveBoard(locked)).toBe(false);
    expect(moveBoard(locked, "up").moved).toBe(false);
  });
});

describe("Who Goes First picker engine", () => {
  it("clamps player counts and generates complete fair turn orders", () => {
    expect(createDefaultPlayers(1)).toHaveLength(2);
    expect(createDefaultPlayers(20)).toHaveLength(8);

    const players = createDefaultPlayers(5);
    const winner = pickRandomWinner(players, () => 0.4);
    expect(winner.id).toBe("player-3");

    const order = generateTurnOrder(players);
    expect(order).toHaveLength(5);
    expect(new Set(order.map((p) => p.id)).size).toBe(5);
  });
});

describe("Dataset integrity", () => {
  it("has valid unique entries across games, flags, and country silhouettes", () => {
    expect(GAMES).toHaveLength(7);
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(7);

    expect(FLAGS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(FLAGS.map((f) => f.code)).size).toBe(FLAGS.length);

    expect(COUNTRY_SILHOUETTES.length).toBeGreaterThanOrEqual(50);
    for (const c of COUNTRY_SILHOUETTES) {
      expect(c.path.length).toBeGreaterThan(10);
      expect(c.capital.length).toBeGreaterThan(1);
    }
  });
});
