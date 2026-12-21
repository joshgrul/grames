import { describe, expect, it } from "vitest";
import { getMultiplayerBoard, isMultiplayerGame } from "~/lib/multiplayer-games";

describe("Multiplayer games", () => {
  it("recognizes the supported game IDs", () => {
    expect(isMultiplayerGame("beacon-lines")).toBe(true);
    expect(isMultiplayerGame("circuit-chase")).toBe(true);
    expect(isMultiplayerGame("other-game")).toBe(false);
    expect(isMultiplayerGame(null)).toBe(false);
  });

  it.each([NaN, Infinity, 1.5, -1, 25])("rejects malformed move %s", (move) => {
    expect(() => getMultiplayerBoard("beacon-lines", [move])).toThrow();
  });
});

describe("Beacon Lines", () => {
  it("alternates seats and counts overlapping lines without wrapping across rows", () => {
    const board = getMultiplayerBoard("beacon-lines", [0, 3, 1, 4, 2, 5, 6, 10, 12]);
    expect(board.cells.slice(0, 7)).toEqual([0, 0, 0, 1, 1, 1, 0]);
    expect(board.scores).toEqual([2, 0]);
    expect(board.nextPlayer).toBe(1);
    expect(board.lastMove).toBe(12);
    expect(board.outcome).toBeNull();
    expect(board.legalMoves).toHaveLength(16);

    expect(getMultiplayerBoard("beacon-lines", [0, 5, 1, 6, 2, 7, 3]).scores).toEqual([2, 1]);
    expect(getMultiplayerBoard("beacon-lines", [0, 1, 5, 2, 10]).scores).toEqual([1, 0]);
    expect(getMultiplayerBoard("beacon-lines", [4, 1, 8, 2, 12]).scores).toEqual([1, 0]);
  });

  it("settles a full board by score and rejects another move", () => {
    const moves = [20, 11, 9, 14, 8, 13, 3, 22, 12, 19, 17, 2, 5, 24, 23, 4, 1, 10, 6, 16, 15, 7, 21, 0, 18];
    const board = getMultiplayerBoard("beacon-lines", moves);
    expect(board.scores).toEqual([1, 3]);
    expect(board.outcome).toBe(1);
    expect(board.legalMoves).toEqual([]);
    expect(() => getMultiplayerBoard("beacon-lines", [...moves, 2])).toThrow();
  });

  it("declares a draw when final scores match", () => {
    const moves = [2, 9, 20, 5, 24, 7, 21, 17, 14, 16, 6, 4, 18, 12, 15, 0, 23, 13, 8, 22, 1, 19, 11, 3, 10];
    expect(getMultiplayerBoard("beacon-lines", moves)).toMatchObject({
      scores: [4, 4],
      outcome: "draw",
    });
  });
});

describe("Circuit Chase", () => {
  it("starts in the center and rejects diagonals, revisits, and row wrapping", () => {
    const start = getMultiplayerBoard("circuit-chase", []);
    expect(start.cells[12]).toBe("start");
    expect(start.legalMoves).toEqual([7, 11, 13, 17]);
    expect(start.lastMove).toBeNull();

    const board = getMultiplayerBoard("circuit-chase", [7, 6]);
    expect(board.legalMoves).toEqual([1, 5, 11]);
    expect(board.scores).toEqual([1, 1]);
    expect(() => getMultiplayerBoard("circuit-chase", [6])).toThrow();
    expect(() => getMultiplayerBoard("circuit-chase", [7, 12])).toThrow();
    expect(() => getMultiplayerBoard("circuit-chase", [7, 6, 7])).toThrow();
    expect(() => getMultiplayerBoard("circuit-chase", [7, 6, 5, 4])).toThrow();
  });

  it("awards a trap to the last player even when other tiles remain empty", () => {
    const moves = [7, 2, 1, 0, 5, 10, 11, 6];
    const board = getMultiplayerBoard("circuit-chase", moves);
    expect(board.outcome).toBe(1);
    expect(board.legalMoves).toEqual([]);
    expect(board.cells[4]).toBeNull();
    expect(() => getMultiplayerBoard("circuit-chase", [...moves, 4])).toThrow();
  });
});
