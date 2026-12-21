/**
 * Typed localStorage persistence layer for player high scores, stats, and achievements.
 */

export type GameId =
  | "aim"
  | "sensitivity"
  | "homebrew"
  | "classics"
  | "comet-courier"
  | "frlg"
  | "memory"
  | "flaggame"
  | "country"
  | "simon"
  | "whogoesfirst"
  | "reflex"
  | "2048";

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  gameId?: GameId;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "aim_calibrated",
    title: "Locked & Loaded",
    description: "Complete a full drill in GRames Aim Trainer.",
    icon: "🎯",
    gameId: "aim",
  },
  {
    id: "aim_diamond",
    title: "Flick Machine",
    description: "Score 50,000+ points in any GRames Aim Trainer drill.",
    icon: "🔥",
    gameId: "aim",
  },
  {
    id: "sens_scientist",
    title: "Inches Per 360°",
    description: "Calculate and convert your FPS sensitivity in the Calculator.",
    icon: "📐",
    gameId: "sensitivity",
  },
  {
    id: "homebrew_collector",
    title: "Instant Cartridge",
    description: "Boot one of the 10 built-in GBA games in the Homebrew Arcade.",
    icon: "🕹️",
    gameId: "homebrew",
  },
  {
    id: "classics_time_traveler",
    title: "Computer Lab Legend",
    description: "Launch a built-in game from the Web Classics collection.",
    icon: "🖥️",
    gameId: "classics",
  },
  {
    id: "kanto_trainer",
    title: "Kanto Trainer",
    description: "Boot up a cartridge on the FRLG+ 1.5.1 handheld console.",
    icon: "🔥",
    gameId: "frlg",
  },
  {
    id: "first_game",
    title: "Quarter Inserted",
    description: "Complete your first game in the Grames 2027 arcade.",
    icon: "🕹️",
  },
  {
    id: "arcade_explorer",
    title: "Arcade Explorer",
    description: "Play at least 4 different games in Grames.",
    icon: "🧭",
  },
  {
    id: "memory_master",
    title: "Photographic Memory",
    description: "Win a Hard or Expert game of Memory Flip.",
    icon: "🧠",
    gameId: "memory",
  },
  {
    id: "flag_savant",
    title: "Flag Savant",
    description: "Reach a streak of 10 or more in Flag Blitz.",
    icon: "🚩",
    gameId: "flaggame",
  },
  {
    id: "cartographer",
    title: "Master Cartographer",
    description: "Score 800+ points in Country Silhouette.",
    icon: "🗺️",
    gameId: "country",
  },
  {
    id: "simon_pro",
    title: "Synth Virtuoso",
    description: "Reach Round 8 or higher in Simon Pulse.",
    icon: "🎵",
    gameId: "simon",
  },
  {
    id: "party_starter",
    title: "Party Starter",
    description: "Crown a winner in Who Goes First.",
    icon: "🎉",
    gameId: "whogoesfirst",
  },
  {
    id: "lightning_reflex",
    title: "Lightning Reflex",
    description: "Average under 240 ms across 5 rounds in Reflex Arena.",
    icon: "⚡",
    gameId: "reflex",
  },
  {
    id: "grid_sharpshooter",
    title: "Grid Sharpshooter",
    description: "Hit 25 or more targets in Reflex Grid Rush.",
    icon: "🎯",
    gameId: "reflex",
  },
  {
    id: "club_512",
    title: "Power Surge",
    description: "Reach the 512 tile or higher in Neon 2048.",
    icon: "💎",
    gameId: "2048",
  },
];

export interface PlayerStats {
  gamesPlayed: number;
  playedGames: GameId[];
  unlockedAchievements: string[];
  bests: {
    memoryBestMoves: Partial<Record<number, number>>;
    memoryBestTimeSec: Partial<Record<number, number>>;
    flagBestScore: number;
    flagBestStreak: number;
    countryBestScore: number;
    countryBestStreak: number;
    simonBestRound: Partial<Record<string, number>>;
    reflexBestAvgMs: number | null;
    reflexBestGridScore: number;
    game2048BestScore: number;
    game2048MaxTile: number;
    whoGoesFirstSpins: number;
    aimBestScoreByDrill: Partial<Record<string, number>>;
    aimBestAccuracy: number;
  };
}

const STORAGE_KEY = "grames_player_stats_v2";

export function createDefaultStats(): PlayerStats {
  return {
    gamesPlayed: 0,
    playedGames: [],
    unlockedAchievements: [],
    bests: {
      memoryBestMoves: {},
      memoryBestTimeSec: {},
      flagBestScore: 0,
      flagBestStreak: 0,
      countryBestScore: 0,
      countryBestStreak: 0,
      simonBestRound: {},
      reflexBestAvgMs: null,
      reflexBestGridScore: 0,
      game2048BestScore: 0,
      game2048MaxTile: 0,
      whoGoesFirstSpins: 0,
      aimBestScoreByDrill: {},
      aimBestAccuracy: 0,
    },
  };
}

type StatsListener = () => void;
type AchievementListener = (achievement: AchievementDef) => void;

const statsListeners = new Set<StatsListener>();
const achievementListeners = new Set<AchievementListener>();

export function loadStats(): PlayerStats {
  if (typeof window === "undefined") return createDefaultStats();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    const defaults = createDefaultStats();
    return {
      ...defaults,
      ...parsed,
      playedGames: Array.isArray(parsed.playedGames) ? parsed.playedGames : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      bests: {
        ...defaults.bests,
        ...(parsed.bests ?? {}),
      },
    };
  } catch {
    return createDefaultStats();
  }
}

export function saveStats(stats: PlayerStats): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  }
  statsListeners.forEach((fn) => fn());
}

export function subscribeStats(listener: StatsListener): () => void {
  statsListeners.add(listener);
  return () => statsListeners.delete(listener);
}

export function subscribeAchievements(
  listener: AchievementListener
): () => void {
  achievementListeners.add(listener);
  return () => achievementListeners.delete(listener);
}

export function resetStats(): void {
  saveStats(createDefaultStats());
}

export function unlockAchievement(
  stats: PlayerStats,
  id: string
): AchievementDef | null {
  if (stats.unlockedAchievements.includes(id)) return null;
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return null;
  stats.unlockedAchievements = [...stats.unlockedAchievements, id];
  achievementListeners.forEach((fn) => fn(def));
  return def;
}

export function recordGamePlay(
  gameId: GameId,
  updater?: (stats: PlayerStats) => void
): PlayerStats {
  const stats = loadStats();
  stats.gamesPlayed += 1;
  if (!stats.playedGames.includes(gameId)) {
    stats.playedGames = [...stats.playedGames, gameId];
  }

  updater?.(stats);

  if (gameId === "homebrew") {
    unlockAchievement(stats, "homebrew_collector");
  }
  if (gameId === "classics") {
    unlockAchievement(stats, "classics_time_traveler");
  }
  if (gameId === "frlg") {
    unlockAchievement(stats, "kanto_trainer");
  }
  unlockAchievement(stats, "first_game");
  if (stats.playedGames.length >= 4) {
    unlockAchievement(stats, "arcade_explorer");
  }

  saveStats(stats);
  return stats;
}

export function getBestSummaryForGame(
  stats: PlayerStats,
  gameId: GameId
): string | null {
  const { bests } = stats;
  switch (gameId) {
    case "aim": {
      const vals = Object.values(bests.aimBestScoreByDrill ?? {}).filter(
        (v): v is number => typeof v === "number" && v > 0
      );
      return vals.length > 0
        ? `Best: ${Math.max(...vals).toLocaleString()}`
        : null;
    }
    case "sensitivity":
      return stats.playedGames.includes("sensitivity") ? "Calibrated" : null;
    case "homebrew":
      return stats.playedGames.includes("homebrew") ? "10 ROMs ready" : null;
    case "classics":
      return stats.playedGames.includes("classics") ? "Computer Lab Legend" : null;
    case "frlg":
      return stats.playedGames.includes("frlg") ? "Console booted" : null;
    case "memory": {
      const vals = Object.values(bests.memoryBestMoves).filter(
        (v): v is number => typeof v === "number"
      );
      return vals.length > 0 ? `Best: ${Math.min(...vals)} moves` : null;
    }
    case "flaggame":
      return bests.flagBestScore > 0
        ? `Best: ${bests.flagBestScore} pts`
        : null;
    case "country":
      return bests.countryBestScore > 0
        ? `Best: ${bests.countryBestScore} pts`
        : null;
    case "simon": {
      const vals = Object.values(bests.simonBestRound).filter(
        (v): v is number => typeof v === "number"
      );
      return vals.length > 0 ? `Best: Round ${Math.max(...vals)}` : null;
    }
    case "whogoesfirst":
      return bests.whoGoesFirstSpins > 0
        ? `${bests.whoGoesFirstSpins} picks`
        : null;
    case "reflex":
      if (bests.reflexBestAvgMs !== null) {
        return `Best: ${bests.reflexBestAvgMs} ms`;
      }
      return bests.reflexBestGridScore > 0
        ? `Grid: ${bests.reflexBestGridScore}`
        : null;
    case "2048":
      return bests.game2048BestScore > 0
        ? `Best: ${bests.game2048BestScore.toLocaleString()}`
        : null;
    default:
      return null;
  }
}
