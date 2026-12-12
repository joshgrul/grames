/**
 * Pure 3D first-person Aim Trainer math, camera projection, analytical ray-sphere
 * hit detection, drill definitions, target spawners, and rank scoring.
 */

export type AimDrillId =
  | "gridshot"
  | "sixshot"
  | "spidershot"
  | "strafetrack"
  | "targetswitch"
  | "headshotreflex";

export interface AimDrillMeta {
  id: AimDrillId;
  name: string;
  shortTag: string;
  category: "Clicking" | "Flicking" | "Tracking" | "Switching" | "Reflex";
  description: string;
  defaultDurationSec: number;
  isContinuousTrack: boolean;
  isMultiHp: boolean;
  targetRadius: number;
  targetCount: number;
  rankThresholds: {
    silver: number;
    gold: number;
    platinum: number;
    diamond: number;
    master: number;
    radiant: number;
  };
}

export const AIM_DRILLS: AimDrillMeta[] = [
  {
    id: "gridshot",
    name: "Gridshot Ultimate",
    shortTag: "Speed Clicking",
    category: "Clicking",
    description:
      "3 neon spheres live in the frontal arena. Click one and another instantly spawns. Build rhythm, speed, and 90%+ accuracy.",
    defaultDurationSec: 60,
    isContinuousTrack: false,
    isMultiHp: false,
    targetRadius: 1.05,
    targetCount: 3,
    rankThresholds: {
      silver: 22000,
      gold: 38000,
      platinum: 54000,
      diamond: 70000,
      master: 88000,
      radiant: 105000,
    },
  },
  {
    id: "sixshot",
    name: "Sixshot Precision",
    shortTag: "Micro-Adjust",
    category: "Clicking",
    description:
      "6 tiny headshot-sized orbs scattered across a wider FOV. Trains Valorant & CS2 first-bullet micro-corrections.",
    defaultDurationSec: 60,
    isContinuousTrack: false,
    isMultiHp: false,
    targetRadius: 0.44,
    targetCount: 6,
    rankThresholds: {
      silver: 18000,
      gold: 32000,
      platinum: 46000,
      diamond: 60000,
      master: 76000,
      radiant: 92000,
    },
  },
  {
    id: "spidershot",
    name: "Spidershot Flick",
    shortTag: "Center-Out Flick",
    category: "Flicking",
    description:
      "Alternates between a center anchor target and randomized wide-angle spawns. Builds snappy muscle-memory flick distance.",
    defaultDurationSec: 60,
    isContinuousTrack: false,
    isMultiHp: false,
    targetRadius: 0.78,
    targetCount: 1,
    rankThresholds: {
      silver: 20000,
      gold: 34000,
      platinum: 48000,
      diamond: 62000,
      master: 78000,
      radiant: 94000,
    },
  },
  {
    id: "strafetrack",
    name: "Strafe Track",
    shortTag: "Smooth Tracking",
    category: "Tracking",
    description:
      "Lock onto an evasively strafing 3D orb with unpredictable velocity shifts and subtle vertical bobbing. Hold LMB (or hover) to burn down score.",
    defaultDurationSec: 45,
    isContinuousTrack: true,
    isMultiHp: false,
    targetRadius: 0.92,
    targetCount: 1,
    rankThresholds: {
      silver: 15000,
      gold: 26000,
      platinum: 38000,
      diamond: 50000,
      master: 62000,
      radiant: 75000,
    },
  },
  {
    id: "targetswitch",
    name: "Target Switch",
    shortTag: "Flick + Track",
    category: "Switching",
    description:
      "4 moving armored orbs with mini health bars. Track each orb briefly while holding LMB to shatter it, then flick immediately to the next.",
    defaultDurationSec: 60,
    isContinuousTrack: false,
    isMultiHp: true,
    targetRadius: 0.85,
    targetCount: 4,
    rankThresholds: {
      silver: 18000,
      gold: 30000,
      platinum: 44000,
      diamond: 58000,
      master: 74000,
      radiant: 90000,
    },
  },
  {
    id: "headshotreflex",
    name: "Headshot Reflex",
    shortTag: "Timed Head-Level",
    category: "Reflex",
    description:
      "Targets pop along a realistic horizontal head-level plane and vanish after 1.05s. Rewards crisp crosshair placement and fast acquisition.",
    defaultDurationSec: 45,
    isContinuousTrack: false,
    isMultiHp: false,
    targetRadius: 0.56,
    targetCount: 1,
    rankThresholds: {
      silver: 16000,
      gold: 28000,
      platinum: 42000,
      diamond: 56000,
      master: 72000,
      radiant: 88000,
    },
  },
];

export function getDrillById(id: AimDrillId): AimDrillMeta {
  return AIM_DRILLS.find((d) => d.id === id) ?? AIM_DRILLS[0];
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraBasis {
  forward: Vec3;
  right: Vec3;
  up: Vec3;
}

export interface AimTarget {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  hp: number;
  maxHp: number;
  spawnedAt: number;
  expiresAt: number | null;
  isAnchor?: boolean;
  nextDirChangeAt?: number;
}

export interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number;
  visible: boolean;
}

export interface CrosshairConfig {
  style: "cross" | "dot" | "cross-dot" | "circle";
  color: string;
  size: number;
  thickness: number;
  gap: number;
  outline: boolean;
}

export const DEFAULT_CROSSHAIR: CrosshairConfig = {
  style: "cross-dot",
  color: "#22d3ee",
  size: 7,
  thickness: 2,
  gap: 3,
  outline: true,
};

export interface TargetTheme {
  id: "cyan" | "crimson" | "emerald" | "gold";
  label: string;
  core: string;
  mid: string;
  edge: string;
  glow: string;
}

export const TARGET_THEMES: TargetTheme[] = [
  {
    id: "cyan",
    label: "Neon Cyan",
    core: "#ecfeff",
    mid: "#22d3ee",
    edge: "#0284c7",
    glow: "rgba(34, 211, 238, 0.55)",
  },
  {
    id: "crimson",
    label: "Crimson Headshot",
    core: "#fff1f2",
    mid: "#fb7185",
    edge: "#e11d48",
    glow: "rgba(244, 63, 94, 0.55)",
  },
  {
    id: "emerald",
    label: "Emerald Pulse",
    core: "#ecfdf5",
    mid: "#34d399",
    edge: "#059669",
    glow: "rgba(16, 185, 129, 0.55)",
  },
  {
    id: "gold",
    label: "Solar Gold",
    core: "#fefce8",
    mid: "#facc15",
    edge: "#ea580c",
    glow: "rgba(250, 204, 21, 0.55)",
  },
];

export const MAX_PITCH_RAD = (84 * Math.PI) / 180;

export function clampPitch(pitchRad: number): number {
  return Math.max(-MAX_PITCH_RAD, Math.min(MAX_PITCH_RAD, pitchRad));
}

/**
 * Orthonormal right-handed camera basis for yaw (right positive) and pitch (up positive).
 */
export function getCameraBasis(yawRad: number, pitchRad: number): CameraBasis {
  const cy = Math.cos(yawRad);
  const sy = Math.sin(yawRad);
  const cp = Math.cos(pitchRad);
  const sp = Math.sin(pitchRad);

  return {
    forward: { x: cp * sy, y: sp, z: cp * cy },
    right: { x: cy, y: 0, z: -sy },
    up: { x: -sp * sy, y: cp, z: -sp * cy },
  };
}

export function getFocalLength(heightPx: number, verticalFovDeg: number): number {
  const safeFov = Math.max(25, Math.min(140, verticalFovDeg));
  const halfRad = ((safeFov * Math.PI) / 180) / 2;
  return (heightPx / 2) / Math.tan(halfRad);
}

export function projectPoint(
  point: Vec3,
  basis: CameraBasis,
  width: number,
  height: number,
  focalLength: number
): ProjectedPoint {
  const cx =
    point.x * basis.right.x + point.y * basis.right.y + point.z * basis.right.z;
  const cy = point.x * basis.up.x + point.y * basis.up.y + point.z * basis.up.z;
  const cz =
    point.x * basis.forward.x +
    point.y * basis.forward.y +
    point.z * basis.forward.z;

  if (cz <= 0.15) {
    return { sx: 0, sy: 0, depth: cz, visible: false };
  }

  return {
    sx: width / 2 + (cx / cz) * focalLength,
    sy: height / 2 - (cy / cz) * focalLength,
    depth: cz,
    visible: true,
  };
}

/**
 * Compute world-space unit ray passing through a given screen pixel (sx, sy).
 * For centered Pointer Lock FPS mode, pass (width / 2, height / 2) which yields `basis.forward`.
 */
export function screenPointToRay(
  sx: number,
  sy: number,
  width: number,
  height: number,
  focalLength: number,
  basis: CameraBasis
): Vec3 {
  const dx = (sx - width / 2) / focalLength;
  const dy = (height / 2 - sy) / focalLength;
  const dz = 1;
  const rx = dx * basis.right.x + dy * basis.up.x + dz * basis.forward.x;
  const ry = dx * basis.right.y + dy * basis.up.y + dz * basis.forward.y;
  const rz = dx * basis.right.z + dy * basis.up.z + dz * basis.forward.z;
  const len = Math.hypot(rx, ry, rz) || 1;
  return { x: rx / len, y: ry / len, z: rz / len };
}

/**
 * Analytical ray-sphere intersection from camera origin (0,0,0) along unit ray `dir`.
 * Returns the closest intersected target (and distance along ray) or null.
 */
export function raycastTargets(
  dir: Vec3,
  targets: readonly AimTarget[]
): { target: AimTarget; distance: number } | null {
  let best: { target: AimTarget; distance: number } | null = null;

  for (const t of targets) {
    const proj = t.x * dir.x + t.y * dir.y + t.z * dir.z;
    if (proj <= 0) continue;

    const lenSq = t.x * t.x + t.y * t.y + t.z * t.z;
    const perpSq = lenSq - proj * proj;
    const radiusSq = t.radius * t.radius;

    if (perpSq <= radiusSq) {
      const hitDist = Math.max(0.01, proj - Math.sqrt(Math.max(0, radiusSq - perpSq)));
      if (!best || hitDist < best.distance) {
        best = { target: t, distance: hitDist };
      }
    }
  }

  return best;
}

/**
 * Spawn a non-overlapping target suitable for the chosen drill.
 */
export function spawnTargetForDrill(
  drillId: AimDrillId,
  existing: readonly AimTarget[],
  nextId: number,
  nowMs: number,
  options?: { nextIsAnchor?: boolean; rng?: () => number }
): AimTarget {
  const rng = options?.rng ?? Math.random;
  const drill = getDrillById(drillId);
  const randRange = (min: number, max: number) => min + rng() * (max - min);

  if (drillId === "spidershot" && options?.nextIsAnchor) {
    return {
      id: nextId,
      x: 0,
      y: 0,
      z: 16,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: drill.targetRadius,
      hp: 100,
      maxHp: 100,
      spawnedAt: nowMs,
      expiresAt: null,
      isAnchor: true,
    };
  }

  if (drillId === "strafetrack") {
    const dir = rng() < 0.5 ? -1 : 1;
    return {
      id: nextId,
      x: 0,
      y: 0.2,
      z: 15.5,
      vx: dir * randRange(5.2, 7.6),
      vy: randRange(-1.1, 1.1),
      vz: 0,
      radius: drill.targetRadius,
      hp: 1000,
      maxHp: 1000,
      spawnedAt: nowMs,
      expiresAt: null,
      nextDirChangeAt: nowMs + randRange(650, 1450),
    };
  }

  const distance = 16;
  const bounds =
    drillId === "gridshot"
      ? { x: 4.8, y: 2.9 }
      : drillId === "sixshot"
        ? { x: 7.4, y: 3.6 }
        : drillId === "spidershot"
          ? { x: 7.6, y: 3.6 }
          : drillId === "headshotreflex"
            ? { x: 7.2, y: 0.75 }
            : { x: 7.2, y: 3.2 };

  let chosenX = 0;
  let chosenY = 0;
  let chosenZ = distance;

  for (let attempt = 0; attempt < 36; attempt += 1) {
    let x = randRange(-bounds.x, bounds.x);
    let y = randRange(-bounds.y, bounds.y);
    const z =
      drillId === "targetswitch"
        ? randRange(14.5, 19.5)
        : distance;

    // For Spidershot off-center spawns, enforce minimum flick angle away from center
    if (drillId === "spidershot" && Math.hypot(x, y) < 2.6) {
      const angle = rng() * Math.PI * 2;
      const dist = randRange(3.2, 6.8);
      x = Math.max(-bounds.x, Math.min(bounds.x, Math.cos(angle) * dist));
      y = Math.max(-bounds.y, Math.min(bounds.y, Math.sin(angle) * dist * 0.52));
    }

    const minSpacing = drill.targetRadius * 2.55;
    const overlaps = existing.some(
      (t) => Math.hypot(t.x - x, t.y - y, (t.z - z) * 0.4) < minSpacing
    );

    chosenX = x;
    chosenY = y;
    chosenZ = z;
    if (!overlaps) break;
  }

  const speedX =
    drillId === "targetswitch"
      ? (rng() < 0.5 ? -1 : 1) * randRange(2.4, 4.4)
      : 0;
  const speedY =
    drillId === "targetswitch" ? randRange(-0.9, 0.9) : 0;

  return {
    id: nextId,
    x: chosenX,
    y: chosenY,
    z: chosenZ,
    vx: speedX,
    vy: speedY,
    vz: 0,
    radius: drill.targetRadius,
    hp: drill.isMultiHp ? 100 : 1,
    maxHp: drill.isMultiHp ? 100 : 1,
    spawnedAt: nowMs,
    expiresAt: drillId === "headshotreflex" ? nowMs + 1080 : null,
    isAnchor: false,
    nextDirChangeAt:
      drillId === "targetswitch" ? nowMs + randRange(900, 1900) : undefined,
  };
}

export interface AimRank {
  tier: "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond" | "Master" | "Radiant";
  colorClass: string;
  badgeClass: string;
}

export function getAimRank(drillId: AimDrillId, score: number): AimRank {
  const { rankThresholds: t } = getDrillById(drillId);
  if (score >= t.radiant) {
    return {
      tier: "Radiant",
      colorClass: "text-amber-300",
      badgeClass: "border-amber-300/60 bg-amber-400/20 text-amber-200",
    };
  }
  if (score >= t.master) {
    return {
      tier: "Master",
      colorClass: "text-fuchsia-300",
      badgeClass: "border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200",
    };
  }
  if (score >= t.diamond) {
    return {
      tier: "Diamond",
      colorClass: "text-cyan-300",
      badgeClass: "border-cyan-400/50 bg-cyan-500/20 text-cyan-200",
    };
  }
  if (score >= t.platinum) {
    return {
      tier: "Platinum",
      colorClass: "text-emerald-300",
      badgeClass: "border-emerald-400/50 bg-emerald-500/20 text-emerald-200",
    };
  }
  if (score >= t.gold) {
    return {
      tier: "Gold",
      colorClass: "text-yellow-300",
      badgeClass: "border-yellow-400/50 bg-yellow-500/20 text-yellow-200",
    };
  }
  if (score >= t.silver) {
    return {
      tier: "Silver",
      colorClass: "text-slate-200",
      badgeClass: "border-slate-300/40 bg-slate-400/20 text-slate-200",
    };
  }
  return {
    tier: "Bronze",
    colorClass: "text-orange-300",
    badgeClass: "border-orange-400/40 bg-orange-500/20 text-orange-200",
  };
}
