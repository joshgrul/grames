import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COUNTRY_SILHOUETTES } from "~/data/countries";
import { FLAGS } from "~/data/flags";
import { GAMES } from "~/data/games";
import { MEMORY_THEMES } from "~/data/memory-themes";
import {
  FIRERED_V1_0_CRC32,
  FRLG_PLUS_151_CRC32,
  applyBpsPatch,
  crc32,
  formatCrc32,
  inspectBpsPatch,
} from "~/lib/bps-patcher";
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
  SITE_URL,
  buildGameJsonLd,
  buildHomeJsonLd,
  buildPageMeta,
  canonicalUrlFor,
} from "~/lib/seo";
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
    expect(GAMES).toHaveLength(8);
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(8);

    expect(FLAGS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(FLAGS.map((f) => f.code)).size).toBe(FLAGS.length);

    expect(COUNTRY_SILHOUETTES.length).toBeGreaterThanOrEqual(50);
    for (const c of COUNTRY_SILHOUETTES) {
      expect(c.path.length).toBeGreaterThan(10);
      expect(c.capital.length).toBeGreaterThan(1);
    }
  });
});

function encodeVarInt(value: number): number[] {
  const out: number[] = [];
  let v = value;
  while (true) {
    const x = v & 0x7f;
    v = Math.floor(v / 128);
    if (v === 0) {
      out.push(0x80 | x);
      break;
    }
    out.push(x);
    v -= 1;
  }
  return out;
}

function uint32LE(val: number): number[] {
  return [val & 0xff, (val >>> 8) & 0xff, (val >>> 16) & 0xff, (val >>> 24) & 0xff];
}

describe("Beat BPS1 patcher & FRLG+ 1.5.1 patch", () => {
  it("verifies bundled public/patches/frlgPlus.bps header and checksums", () => {
    const patchBuf = fs.readFileSync(
      path.resolve("public/patches/frlgPlus.bps")
    );
    const info = inspectBpsPatch(new Uint8Array(patchBuf));
    expect(info.sourceSize).toBe(16 * 1024 * 1024);
    expect(info.targetSize).toBe(16 * 1024 * 1024);
    expect(info.sourceCrc32).toBe(FIRERED_V1_0_CRC32);
    expect(info.targetCrc32).toBe(FRLG_PLUS_151_CRC32);
    expect(formatCrc32(info.sourceCrc32)).toBe("DD88761C");
  });

  it("applies BPS1 SourceRead, TargetRead, SourceCopy, and TargetCopy accurately", () => {
    const source = new Uint8Array([10, 20, 30, 40, 50, 60]);
    // Target: [10, 20, 99, 50, 99, 50]
    // 0: SourceRead len 2 -> [10, 20]
    // 1: TargetRead len 1 -> [99]
    // 2: SourceCopy len 1, delta +4 (0 -> 4 => 50)
    // 3: TargetCopy len 2, delta +2 (0 -> 2 => 99, 50)
    const body: number[] = [
      0x42, 0x50, 0x53, 0x31, // BPS1
      ...encodeVarInt(source.length),
      ...encodeVarInt(6),
      ...encodeVarInt(0), // metadata len
      ...encodeVarInt(((2 - 1) << 2) | 0), // SourceRead 2
      ...encodeVarInt(((1 - 1) << 2) | 1), // TargetRead 1
      99,
      ...encodeVarInt(((1 - 1) << 2) | 2), // SourceCopy 1
      ...encodeVarInt(4 << 1), // +4
      ...encodeVarInt(((2 - 1) << 2) | 3), // TargetCopy 2
      ...encodeVarInt(2 << 1), // +2
    ];
    const expectedTarget = new Uint8Array([10, 20, 99, 50, 99, 50]);
    const withCrcs = [
      ...body,
      ...uint32LE(crc32(source)),
      ...uint32LE(crc32(expectedTarget)),
    ];
    const patchCrc = crc32(new Uint8Array(withCrcs));
    const fullPatch = new Uint8Array([...withCrcs, ...uint32LE(patchCrc)]);

    const result = applyBpsPatch(source, fullPatch);
    expect(Array.from(result)).toEqual(Array.from(expectedTarget));
  });
});

describe("SEO metadata and crawl assets", () => {
  it("builds canonical URLs, Open Graph, Twitter cards, and JSON-LD", () => {
    expect(canonicalUrlFor("/")).toBe(`${SITE_URL}/`);
    expect(canonicalUrlFor("/frlg")).toBe(`${SITE_URL}/frlg`);

    const meta = buildPageMeta({
      title: "Neon 2048",
      description: "Sliding tile puzzle",
      path: "/2048",
      jsonLd: buildGameJsonLd({
        name: "Neon 2048",
        description: "Sliding tile puzzle",
        path: "/2048",
        genre: "Puzzle",
      }),
    });

    expect(meta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: `${SITE_URL}/2048`,
    });
    expect(meta).toContainEqual({
      property: "og:image",
      content: `${SITE_URL}/og-card.png`,
    });
    expect(meta).toContainEqual({
      name: "twitter:card",
      content: "summary_large_image",
    });

    const homeGraph = buildHomeJsonLd()["@graph"] as Array<Record<string, unknown>>;
    expect(homeGraph).toHaveLength(2);
    expect(homeGraph[1].numberOfItems).toBe(GAMES.length);
  });

  it("includes robots.txt, sitemap.xml covering every game route, and og-card.png", () => {
    const robots = fs.readFileSync(path.resolve("public/robots.txt"), "utf8");
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);

    const sitemap = fs.readFileSync(path.resolve("public/sitemap.xml"), "utf8");
    expect(sitemap).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(sitemap).toContain(`<loc>${SITE_URL}/stats</loc>`);
    for (const game of GAMES) {
      expect(sitemap).toContain(`<loc>${SITE_URL}${game.path}</loc>`);
    }

    expect(fs.existsSync(path.resolve("public/og-card.png"))).toBe(true);
    expect(fs.existsSync(path.resolve("public/site.webmanifest"))).toBe(true);
  });
});
