export type HomebrewGenre =
  | "All"
  | "Action"
  | "RPG & Strategy"
  | "Racing"
  | "Platformer"
  | "Puzzle";

export interface HomebrewRomEntry {
  id: string;
  title: string;
  tagline: string;
  description: string;
  genre: Exclude<HomebrewGenre, "All">;
  creator: string;
  license: string;
  licenseNote: string;
  repoUrl: string;
  romPath: string;
  fileSizeLabel: string;
  emoji: string;
  gradient: string;
  accentColor: string;
  controlsTip: string;
}

export const HOMEBREW_GENRES: HomebrewGenre[] = [
  "All",
  "Action",
  "RPG & Strategy",
  "Racing",
  "Platformer",
  "Puzzle",
];

export const HOMEBREW_ROMS: HomebrewRomEntry[] = [
  {
    id: "butano-fighter",
    title: "Butano Fighter",
    tagline: "60 FPS vertical arcade shoot 'em up",
    description:
      "Blazing fast GBA shmup packed with boss waves, weapon upgrades, and crisp sprite explosions built on the Butano C++ engine.",
    genre: "Action",
    creator: "GValiente",
    license: "zlib + mixed media",
    licenseNote: "See the graphics, music and sound credits for individual licenses.",
    repoUrl: "https://github.com/GValiente/butano/tree/master/games/butano-fighter",
    romPath: "/roms/butano-fighter.zip",
    fileSizeLabel: "1.8 MB",
    emoji: "🚀",
    gradient: "from-cyan-500/35 via-blue-600/25 to-indigo-700/25",
    accentColor: "#22d3ee",
    controlsTip: "D-Pad move • Z fire • X bomb",
  },
  {
    id: "varooom-3d",
    title: "Varooom 3D",
    tagline: "60 FPS Mode-7 style 3D retro racer",
    description:
      "Full 3D polygonal racing at a locked 60 FPS on Game Boy Advance hardware with tight drifting, boost pads, and cup tracks.",
    genre: "Racing",
    creator: "GValiente, tempest, Kaappis",
    license: "zlib + mixed media",
    licenseNote: "Art, voice samples, music and effects have separate credits.",
    repoUrl: "https://github.com/GValiente/butano/tree/master/games/varooom-3d",
    romPath: "/roms/varooom-3d.zip",
    fileSizeLabel: "4.7 MB",
    emoji: "🏎️",
    gradient: "from-amber-500/35 via-orange-600/25 to-rose-700/25",
    accentColor: "#f59e0b",
    controlsTip: "Left/Right steer • Z gas • X brake • L/R drift",
  },
  {
    id: "skyland",
    title: "Skyland",
    tagline: "Sky-island builder & airship combat RPG",
    description:
      "Construct floating fortresses room-by-room, manage crew and power reactors, and wage real-time cannon battles across the clouds.",
    genre: "RPG & Strategy",
    creator: "Evan Bowman",
    license: "MPL-2.0",
    licenseNote: "Open-source Mozilla Public License 2.0",
    repoUrl: "https://github.com/evanbowman/skyland-gba",
    romPath: "/roms/skyland.zip",
    fileSizeLabel: "11.5 MB",
    emoji: "☁️",
    gradient: "from-sky-500/35 via-indigo-600/25 to-violet-700/25",
    accentColor: "#38bdf8",
    controlsTip: "D-Pad cursor • Z build/command • L/R switch islands",
  },
  {
    id: "blind-jump",
    title: "Blind Jump",
    tagline: "Sci-fi roguelike action-adventure",
    description:
      "Explore procedurally generated alien worlds, dodge bullet patterns, upgrade gear, and survive atmospheric dungeon runs.",
    genre: "RPG & Strategy",
    creator: "Evan Bowman",
    license: "MIT / GPL",
    licenseNote: "MIT source code, GPL GBA binary",
    repoUrl: "https://github.com/evanbowman/blind-jump-portable",
    romPath: "/roms/blind-jump.zip",
    fileSizeLabel: "6.5 MB",
    emoji: "🌌",
    gradient: "from-violet-600/35 via-fuchsia-600/25 to-purple-800/25",
    accentColor: "#a855f7",
    controlsTip: "D-Pad move • Z attack • X dash • Start inventory",
  },
  {
    id: "the-hat-chooses-the-wizard",
    title: "The Hat Chooses the Wizard",
    tagline: "Enchanted dungeon platformer in Rust",
    description:
      "Play as a magical hat controlling enchanted wizards through tight platforming rooms, spell projectiles, and clever hazards.",
    genre: "Platformer",
    creator: "Corwin & Gwilym Kuiper",
    license: "MPL-2.0",
    licenseNote: "Open-source agb-rs showcase",
    repoUrl:
      "https://github.com/agbrs/agb/tree/master/examples/the-hat-chooses-the-wizard",
    romPath: "/roms/the-hat-chooses-the-wizard.zip",
    fileSizeLabel: "569 KB",
    emoji: "🧙",
    gradient: "from-emerald-500/35 via-teal-600/25 to-cyan-700/25",
    accentColor: "#10b981",
    controlsTip: "D-Pad move • Z jump • X magic/throw hat",
  },
  {
    id: "the-purple-night",
    title: "The Purple Night",
    tagline: "Atmospheric nighttime action platformer",
    description:
      "Traverse eerie moonlit stages with crisp Rust-powered GBA physics, moody synth music, and precise platforming.",
    genre: "Platformer",
    creator: "Corwin & Gwilym Kuiper, Sam Williams",
    license: "MPL-2.0",
    licenseNote: "Open-source agb-rs platformer",
    repoUrl:
      "https://github.com/agbrs/agb/tree/master/examples/the-purple-night",
    romPath: "/roms/the-purple-night.zip",
    fileSizeLabel: "3.8 MB",
    emoji: "🌙",
    gradient: "from-purple-600/35 via-indigo-700/25 to-slate-800/30",
    accentColor: "#8b5cf6",
    controlsTip: "D-Pad move • Z jump • X action",
  },
  {
    id: "ucity-advance",
    title: "uCity Advance",
    tagline: "Full classic city-building simulator",
    description:
      "Zone residential, commercial, and industrial blocks, wire power grids, balance budgets, and grow a bustling retro metropolis.",
    genre: "RPG & Strategy",
    creator: "AntonioND",
    license: "GPL-3.0-only + media",
    licenseNote: "Art and original audio use CC BY-NC-SA 4.0. Other tracks have Mod Archive terms.",
    repoUrl: "https://github.com/AntonioND/ucity-advance",
    romPath: "/roms/ucity-advance.zip",
    fileSizeLabel: "1.1 MB",
    emoji: "🏙️",
    gradient: "from-teal-500/35 via-emerald-600/25 to-sky-700/25",
    accentColor: "#14b8a6",
    controlsTip: "D-Pad pan • Z build • X cancel • Start menu",
  },
  {
    id: "attack-on-voxelburg",
    title: "Attack on Voxelburg",
    tagline: "3D voxel-terrain arcade shooter",
    description:
      "Fly across software-rendered 3D voxel canyons on a 16.7 MHz GBA CPU, blasting targets in a smooth retro flight shooter.",
    genre: "Action",
    creator: "MutantStargoat (nuclear)",
    license: "GPL-3.0-or-later",
    licenseNote: "GNU General Public License v3+",
    repoUrl: "https://github.com/MutantStargoat/voxelburg",
    romPath: "/roms/attack-on-voxelburg.zip",
    fileSizeLabel: "386 KB",
    emoji: "✈️",
    gradient: "from-rose-500/35 via-red-600/25 to-amber-700/25",
    accentColor: "#f43f5e",
    controlsTip: "D-Pad steer • Z fire • L/R bank",
  },
  {
    id: "meteorain",
    title: "MeteoRain",
    tagline: "High-speed arcade meteor dodger",
    description:
      "Weave through escalating waves of falling meteors, grab power-ups, and chase high scores in this tight pick-up-and-play arcade jam hit.",
    genre: "Action",
    creator: "Dr. Ludos",
    license: "MIT + music",
    licenseNote: "Music by Warlord under CC BY-NC-SA.",
    repoUrl: "https://github.com/drludos/meteorain-gba",
    romPath: "/roms/meteorain.zip",
    fileSizeLabel: "925 KB",
    emoji: "☄️",
    gradient: "from-orange-500/35 via-amber-600/25 to-yellow-700/25",
    accentColor: "#fb923c",
    controlsTip: "D-Pad dodge • Z/X action • Start pause",
  },
  {
    id: "grimlight",
    title: "GRIMLIGHT: The Hollow Bell",
    tagline: "Turn-based gothic lantern puzzle",
    description:
      "Cross 30 haunted rooms with a dying lantern. Every step moves the haunting too: push braziers, freeze wraiths in light, and recover soul relics.",
    genre: "Puzzle",
    creator: "retroromrunner",
    license: "MIT",
    licenseNote: "Permissive MIT open-source license",
    repoUrl: "https://github.com/retroromrunner/grimlight",
    romPath: "/roms/grimlight.zip",
    fileSizeLabel: "27 KB",
    emoji: "🕯️",
    gradient: "from-fuchsia-600/35 via-rose-700/25 to-slate-900/40",
    accentColor: "#e879f9",
    controlsTip: "D-Pad step/push • Z/X lantern & interact",
  },
];

export const DEFAULT_HOMEBREW_ID = HOMEBREW_ROMS[0].id;

export function getHomebrewRomById(id: string): HomebrewRomEntry | undefined {
  return HOMEBREW_ROMS.find((r) => r.id === id);
}
