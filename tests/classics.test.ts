import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  CLASSIC_GAMES,
  CLASSIC_GENRES,
  FLASH_GAMES,
  OPEN_SOURCE_GAMES,
  filterClassicGames,
  getClassicGameById,
  getHostedCoolmathId,
  searchKey,
} from "~/data/classic-games";
import {
  COOLMATH_AZ_INCLUDED_COUNT,
  COOLMATH_GAMES,
  COOLMATH_GENRES,
  COOLMATH_SITEMAP_COUNT,
} from "~/data/coolmath";
import {
  COOLMATH_AZ_LISTING_COUNT,
  COOLMATH_FEATURED,
  COOLMATH_LISTING_COUNT,
} from "~/data/coolmath-featured";
import archives from "../scripts/classics/archives.json";
import flipline from "../scripts/classics/flipline-games.json";
import gamesbutler from "../scripts/classics/gamesbutler-games.json";
import notdoppler from "../scripts/classics/notdoppler-games.json";

const flashDownloads = [...flipline, ...gamesbutler, ...notdoppler];

describe("Classics directory", () => {
  it("uses distinct official destinations and finds familiar spellings", () => {
    expect(COOLMATH_GAMES.length).toBe(COOLMATH_LISTING_COUNT);
    expect(COOLMATH_AZ_LISTING_COUNT - COOLMATH_AZ_INCLUDED_COUNT).toBe(8);
    expect(COOLMATH_GAMES.filter((game) => game.source === "az")).toHaveLength(
      COOLMATH_AZ_INCLUDED_COUNT,
    );
    expect(
      COOLMATH_GAMES.filter((game) => game.source === "sitemap"),
    ).toHaveLength(COOLMATH_SITEMAP_COUNT);
    expect(
      COOLMATH_GAMES.filter((game) => game.availability === "unavailable"),
    ).toHaveLength(420);
    expect(
      COOLMATH_FEATURED.every(({ url }) =>
        COOLMATH_GAMES.some((game) => game.url === url),
      ),
    ).toBe(true);
    expect(new Set(COOLMATH_GAMES.map((g) => g.url)).size).toBe(
      COOLMATH_GAMES.length,
    );
    for (const game of COOLMATH_GAMES) {
      expect(
        game.genres.every((genre) => COOLMATH_GENRES.includes(genre)),
      ).toBe(true);
      expect(game.url).toMatch(
        /^https:\/\/www\.coolmathgames\.com\/0-[a-z0-9-]+$/,
      );
    }
    for (const query of [
      "run3",
      "papa’s freezeria",
      "fireboy & watergirl",
      "duck life",
    ]) {
      expect(
        COOLMATH_GAMES.some((g) =>
          searchKey(g.title).includes(searchKey(query)),
        ),
      ).toBe(true);
    }
    expect(
      filterClassicGames("All", "2048 Fibonacci").map((g) => g.id),
    ).toEqual(["2584"]);
  });

  it("accounts for every upstream archive and pins downloads", () => {
    const sources = Object.entries(archives).filter(([, a]) =>
      a.url.startsWith("https://codeload.github.com/"),
    );
    expect(sources.map(([id]) => id).sort()).toEqual(
      OPEN_SOURCE_GAMES.map((g) => g.id).sort(),
    );
    for (const [, archive] of sources)
      expect(archive.url).toMatch(/\/zip\/[a-f0-9]{40}$/);
    for (const archive of Object.values(archives)) {
      expect(archive.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(archive.url.startsWith("https://")).toBe(true);
    }
    const names = fs.readFileSync("public/classics/LICENSES.md", "utf8");
    for (const game of OPEN_SOURCE_GAMES) {
      expect(names).toContain(game.sourceUrl + "/tree/");
      const html = fs.readFileSync("public" + game.entryPath, "utf8");
      expect(html).toContain('data-game="' + game.id + '"');
      expect(html).not.toMatch(/<script[^>]+src=['"](?:https?:)?\/\//i);
    }
  });

  it("lists every authorized Flash title once and serves the runtime", () => {
    expect(FLASH_GAMES.map((game) => game.id)).toEqual(flashDownloads.map((game) => game.id));
    expect(new Set(CLASSIC_GAMES.map((game) => game.id)).size).toBe(CLASSIC_GAMES.length);
    expect(fs.existsSync("public/classics/ruffle/ruffle.js")).toBe(true);
  });

  it.each(flashDownloads)("serves $title unchanged", (game) => {
      const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
      const archive = fs.readFileSync(`node_modules/.cache/grames-classics/${game.sha256}`);
      expect(digest(archive)).toBe(game.sha256);
      const original = unzipSync(archive, { filter: ({ name }) => name === game.swf })[game.swf];
      const served = fs.readFileSync(`public/classics/${game.id}/game.swf`);
      expect(digest(served)).toBe(digest(original));
      expect(CLASSIC_GENRES).toContain(game.genre);
      const html = fs.readFileSync(`public/classics/${game.id}/index.html`, "utf8");
      expect(html).toContain(`data-game="${game.id}"`);
      expect(html).toContain("/classics/ruffle/ruffle.js");
      expect(html).toContain(`data-allow-links="${!flipline.some(({ id }) => id === game.id)}"`);
      if (game.coolmathSlug) {
        const url = `https://www.coolmathgames.com/0-${game.coolmathSlug}`;
        expect(COOLMATH_GAMES.some((entry) => entry.url === url)).toBe(true);
        expect(getHostedCoolmathId(url)).toBe(game.id);
      }
  });
});

describe("Game storage isolation", () => {
  const bridge = fs.readFileSync("public/classics/grames-bridge.js", "utf8");
  const noop = () => {};
  function open(id: string, data: Map<string, string>, blocked = false) {
    const backing = {
      get length() {
        return data.size;
      },
      key: (i: number) => [...data.keys()][i],
      setItem: (k: string, v: string) => data.set(k, v),
      getItem: (k: string) => data.get(k) ?? null,
      removeItem: (k: string) => data.delete(k),
    };
    const window = {
      addEventListener: noop,
      Storage: class {},
      get localStorage(): Storage {
        if (blocked) throw new Error("Browser storage disabled");
        return backing as unknown as Storage;
      },
    };
    runInNewContext(bridge, {
      window,
      document: { currentScript: { dataset: { game: id } } },
      location: { search: "" },
      URLSearchParams,
    });
    return window.localStorage;
  }

  it("keeps overlapping gameState keys and site stats intact across resets", () => {
    const shared = new Map([["grames_stats", "existing"]]);
    const board = open("2048-classic", shared);
    const room = open("adarkroom", shared);
    board.setItem("gameState", "saved tiles");
    room.gameState = "fire";
    expect(Object.keys(room)).toEqual(["gameState"]);
    expect(room.key(0)).toBe("gameState");
    expect(room.getItem("gameState")).toBe("fire");
    room.clear();
    expect(room.length).toBe(0);
    expect(open("2048-classic", shared).gameState).toBe("saved tiles");
    expect(shared.get("grames_stats")).toBe("existing");
    delete board.gameState;
    expect(board.getItem("gameState")).toBeNull();
  });

  it("lets a game run in memory without browser persistence", () => {
    const shared = new Map<string, string>();
    const game = open("0hn0", shared, true);
    game.setItem("moves", "6");
    expect(game.moves).toBe("6");
    expect(shared.size).toBe(0);
    expect(open("0hn0", shared, true).moves).toBeUndefined();
  });
});

describe("2010s Web Classics", () => {
  it("bundles all 19 open-source 2010s games with bridge script, licenses, local assets, and zero http:// mixed content", () => {
    expect(OPEN_SOURCE_GAMES).toHaveLength(19);
    expect(fs.existsSync(path.resolve("public/classics/LICENSES.md"))).toBe(
      true,
    );
    expect(
      fs.existsSync(path.resolve("public/classics/grames-bridge.js")),
    ).toBe(true);

    for (const game of OPEN_SOURCE_GAMES) {
      expect(game.year).toBeGreaterThanOrEqual(2010);
      expect(game.year).toBeLessThanOrEqual(2019);
      expect(getClassicGameById(game.id)?.title).toBe(game.title);

      const relEntry = game.entryPath.replace(/^\//, "");
      const htmlPath = path.resolve("public", relEntry);
      const gameDir = path.dirname(htmlPath);
      expect(fs.existsSync(htmlPath)).toBe(true);

      const dirFiles = fs.readdirSync(gameDir);
      const hasLicense = dirFiles.some((fn) =>
        fn.toLowerCase().includes("licen"),
      );
      expect(hasLicense).toBe(true);

      const html = fs.readFileSync(htmlPath, "utf8");
      expect(html).toContain("/classics/grames-bridge.js");

      const refRegex =
        /<(?:script|link|iframe)[^>]+(?:src|href)=["']([^"']+)["']/gi;
      let match: RegExpExecArray | null;
      while ((match = refRegex.exec(html)) !== null) {
        const ref = match[1];
        expect(ref.startsWith("http://")).toBe(false);
        expect(ref.startsWith("//")).toBe(false);
        if (
          !ref.startsWith("https://") &&
          !ref.startsWith("/classics/") &&
          !ref.startsWith("data:") &&
          !ref.startsWith("#")
        ) {
          const cleanRef = ref.split("?")[0].split("#")[0].replace(/^\.\//, "");
          if (cleanRef) {
            expect(
              fs.existsSync(path.join(gameDir, cleanRef)),
              game.id + " / " + cleanRef,
            ).toBe(true);
          }
        }
      }
    }
  });

  it("filters 2010s classics by genre and search query accurately", () => {
    expect(filterClassicGames("All", "")).toHaveLength(CLASSIC_GAMES.length);
    const logic = filterClassicGames("Logic & Math", "");
    expect(logic.length).toBeGreaterThanOrEqual(5);
    expect(logic.every((g) => g.genre === "Logic & Math")).toBe(true);

    const martin = filterClassicGames("All", "Martin Kool");
    expect(martin.map((g) => g.id).sort()).toEqual(["0hh1", "0hn0"]);

    const hextris = filterClassicGames("Arcade & Skill", "2014");
    expect(hextris.some((g) => g.id === "hextris")).toBe(true);
  });
});
