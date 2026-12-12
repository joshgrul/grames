import { shuffle } from "~/lib/memory-engine";

export interface PlayerSlot {
  id: string;
  name: string;
  color: string;
  glow: string;
}

export const PLAYER_PALETTE: Array<{ name: string; color: string; glow: string }> = [
  { name: "Neon Violet", color: "#8b5cf6", glow: "rgba(139, 92, 246, 0.7)" },
  { name: "Electric Blue", color: "#3b82f6", glow: "rgba(59, 130, 246, 0.7)" },
  { name: "Cyber Cyan", color: "#06b6d4", glow: "rgba(6, 182, 212, 0.7)" },
  { name: "Laser Emerald", color: "#10b981", glow: "rgba(16, 185, 129, 0.7)" },
  { name: "Solar Amber", color: "#f59e0b", glow: "rgba(245, 158, 11, 0.7)" },
  { name: "Hot Coral", color: "#f43f5e", glow: "rgba(244, 63, 94, 0.7)" },
  { name: "Plasma Pink", color: "#ec4899", glow: "rgba(236, 72, 153, 0.7)" },
  { name: "Lime Pulse", color: "#84cc16", glow: "rgba(132, 204, 22, 0.7)" },
];

export function createDefaultPlayers(count: number): PlayerSlot[] {
  const clamped = Math.max(2, Math.min(PLAYER_PALETTE.length, count));
  return Array.from({ length: clamped }, (_, i) => ({
    id: `player-${i + 1}`,
    name: `Player ${i + 1}`,
    color: PLAYER_PALETTE[i].color,
    glow: PLAYER_PALETTE[i].glow,
  }));
}

export function pickRandomWinner<T>(items: readonly T[], rng = Math.random): T {
  if (items.length === 0) {
    throw new Error("Cannot pick winner from an empty list");
  }
  return items[Math.floor(rng() * items.length)];
}

export function generateTurnOrder<T>(items: readonly T[], rng = Math.random): T[] {
  return shuffle(items, rng);
}
