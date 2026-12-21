import type { GameId } from "~/lib/storage";

export type GameCategory =
  | "All"
  | "FPS"
  | "Classics"
  | "Emulator"
  | "Memory"
  | "Geography"
  | "Speed"
  | "Strategy"
  | "Party";

export interface GameMeta {
  id: GameId;
  path: string;
  title: string;
  tagline: string;
  description: string;
  category: Exclude<GameCategory, "All">;
  badge: "Featured" | "Upgraded" | "From Ideas" | "New 2027";
  emoji: string;
  gradient: string;
  accent: string;
  controls: string;
  modes: string[];
}

export const GAMES: GameMeta[] = [
  {
    id: "aim",
    path: "/aim",
    title: "GRames Aim Trainer",
    tagline: "3D FPS aim range with DPI, sens & raw input",
    description:
      "Train FPS flicking, micro-adjustments, tracking, and target switching in a 3D Pointer Lock arena calibrated to your exact DPI, game sensitivity, FOV, and custom crosshair.",
    category: "FPS",
    badge: "Featured",
    emoji: "🎯",
    gradient: "from-cyan-500/35 via-sky-600/25 to-blue-700/25",
    accent: "text-cyan-200 border-cyan-400/45 bg-cyan-500/15",
    controls: "Mouse Pointer Lock • ESC • R",
    modes: ["Gridshot", "Sixshot", "Spidershot", "Strafe Track", "Switch"],
  },
  {
    id: "sensitivity",
    path: "/sensitivity",
    title: "Inches/360° Calculator",
    tagline: "16-game FPS sens converter, accel & FOV lab",
    description:
      "Compute exact inches/360° and cm/360° across Valorant, CS2, Overwatch 2, Apex, CoD, Fortnite, R6 Siege, Marvel Rivals, THE FINALS, and PUBG with Raw Input, Windows speed, and 0% MDV.",
    category: "FPS",
    badge: "New 2027",
    emoji: "📐",
    gradient: "from-violet-600/35 via-cyan-600/20 to-indigo-600/25",
    accent: "text-violet-200 border-violet-400/45 bg-violet-500/15",
    controls: "16 FPS Engines • 0% MDV",
    modes: ["in/360°", "Game Converter", "Accel Curve", "Mousepad Fit"],
  },
  {
    id: "homebrew",
    path: "/homebrew",
    title: "GBA Homebrew Arcade",
    tagline: "10 GBA homebrew games with speed controls and saves",
    description:
      "Play 10 Game Boy Advance homebrew games immediately with zero uploads. Speed up to 8×, slow motion, real-time rewind, CRT shaders, cheat mods, and auto-resume save states.",
    category: "Emulator",
    badge: "New 2027",
    emoji: "🕹️",
    gradient: "from-cyan-500/35 via-teal-600/20 to-violet-600/25",
    accent: "text-cyan-200 border-cyan-400/45 bg-cyan-500/15",
    controls: "Zero Upload • Speed & Rewind • Auto-Save",
    modes: ["10 Built-In ROMs", "0.25×–8× Speed", "Rewind", "Auto-Save"],
  },
  {
    id: "classics",
    path: "/classics",
    title: "2010s Web Classics",
    tagline: "Open-source games and a Coolmath directory",
    description:
      "Play 2048, Hextris and more on GRames. Browse the separate A-Z directory of official Coolmath game pages.",
    category: "Classics",
    badge: "New 2027",
    emoji: "🖥️",
    gradient: "from-amber-500/35 via-orange-600/20 to-rose-600/25",
    accent: "text-amber-200 border-amber-400/45 bg-amber-500/15",
    controls: "Touch, mouse or keyboard by game",
    modes: ["0h h1 & 0h n0", "Hextris & ONOFF", "A Dark Room", "2048 & Fibonacci"],
  },
  {
    id: "comet-courier",
    path: "/comet-courier",
    title: "Comet Courier",
    tagline: "Plot a route through moving comets",
    description:
      "Pick up cargo and deliver it across three turn-based space routes. Dodge comet trails and beat your fewest moves.",
    category: "Strategy",
    badge: "New 2027",
    emoji: "🚀",
    gradient: "from-fuchsia-500/35 via-violet-600/25 to-indigo-700/25",
    accent: "text-fuchsia-200 border-fuchsia-400/45 bg-fuchsia-500/15",
    controls: "Arrow keys / WASD / touch",
    modes: ["Three routes", "Fewest moves"],
  },
  {
    id: "frlg",
    path: "/frlg",
    title: "FRLG+ 1.5.1 Handheld",
    tagline: "mGBA console with optional local patching",
    description:
      "Play Pokemon FireRed & LeafGreen+ v1.5.1 right in your browser with local save states, SRAM battery saves, fast-forward, and gamepad support.",
    category: "Emulator",
    badge: "Featured",
    emoji: "🔥",
    gradient: "from-rose-600/35 via-orange-600/20 to-emerald-600/25",
    accent: "text-rose-200 border-rose-500/40 bg-rose-500/15",
    controls: "Arrows / Z / X / Gamepad",
    modes: ["mGBA Core", "Local BPS Patch", "Save States"],
  },
  {
    id: "memory",
    path: "/memory",
    title: "Memory Flip",
    tagline: "3D card matching with combos & themes",
    description:
      "The original Grames classic rebuilt with 4 difficulty grids, 4 icon packs, combo streaks, star ratings, and speed timers.",
    category: "Memory",
    badge: "Upgraded",
    emoji: "🧠",
    gradient: "from-violet-600/30 via-indigo-600/20 to-fuchsia-600/20",
    accent: "text-violet-300 border-violet-500/40 bg-violet-500/15",
    controls: "Click / Tap",
    modes: ["Easy 3×2", "Normal 5×2", "Hard 4×4", "Expert 6×4"],
  },
  {
    id: "flaggame",
    path: "/flaggame",
    title: "Flag Blitz",
    tagline: "High-speed world flag identification",
    description:
      "Rebuilt from the ground up with 100+ crisp SVG flags, region filters, Blitz lives, Zen practice, and a 15-flag Speedrun.",
    category: "Geography",
    badge: "Upgraded",
    emoji: "🏁",
    gradient: "from-sky-600/30 via-blue-600/20 to-cyan-600/20",
    accent: "text-sky-300 border-sky-500/40 bg-sky-500/15",
    controls: "Click or Keys 1-4",
    modes: ["Blitz", "Zen", "Speedrun 15"],
  },
  {
    id: "country",
    path: "/country",
    title: "Country Silhouette",
    tagline: "Guess the nation from its real outline",
    description:
      "Straight from the original ideas.txt! Identify 50+ real geographic silhouettes with progressive continent, capital, and fact hints.",
    category: "Geography",
    badge: "From Ideas",
    emoji: "🗺️",
    gradient: "from-emerald-600/30 via-teal-600/20 to-cyan-600/20",
    accent: "text-emerald-300 border-emerald-500/40 bg-emerald-500/15",
    controls: "Choice or Type-to-Guess",
    modes: ["10-Round Challenge", "Endless", "Pro Type Mode"],
  },
  {
    id: "simon",
    path: "/simon",
    title: "Simon Pulse",
    tagline: "Neon synth pattern & audio memory",
    description:
      "Brought to life from ideas.txt with synthesized Web Audio harmonies, Turbo acceleration, and mind-bending Mirror mode.",
    category: "Memory",
    badge: "From Ideas",
    emoji: "🎵",
    gradient: "from-fuchsia-600/30 via-purple-600/20 to-pink-600/20",
    accent: "text-fuchsia-300 border-fuchsia-500/40 bg-fuchsia-500/15",
    controls: "Click or Q / W / A / S",
    modes: ["Classic", "Turbo", "Mirror"],
  },
  {
    id: "whogoesfirst",
    path: "/whogoesfirst",
    title: "Who Goes First",
    tagline: "Multi-touch & neon roster turn picker",
    description:
      "Settle board game night instantly. Drop fingers on the Touch Pad or spin the colorful Roster Wheel to pick a winner or full turn order.",
    category: "Party",
    badge: "From Ideas",
    emoji: "🎲",
    gradient: "from-amber-500/30 via-orange-600/20 to-rose-600/20",
    accent: "text-amber-300 border-amber-500/40 bg-amber-500/15",
    controls: "Multi-Touch / Click / Keys 1-8",
    modes: ["Touch Pad", "Roster Wheel", "Full Order"],
  },
  {
    id: "reflex",
    path: "/reflex",
    title: "Reflex Arena",
    tagline: "Millisecond reaction test & target sprint",
    description:
      "Measure your true reaction latency in 5-round Lightning mode or test raw aim speed in a 30-second neon Target Grid sprint.",
    category: "Speed",
    badge: "New 2027",
    emoji: "⚡",
    gradient: "from-cyan-500/30 via-blue-600/20 to-indigo-600/20",
    accent: "text-cyan-300 border-cyan-500/40 bg-cyan-500/15",
    controls: "Click / Spacebar",
    modes: ["Lightning Reflex", "30s Grid Rush"],
  },
  {
    id: "2048",
    path: "/2048",
    title: "Neon 2048",
    tagline: "Tactile sliding tiles with undo & endless",
    description:
      "A sleek 2027 take on the sliding-tile strategy classic with swipe & keyboard controls, harmonic merge audio, undo, and endless play.",
    category: "Strategy",
    badge: "New 2027",
    emoji: "💎",
    gradient: "from-indigo-600/30 via-violet-600/20 to-blue-600/20",
    accent: "text-indigo-300 border-indigo-500/40 bg-indigo-500/15",
    controls: "Arrows / WASD / Swipe",
    modes: ["Classic 2048", "Endless Mode"],
  },
];

export const CATEGORIES: GameCategory[] = [
  "All",
  "FPS",
  "Classics",
  "Emulator",
  "Memory",
  "Geography",
  "Speed",
  "Strategy",
  "Party",
];
