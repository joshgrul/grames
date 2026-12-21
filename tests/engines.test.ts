import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readLocalPatch } from "~/lib/local-patch";
import { COUNTRY_SILHOUETTES } from "~/data/countries";
import { FLAGS } from "~/data/flags";
import { GAMES } from "~/data/games";
import { HOMEBREW_ROMS } from "~/data/homebrew-roms";
import { MEMORY_THEMES } from "~/data/memory-themes";
import {
  formatRelativeTime,
  normalizeCheatCode,
  resolveEmulatorSpeedMode,
} from "~/lib/emulator-state-vault";
import {
  AIM_DRILLS,
  getAimRank,
  getCameraBasis,
  getFocalLength,
  projectPoint,
  raycastTargets,
  screenPointToRay,
  spawnTargetForDrill,
} from "~/lib/aim-engine";
import {
  LEAFGREEN_V1_1_CRC32,
  applyBpsPatch,
  crc32,
  detectGbaRom,
  formatCrc32,
  inspectBpsPatch,
  readGbaHeader,
} from "~/lib/bps-patcher";
import {
  FPS_GAMES,
  R6_DEFAULT_MULTIPLIER,
  R6_PRO_KIXSTAR_MULTIPLIER,
  calculateSensitivityMetrics,
  computeMdv0Scale,
  convertSensitivity,
  evaluateAccelMultiplier,
  nativeFovToVerticalDeg,
  sensitivityForInches360,
  verticalToHorizontalDeg,
} from "~/lib/fps-sensitivity";
import { extractGbaFromZip } from "~/lib/rom-archive";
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
    expect(GAMES).toHaveLength(13);
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);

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
  it("keeps private inputs out of the public folder", () => {
    const files = fs.readdirSync("public", { recursive: true });
    expect(files.filter((file) => /[.](bps|gba|sav)$/i.test(String(file)))).toEqual([]);
  });

  it("rejects a renamed cartridge or mismatched patch before use", async () => {
    const wrong = new Uint8Array(1_549_850);
    await expect(readLocalPatch(new File([wrong], "game.gba"))).rejects.toThrow("frlgPlus.bps");
    await expect(readLocalPatch(new File(["bad"], "patch.bps"))).rejects.toThrow("frlgPlus.bps");
    await expect(readLocalPatch(new File([wrong], "patch.bps"))).rejects.toThrow("frlgPlus.bps");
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

    expect(inspectBpsPatch(fullPatch)).toMatchObject({
      sourceSize: source.length,
      targetSize: expectedTarget.length,
      sourceCrc32: crc32(source),
      targetCrc32: crc32(expectedTarget),
    });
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

describe("FPS Sensitivity & Inches/360° Calculator engine", () => {
  it("computes exact CS2 physical turn distance, eDPI, and 4:3 Hor+ FOV", () => {
    const cs2 = calculateSensitivityMetrics({
      gameId: "cs2",
      dpi: 800,
      sensitivity: 1.0,
      rawInput: true,
      windowsNotch: 6,
    });
    expect(cs2.inchesPer360).toBeCloseTo(20.4545, 3);
    expect(cs2.cmPer360).toBeCloseTo(51.9545, 2);
    expect(cs2.edpi).toBe(800);
    expect(cs2.verticalFovDeg).toBeCloseTo(73.74, 2);
    expect(cs2.horizontalFovDeg).toBeCloseTo(106.26, 2);
  });

  it("converts accurately across Valorant, CS2, Overwatch 2, Fortnite, Marvel Rivals, THE FINALS, and R6", () => {
    const val = calculateSensitivityMetrics({
      gameId: "valorant",
      dpi: 800,
      sensitivity: 0.3,
      rawInput: true,
      windowsNotch: 6,
    });
    expect(convertSensitivity(val, "cs2").sensitivity).toBeCloseTo(0.9545, 3);
    expect(convertSensitivity(val, "apex").sensitivity).toBeCloseTo(0.9545, 3);
    expect(convertSensitivity(val, "overwatch2").sensitivity).toBeCloseTo(3.1818, 3);
    expect(convertSensitivity(val, "cod").sensitivity).toBeCloseTo(3.1818, 3);
    expect(convertSensitivity(val, "marvelrivals").sensitivity).toBeCloseTo(1.2, 4);
    expect(convertSensitivity(val, "thefinals").sensitivity).toBeCloseTo(21.0, 3);
    expect(convertSensitivity(val, "fortnite").sensitivity).toBeCloseTo(3.78, 2);

    const r6Default = convertSensitivity(val, "r6siege", {
      targetR6Multiplier: R6_DEFAULT_MULTIPLIER,
    });
    const r6Kixstar = convertSensitivity(val, "r6siege", {
      targetR6Multiplier: R6_PRO_KIXSTAR_MULTIPLIER,
    });
    expect(r6Default.inchesPer360).toBeCloseTo(val.inchesPer360, 2);
    expect(r6Kixstar.inchesPer360).toBeCloseTo(val.inchesPer360, 2);
    expect(r6Kixstar.sensitivity).toBeGreaterThan(r6Default.sensitivity * 8);
  });

  it("handles PUBG non-linear exponential sensitivity and exact reverse inches/360° solve", () => {
    const pubg50 = calculateSensitivityMetrics({
      gameId: "pubg",
      dpi: 800,
      sensitivity: 50,
      rawInput: true,
      windowsNotch: 6,
    });
    expect(pubg50.inchesPer360).toBeCloseTo(9.0, 3);
    expect(pubg50.cmPer360).toBeCloseTo(22.86, 2);

    const solved = sensitivityForInches360("pubg", 800, 9.0, { rawInput: true });
    expect(solved).toBeCloseTo(50, 3);
  });

  it("applies Windows pointer speed only when Raw Input is OFF, and models 0% MDV & mouse accel", () => {
    const rawOn = calculateSensitivityMetrics({
      gameId: "r6siege",
      dpi: 800,
      sensitivity: 10,
      rawInput: true,
      windowsNotch: 8, // 2.0x ignored
    });
    const rawOff = calculateSensitivityMetrics({
      gameId: "r6siege",
      dpi: 800,
      sensitivity: 10,
      rawInput: false,
      windowsNotch: 8, // 2.0x applied
    });
    expect(rawOn.osMultiplier).toBe(1.0);
    expect(rawOff.osMultiplier).toBe(2.0);
    expect(rawOff.inchesPer360).toBeCloseTo(rawOn.inchesPer360 / 2, 4);

    // 0% MDV from CS2 (73.74° vFOV) to Valorant (70.53° vFOV) slows angular speed slightly
    const cs2Vfov = nativeFovToVerticalDeg(90, "h4_3");
    const valVfov = nativeFovToVerticalDeg(103, "h16_9");
    expect(verticalToHorizontalDeg(valVfov, 16 / 9)).toBeCloseTo(103, 3);
    const mdv = computeMdv0Scale(cs2Vfov, valVfov);
    expect(mdv).toBeLessThan(1.0);
    expect(mdv).toBeGreaterThan(0.93);

    // Accel curves: EPP bypassed under Raw Input ON, active when Raw Input OFF
    const eppCfg = { mode: "windows-epp" as const, linearSlope: 0.035, offsetInPerSec: 4, capMultiplier: 1.85 };
    expect(evaluateAccelMultiplier(30, eppCfg, true)).toBe(1.0);
    expect(evaluateAccelMultiplier(30, eppCfg, false)).toBeGreaterThan(1.5);
    expect(evaluateAccelMultiplier(2, eppCfg, false)).toBeLessThan(0.9);

    const rawAccCfg = { mode: "rawaccel-linear" as const, linearSlope: 0.05, offsetInPerSec: 4, capMultiplier: 1.6 };
    expect(evaluateAccelMultiplier(3, rawAccCfg, true)).toBe(1.0);
    expect(evaluateAccelMultiplier(10, rawAccCfg, true)).toBeCloseTo(1.3, 4);
    expect(evaluateAccelMultiplier(40, rawAccCfg, true)).toBe(1.6);
    expect(FPS_GAMES.length).toBeGreaterThanOrEqual(16);
  });
});

describe("3D Aim Trainer engine", () => {
  it("projects 3D spheres and performs exact analytical ray-sphere hit detection", () => {
    const basis = getCameraBasis(0, 0);
    const focal = getFocalLength(720, 70.53);
    const target = {
      id: 1,
      x: 0,
      y: 0,
      z: 16,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 1.0,
      hp: 1,
      maxHp: 1,
      spawnedAt: 0,
      expiresAt: null,
    };

    const proj = projectPoint(target, basis, 1280, 720, focal);
    expect(proj.visible).toBe(true);
    expect(proj.sx).toBeCloseTo(640, 2);
    expect(proj.sy).toBeCloseTo(360, 2);

    const centerRay = screenPointToRay(640, 360, 1280, 720, focal, basis);
    const hit = raycastTargets(centerRay, [target]);
    expect(hit?.target.id).toBe(1);
    expect(hit?.distance).toBeCloseTo(15, 2);

    const missRay = screenPointToRay(100, 100, 1280, 720, focal, basis);
    expect(raycastTargets(missRay, [target])).toBeNull();
  });

  it("spawns targets cleanly for all 6 drills and computes rank tiers", () => {
    expect(AIM_DRILLS).toHaveLength(6);
    for (const drill of AIM_DRILLS) {
      const spawned = spawnTargetForDrill(drill.id, [], 1, 1000, {
        nextIsAnchor: drill.id === "spidershot",
        rng: () => 0.42,
      });
      expect(spawned.z).toBeGreaterThan(10);
      expect(spawned.radius).toBe(drill.targetRadius);
    }

    expect(getAimRank("gridshot", 10000).tier).toBe("Bronze");
    expect(getAimRank("gridshot", 75000).tier).toBe("Diamond");
    expect(getAimRank("gridshot", 110000).tier).toBe("Radiant");
  });
});

function buildStoredZip(fileName: string, content: Uint8Array): Uint8Array {
  const nameBytes = new TextEncoder().encode(fileName);
  const crc = crc32(content);
  const size = content.length;

  const localHeader = new Uint8Array([
    0x50, 0x4b, 0x03, 0x04,
    20, 0, // version
    0, 0, // flags
    0, 0, // method 0 (stored)
    0, 0, 0, 0, // mod time/date
    ...uint32LE(crc),
    ...uint32LE(size),
    ...uint32LE(size),
    nameBytes.length & 0xff, (nameBytes.length >>> 8) & 0xff,
    0, 0, // extra len
    ...nameBytes,
  ]);

  const cdOffset = localHeader.length + content.length;
  const centralDir = new Uint8Array([
    0x50, 0x4b, 0x01, 0x02,
    20, 0, 20, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
    ...uint32LE(crc),
    ...uint32LE(size),
    ...uint32LE(size),
    nameBytes.length & 0xff, (nameBytes.length >>> 8) & 0xff,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ...uint32LE(0), // local header offset
    ...nameBytes,
  ]);

  const eocd = new Uint8Array([
    0x50, 0x4b, 0x05, 0x06,
    0, 0, 0, 0,
    1, 0, 1, 0,
    ...uint32LE(centralDir.length),
    ...uint32LE(cdOffset),
    0, 0,
  ]);

  const out = new Uint8Array(localHeader.length + content.length + centralDir.length + eocd.length);
  out.set(localHeader, 0);
  out.set(content, localHeader.length);
  out.set(centralDir, cdOffset);
  out.set(eocd, cdOffset + centralDir.length);
  return out;
}

describe("ZIP ROM extractor & GBA header reader", () => {
  it("extracts a .gba entry from a ZIP archive and parses GBA header metadata", async () => {
    const fakeRom = new Uint8Array(256);
    const title = new TextEncoder().encode("POKEMON LEAF");
    const code = new TextEncoder().encode("BPGE");
    fakeRom.set(title, 0xa0);
    fakeRom.set(code, 0xac);

    const zipBytes = buildStoredZip("MyFavorite.gba", fakeRom);
    const extracted = await extractGbaFromZip(zipBytes);
    expect(extracted.fileName).toBe("MyFavorite.gba");
    expect(extracted.bytes.length).toBe(256);

    const header = readGbaHeader(extracted.bytes);
    expect(header.title).toBe("POKEMON LEAF");
    expect(header.gameCode).toBe("BPGE");

    const detected = detectGbaRom(extracted.bytes);
    expect(detected.header.gameCode).toBe("BPGE");
    expect(formatCrc32(LEAFGREEN_V1_1_CRC32)).toBe("DAFFECEC");
  });
});

describe("Bundled GBA Homebrew ROMs & Mod Engine", () => {
  it("bundles all 10 homebrew ZIP ROMs with valid GBA cartridge headers and license notice", async () => {
    expect(HOMEBREW_ROMS).toHaveLength(10);
    expect(new Set(HOMEBREW_ROMS.map((r) => r.id)).size).toBe(10);
    expect(fs.existsSync(path.resolve("public/roms/LICENSES.md"))).toBe(true);

    for (const entry of HOMEBREW_ROMS) {
      const fullPath = path.resolve("public", entry.romPath.replace(/^\//, ""));
      expect(fs.existsSync(fullPath)).toBe(true);
      const zipBytes = new Uint8Array(fs.readFileSync(fullPath));
      const extracted = await extractGbaFromZip(zipBytes);
      expect(extracted.fileName.toLowerCase().endsWith(".gba")).toBe(true);
      expect(extracted.bytes.byteLength).toBeGreaterThan(1024);
      // GBA fixed header check byte at 0xB2 must equal 0x96
      expect(extracted.bytes[0xb2]).toBe(0x96);
    }
  });

  it("maps slow-motion, normal, fast-forward, and uncapped emulator speed modes accurately", () => {
    expect(resolveEmulatorSpeedMode(0.25)).toEqual({
      mode: "slow-motion",
      ratio: 4,
      label: "0.25×",
    });
    expect(resolveEmulatorSpeedMode(0.5)).toEqual({
      mode: "slow-motion",
      ratio: 2,
      label: "0.5×",
    });
    expect(resolveEmulatorSpeedMode(1)).toEqual({
      mode: "normal",
      ratio: 1,
      label: "1×",
    });
    expect(resolveEmulatorSpeedMode(3)).toEqual({
      mode: "fast-forward",
      ratio: 3,
      label: "3×",
    });
    expect(resolveEmulatorSpeedMode(0)).toEqual({
      mode: "fast-forward",
      ratio: 0,
      label: "MAX",
    });
  });

  it("normalizes multi-line GameShark/CodeBreaker cheat strings and formats save times", () => {
    expect(normalizeCheatCode("  82025840  0044 \n 82025842 0001  ")).toBe(
      "82025840 0044+82025842 0001"
    );
    expect(normalizeCheatCode("   ")).toBe("");
    expect(formatRelativeTime(1000, 5000)).toBe("just now");
    expect(formatRelativeTime(1000, 45000)).toBe("44s ago");
    expect(formatRelativeTime(0, 180000)).toBe("3m ago");
    expect(formatRelativeTime(0, 7200000)).toBe("2h ago");
  });
});
