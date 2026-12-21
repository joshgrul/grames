import fliplineGames from "../../scripts/classics/flipline-games.json";
import gamesbutlerGames from "../../scripts/classics/gamesbutler-games.json";
import notdopplerGames from "../../scripts/classics/notdoppler-games.json";

export type ClassicGenre =
  | "All"
  | "Logic & Math"
  | "Platformer & 3D Maze"
  | "Arcade & Skill"
  | "Idle & Strategy"
  | "Racing & Action";

export interface ClassicGameEntry {
  id: string;
  title: string;
  year: number | null;
  creator: string;
  genre: Exclude<ClassicGenre, "All">;
  license: string;
  sourceUrl: string;
  entryPath: string;
  emoji: string;
  accentColor: string;
  description: string;
  controls: string;
  touchFriendly: boolean;
  flash?: boolean;
  allowGameLinks?: boolean;
  coolmathSlug?: string | null;
}

export const CLASSIC_GENRES: ClassicGenre[] = [
  "All",
  "Logic & Math",
  "Platformer & 3D Maze",
  "Arcade & Skill",
  "Idle & Strategy",
  "Racing & Action",
];

export const CLASSIC_GENRE_KEYS: Record<ClassicGenre, string> = {
  All: "",
  "Logic & Math": "puzzle",
  "Platformer & 3D Maze": "adventure",
  "Arcade & Skill": "arcade",
  "Idle & Strategy": "strategy",
  "Racing & Action": "racing",
};

export const FLASH_SHELF_PATH = "/classics?shelf=flash";
type FlashMetadata = Pick<ClassicGameEntry,
  "id" | "title" | "year" | "creator" | "description" | "controls" | "touchFriendly" | "coolmathSlug"
> & { genre: string };

function hostedFlash(games: FlashMetadata[], sourceUrl: string, allowGameLinks = false) {
  return games.map((game): ClassicGameEntry => ({
    id: game.id,
    title: game.title,
    year: game.year,
    creator: game.creator,
    genre: game.genre as ClassicGameEntry["genre"],
    license: "Website hosting permission",
    sourceUrl,
    entryPath: `/classics/${game.id}/index.html`,
    emoji: game.title.startsWith("Papa's") ? "🍽️" : "🕹️",
    accentColor: game.title.startsWith("Papa's") ? "#fbbf24" : "#38bdf8",
    description: game.description,
    controls: game.controls,
    touchFriendly: game.touchFriendly,
    flash: true,
    allowGameLinks,
    coolmathSlug: game.coolmathSlug,
  }));
}

export const FLASH_GAMES = [
  ...hostedFlash(fliplineGames, "https://www.flipline.com/freegames.html"),
  ...hostedFlash(gamesbutlerGames, "https://www.gamesbutler.com/webmasters/", true),
  ...hostedFlash(notdopplerGames, "https://www.notdoppler.com/webmasters.php", true),
];

const hostedCoolmath = new Map(
  FLASH_GAMES.flatMap(({ coolmathSlug, id }) =>
    coolmathSlug ? [[`https://www.coolmathgames.com/0-${coolmathSlug}`, id]] : [],
  ),
);

export function getHostedCoolmathId(url: string) {
  return hostedCoolmath.get(url);
}

export const OPEN_SOURCE_GAMES: ClassicGameEntry[] = [
  {
    id: "2048-classic",
    title: "2048",
    year: 2014,
    creator: "Gabriele Cirulli",
    genre: "Logic & Math",
    license: "MIT",
    sourceUrl: "https://github.com/gabrielecirulli/2048",
    entryPath: "/classics/2048-classic/index.html",
    emoji: "🟨",
    accentColor: "#eab308",
    description:
      "Slide a tile. Match a pair. Keep one corner free for the big numbers.",
    controls:
      "Swipe or use the arrow keys. Matching tiles merge when they meet.",
    touchFriendly: true,
  },
  {
    id: "hextris",
    title: "Hextris",
    year: 2014,
    creator: "Logan Engstrom, Garrett Finucane, Noah Moroze & Michael Yang",
    genre: "Arcade & Skill",
    license: "GPL-3.0-or-later",
    sourceUrl: "https://github.com/Hextris/hextris",
    entryPath: "/classics/hextris/index.html",
    emoji: "⬢",
    accentColor: "#22d3ee",
    description: "Spin the hexagon and line up three blocks of the same color.",
    controls:
      "Press left or right to rotate, down to drop faster. On a phone, tap either side.",
    touchFriendly: true,
  },
  {
    id: "0hh1",
    title: "0h h1",
    year: 2014,
    creator: "Martin Kool (Q42)",
    genre: "Logic & Math",
    license: "MIT",
    sourceUrl: "https://github.com/florisluiten/0hh1",
    entryPath: "/classics/0hh1/index.html",
    emoji: "🟥",
    accentColor: "#f43f5e",
    description:
      "Balance the red and blue tiles without making three in a row.",
    controls:
      "Tap a tile to change its color. Space gives a hint. Ctrl or Cmd + Z undoes a move.",
    touchFriendly: true,
  },
  {
    id: "2584",
    title: "2584 · Fibonacci",
    year: 2014,
    creator: "Joshua Liebow-Feeser & Gabriele Cirulli",
    genre: "Logic & Math",
    license: "MIT",
    sourceUrl: "https://github.com/joshlf/2048-Fibonacci",
    entryPath: "/classics/2584/index.html",
    emoji: "🔢",
    accentColor: "#6ee7b7",
    description: "The 2048 twist where 2 and 3 make 5, then 5 and 8 make 13.",
    controls:
      "Swipe or use the arrows to merge neighboring numbers in the Fibonacci sequence.",
    touchFriendly: true,
  },
  {
    id: "hexahedral",
    title: "Hexahedral",
    year: 2016,
    creator: "Matthew Miner",
    genre: "Platformer & 3D Maze",
    license: "MIT",
    sourceUrl: "https://github.com/mminer/hexahedral",
    entryPath: "/classics/hexahedral/index.html",
    emoji: "🧊",
    accentColor: "#06b6d4",
    description: "Sink every block in as few hops as possible.",
    controls: "Tap a neighboring block or move with the arrow keys.",
    touchFriendly: true,
  },
  {
    id: "onoff",
    title: "ONOFF",
    year: 2018,
    creator: "Daniel Marino & Brad Dunbar",
    genre: "Platformer & 3D Maze",
    license: "MIT",
    sourceUrl: "https://github.com/starzonmyarmz/js13k-2018",
    entryPath: "/classics/onoff/index.html",
    emoji: "⚡",
    accentColor: "#a855f7",
    description:
      "Switch between two sets of platforms in midair. Watch the spikes.",
    controls:
      "Enter starts. Move and jump with the arrow keys. Space swaps the platforms.",
    touchFriendly: false,
  },
  {
    id: "hexgl",
    title: "HexGL",
    year: 2012,
    creator: "Thibaut Despoulain (BKcore)",
    genre: "Racing & Action",
    license: "MIT + CC BY 3.0 / public domain audio",
    sourceUrl: "https://github.com/BKcore/HexGL",
    entryPath: "/classics/hexgl/index.html",
    emoji: "🏎️",
    accentColor: "#10b981",
    description: "Pilot a hovercraft through the curves of a floating city.",
    controls:
      "Choose controls, then Start. Use ↑ for thrust, ← and → to steer, A and D to brake.",
    touchFriendly: true,
  },
  {
    id: "0hn0",
    title: "0h n0",
    year: 2015,
    creator: "Martin Kool (Q42)",
    genre: "Logic & Math",
    license: "MIT",
    sourceUrl: "https://github.com/Techdojo/0hn0",
    entryPath: "/classics/0hn0/index.html",
    emoji: "🔵",
    accentColor: "#38bdf8",
    description:
      "Give each blue dot a clear view of exactly the number it shows.",
    controls:
      "Tap to cycle through blue, red and blank. Space gives a hint. Red stops the line of sight.",
    touchFriendly: true,
  },
  {
    id: "adarkroom",
    title: "A Dark Room",
    year: 2013,
    creator: "Michael Townsend (Doublespeak Games)",
    genre: "Idle & Strategy",
    license: "MPL-2.0",
    sourceUrl: "https://github.com/doublespeakgames/adarkroom",
    entryPath: "/classics/adarkroom/index.html",
    emoji: "🕯️",
    accentColor: "#e2e8f0",
    description:
      "Light a fire. Gather wood. Find out what lies beyond the village.",
    controls:
      "Click the actions as they appear. On the map, travel with the arrow keys.",
    touchFriendly: false,
  },
  {
    id: "parity",
    title: "Parity",
    year: 2014,
    creator: "Abe Fehr",
    genre: "Logic & Math",
    license: "MIT",
    sourceUrl: "https://github.com/abejfehr/parity",
    entryPath: "/classics/parity/index.html",
    emoji: "🔢",
    accentColor: "#818cf8",
    description:
      "Step on a square to raise its value. Make every number equal.",
    controls: "Use the arrow keys to move and R to retry the puzzle.",
    touchFriendly: true,
  },
  {
    id: "tower-game",
    title: "Tower Building",
    year: 2018,
    creator: "Kun (iamkun)",
    genre: "Arcade & Skill",
    license: "MIT",
    sourceUrl: "https://github.com/iamkun/tower_game",
    entryPath: "/classics/tower-game/index.html",
    emoji: "🏗️",
    accentColor: "#fb7185",
    description:
      "Release each floor at just the right moment to build a taller tower.",
    controls: "Tap or click to drop a floor. Try to land in the middle.",
    touchFriendly: true,
  },
  {
    id: "astray",
    title: "Astray",
    year: 2012,
    creator: "Rye Terrell",
    genre: "Platformer & 3D Maze",
    license: "Unlicense",
    sourceUrl: "https://github.com/wwwtyro/Astray",
    entryPath: "/classics/astray/index.html",
    emoji: "🔮",
    accentColor: "#f59e0b",
    description:
      "Roll a ball through a 3D maze while the camera follows from above.",
    controls: "Use the arrow keys to roll. Hold I for instructions.",
    touchFriendly: false,
  },
  {
    id: "particle-clicker",
    title: "Particle Clicker",
    year: 2014,
    creator: "CERN Webfest Team (Biro, Babuschkin, Dungs, Novak, Zhang)",
    genre: "Idle & Strategy",
    license: "MIT",
    sourceUrl: "https://github.com/particle-clicker/particle-clicker",
    entryPath: "/classics/particle-clicker/index.html",
    emoji: "⚛️",
    accentColor: "#3b82f6",
    description:
      "Run a particle lab, discover new particles and hire researchers.",
    controls:
      "Tap the detector for data. Spend your results on research and upgrades.",
    touchFriendly: true,
  },
  {
    id: "cube-composer",
    title: "Cube Composer",
    year: 2015,
    creator: "David Peter",
    genre: "Logic & Math",
    license: "MIT",
    sourceUrl: "https://github.com/sharkdp/cube-composer",
    entryPath: "/classics/cube-composer/index.html",
    emoji: "🧪",
    accentColor: "#ec4899",
    description:
      "Arrange operations to turn rows of colored cubes into a target pattern.",
    controls:
      "Choose a level, then click operators to build a solution that fits every example.",
    touchFriendly: false,
  },
  {
    id: "radius-raid",
    title: "Radius Raid",
    year: 2013,
    creator: "Jack Rugile",
    genre: "Racing & Action",
    license: "MIT",
    sourceUrl: "https://github.com/jackrugile/radius-raid-js13k",
    entryPath: "/classics/radius-raid/index.html",
    emoji: "🚀",
    accentColor: "#38bdf8",
    description:
      "Dodge glowing enemies and collect power-ups in a space arena.",
    controls: "Move with WASD. Aim and fire with the mouse. P pauses the game.",
    touchFriendly: false,
  },
  {
    id: "underrun",
    title: "Underrun",
    year: 2018,
    creator: "Dominic Szablewski (PhobosLab)",
    genre: "Racing & Action",
    license: "MIT",
    sourceUrl: "https://github.com/phoboslab/underrun",
    entryPath: "/classics/underrun/index.html",
    emoji: "👾",
    accentColor: "#f97316",
    description:
      "Explore a dark, flooded facility and bring its systems back online.",
    controls: "Use WASD to move. Aim with the mouse and click to shoot.",
    touchFriendly: false,
  },
  {
    id: "coil",
    title: "Coil",
    year: 2011,
    creator: "Hakim El Hattab",
    genre: "Arcade & Skill",
    license: "MIT",
    sourceUrl: "https://github.com/leereilly/Coil",
    entryPath: "/classics/coil/index.html",
    emoji: "🌀",
    accentColor: "#2dd4bf",
    description: "Draw a loop around the bright dots before they burst.",
    controls: "Hold the mouse button and trace circles around the targets.",
    touchFriendly: false,
  },
  {
    id: "core",
    title: "Core",
    year: 2018,
    creator: "Hakim El Hattab & Luis Bergmann",
    genre: "Arcade & Skill",
    license: "MIT",
    sourceUrl: "https://github.com/hakimel/Core",
    entryPath: "/classics/core/index.html",
    emoji: "🛡️",
    accentColor: "#34d399",
    description:
      "Block red shots with your shield and let the green ones through.",
    controls:
      "Move the mouse to aim your shield. Hold Space for temporary cover.",
    touchFriendly: false,
  },
  {
    id: "trust",
    title: "The Evolution of Trust",
    year: 2017,
    creator: "Nicky Case",
    genre: "Idle & Strategy",
    license: "CC0-1.0",
    sourceUrl: "https://github.com/ncase/trust",
    entryPath: "/classics/trust/index.html",
    emoji: "🤝",
    accentColor: "#fbbf24",
    description:
      "Test cooperation and betrayal in a series of short decisions.",
    controls:
      "Click through the experiments. Try different strategies to see how the outcome changes.",
    touchFriendly: false,
  },
];

export const CLASSIC_GAMES = [...FLASH_GAMES, ...OPEN_SOURCE_GAMES];

export function searchKey(text: string) {
  return text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

export function getClassicGameById(id: string) {
  return CLASSIC_GAMES.find((game) => game.id === id);
}

export function filterClassicGames(genre: ClassicGenre, query: string) {
  const q = searchKey(query);
  return CLASSIC_GAMES.filter(
    (game) =>
      (genre === "All" || game.genre === genre) &&
      [
        game.title,
        game.creator,
        game.genre,
        game.year?.toString() ?? "",
        game.id,
        game.id === "2584" ? "2048 Fibonacci" : "",
      ].some((value) => searchKey(value).includes(q))
  );
}

const PLAYED_CLASSICS_KEY = "grames_played_classics_v1";

export function getPlayedClassicIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PLAYED_CLASSICS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (x): x is string =>
            typeof x === "string" && Boolean(getClassicGameById(x))
        )
      : [];
  } catch {
    return [];
  }
}

export function markClassicPlayed(id: string): string[] {
  const current = getPlayedClassicIds();
  const next = [id, ...current.filter((previous) => previous !== id)];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PLAYED_CLASSICS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}
