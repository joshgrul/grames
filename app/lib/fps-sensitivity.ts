/**
 * Deep FPS mouse sensitivity, inches/360, cm/360, FOV, Windows pointer scaling,
 * Raw Input, Monitor Distance Match (0% MDV), and mouse acceleration math engine.
 */

export type FovType = "h16_9" | "h4_3" | "vertical";
export type ScaleType = "linear" | "pubg-exponential";
export type ConversionMethod = "distance360" | "mdv0";
export type AccelMode = "off" | "windows-epp" | "rawaccel-linear";

export interface FpsGameProfile {
  id: string;
  name: string;
  shortName: string;
  engine: string;
  category: "Tactical" | "Hero / Arena" | "Battle Royale" | "Survival / Sandbox" | "Trainer";
  scaleType: ScaleType;
  /** Degrees of camera yaw per single mouse count at sensitivity 1.0 (for linear games). */
  yaw: number;
  fovType: FovType;
  defaultFov: number;
  minFov: number;
  maxFov: number;
  fovLocked?: boolean;
  defaultSens: number;
  sensStep: number;
  sensUnit?: string;
  rawInputDefault: boolean;
  rawInputForced?: boolean;
  proMedianCm360: number;
  proRangeCm360: [number, number];
  proMedianEdpi?: number;
  supportsCustomYaw?: boolean;
  supportsR6Multiplier?: boolean;
  notes: string;
}

export const R6_DEFAULT_MULTIPLIER = 0.02;
export const R6_PRO_KIXSTAR_MULTIPLIER = 0.00223;
const R6_BASE_YAW_PER_UNIT = (0.005 * 180) / Math.PI; // 0.2864788975654116 deg per unit-multiplier

export const FPS_GAMES: FpsGameProfile[] = [
  {
    id: "valorant",
    name: "VALORANT",
    shortName: "Valorant",
    engine: "Unreal Engine 4",
    category: "Tactical",
    scaleType: "linear",
    yaw: 0.07,
    fovType: "h16_9",
    defaultFov: 103,
    minFov: 103,
    maxFov: 103,
    fovLocked: true,
    defaultSens: 0.3,
    sensStep: 0.005,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 57,
    proRangeCm360: [40, 82],
    proMedianEdpi: 230,
    notes: "Locked 103° horizontal (16:9) FOV. Enable RawInputBuffer for 4K/8KHz polling mice.",
  },
  {
    id: "cs2",
    name: "Counter-Strike 2",
    shortName: "CS2",
    engine: "Source 2",
    category: "Tactical",
    scaleType: "linear",
    yaw: 0.022,
    fovType: "h4_3",
    defaultFov: 90,
    minFov: 90,
    maxFov: 90,
    fovLocked: true,
    defaultSens: 1.0,
    sensStep: 0.01,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 52,
    proRangeCm360: [37.5, 69.3],
    proMedianEdpi: 800,
    supportsCustomYaw: true,
    notes: "Camera FOV is locked at 90° 4:3 Hor+ (106.26° on 16:9). Raw input is always active in CS2. 0% MDV AWP zoom ratio: 0.818933.",
  },
  {
    id: "overwatch2",
    name: "Overwatch 2",
    shortName: "Overwatch 2",
    engine: "Blizzard Engine",
    category: "Hero / Arena",
    scaleType: "linear",
    yaw: 0.0066,
    fovType: "h16_9",
    defaultFov: 103,
    minFov: 80,
    maxFov: 103,
    defaultSens: 4.0,
    sensStep: 0.05,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 33,
    proRangeCm360: [28, 41],
    proMedianEdpi: 4000,
    notes: "0.0066° yaw scale (same as Call of Duty). Enable High Precision Mouse Input; 0% MDV Widow/Ana scoped sens is 37.89%.",
  },
  {
    id: "apex",
    name: "Apex Legends",
    shortName: "Apex",
    engine: "Modified Source",
    category: "Battle Royale",
    scaleType: "linear",
    yaw: 0.022,
    fovType: "h4_3",
    defaultFov: 110,
    minFov: 70,
    maxFov: 110,
    defaultSens: 1.35,
    sensStep: 0.05,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 38,
    proRangeCm360: [32, 43],
    proMedianEdpi: 1080,
    supportsCustomYaw: true,
    notes: "Uses 0.022° Source yaw (identical scale to CS2). Slider 110 on 4:3 base outputs ~123.3° horizontal on 16:9.",
  },
  {
    id: "cod",
    name: "Call of Duty (Warzone / BO6)",
    shortName: "CoD / Warzone",
    engine: "IW Engine",
    category: "Battle Royale",
    scaleType: "linear",
    yaw: 0.0066,
    fovType: "h16_9",
    defaultFov: 120,
    minFov: 60,
    maxFov: 120,
    defaultSens: 4.5,
    sensStep: 0.05,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 34,
    proRangeCm360: [26, 44],
    proMedianEdpi: 4000,
    notes: "Shares Overwatch 2's 0.0066° yaw. Set ADS Sens Type to Relative with Monitor Distance Coefficient 0.00 for 0% MDV.",
  },
  {
    id: "fortnite",
    name: "Fortnite",
    shortName: "Fortnite",
    engine: "Unreal Engine 5",
    category: "Battle Royale",
    scaleType: "linear",
    yaw: 1 / 180, // 0.0055555556 deg/count per 1% X/Y slider
    fovType: "h16_9",
    defaultFov: 80,
    minFov: 80,
    maxFov: 80,
    fovLocked: true,
    defaultSens: 6.0,
    sensStep: 0.1,
    sensUnit: "%",
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 28,
    proRangeCm360: [20, 40],
    notes: "Sensitivity is an X/Y percentage slider (1% = 0.005556°/count). 80° horizontal third-person camera.",
  },
  {
    id: "r6siege",
    name: "Rainbow Six Siege",
    shortName: "R6 Siege",
    engine: "AnvilNext",
    category: "Tactical",
    scaleType: "linear",
    yaw: R6_DEFAULT_MULTIPLIER * R6_BASE_YAW_PER_UNIT, // 0.005729578
    fovType: "vertical",
    defaultFov: 84,
    minFov: 60,
    maxFov: 90,
    defaultSens: 5,
    sensStep: 1,
    rawInputDefault: true,
    rawInputForced: false,
    proMedianCm360: 38,
    proRangeCm360: [28, 55],
    supportsR6Multiplier: true,
    notes: "Uses vertical FOV. Default MouseSensitivityMultiplierUnit is 0.02; switch to 0.00223 (Kixstar) in GameSettings.ini for finer 1-100 control.",
  },
  {
    id: "marvelrivals",
    name: "Marvel Rivals",
    shortName: "Marvel Rivals",
    engine: "Unreal Engine 5",
    category: "Hero / Arena",
    scaleType: "linear",
    yaw: 0.0175,
    fovType: "h16_9",
    defaultFov: 90,
    minFov: 90,
    maxFov: 90,
    fovLocked: true,
    defaultSens: 1.5,
    sensStep: 0.05,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 33,
    proRangeCm360: [24, 44],
    notes: "0.0175° yaw (exact 4.0× Valorant sensitivity ratio). Third-person 90° horizontal FOV.",
  },
  {
    id: "thefinals",
    name: "THE FINALS",
    shortName: "THE FINALS",
    engine: "Unreal Engine 5",
    category: "Hero / Arena",
    scaleType: "linear",
    yaw: 0.001,
    fovType: "vertical",
    defaultFov: 71,
    minFov: 71,
    maxFov: 100,
    defaultSens: 35,
    sensStep: 1,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 34,
    proRangeCm360: [25, 45],
    notes: "Uses vertical FOV slider (71–100) and a fine 0.001° yaw per slider step.",
  },
  {
    id: "pubg",
    name: "PUBG: Battlegrounds",
    shortName: "PUBG",
    engine: "Unreal Engine 4",
    category: "Battle Royale",
    scaleType: "pubg-exponential",
    yaw: 0.005, // base factor for 0.005 * 10^(sens / 50)
    fovType: "h16_9",
    defaultFov: 103,
    minFov: 80,
    maxFov: 103,
    defaultSens: 35,
    sensStep: 1,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 42,
    proRangeCm360: [30, 56],
    notes: "Non-linear exponential slider: deg/count = 0.005 × 10^(sens / 50). Every +15 slider points roughly doubles turn speed.",
  },
  {
    id: "quake",
    name: "Quake Live / Champions",
    shortName: "Quake",
    engine: "id Tech",
    category: "Hero / Arena",
    scaleType: "linear",
    yaw: 0.022,
    fovType: "h16_9",
    defaultFov: 115,
    minFov: 80,
    maxFov: 130,
    defaultSens: 1.8,
    sensStep: 0.05,
    rawInputDefault: true,
    rawInputForced: false,
    proMedianCm360: 28,
    proRangeCm360: [20, 38],
    supportsCustomYaw: true,
    notes: "The classic 0.022° m_yaw standard that Source, CS2, and Apex inherited.",
  },
  {
    id: "tf2",
    name: "Team Fortress 2",
    shortName: "TF2",
    engine: "Source Engine",
    category: "Hero / Arena",
    scaleType: "linear",
    yaw: 0.022,
    fovType: "h4_3",
    defaultFov: 90,
    minFov: 75,
    maxFov: 90,
    defaultSens: 1.6,
    sensStep: 0.05,
    rawInputDefault: true,
    rawInputForced: false,
    proMedianCm360: 30,
    proRangeCm360: [22, 42],
    supportsCustomYaw: true,
    notes: "Set m_rawinput 1 and fov_desired 90 in console (outputs 106.26° on 16:9).",
  },
  {
    id: "halo",
    name: "Halo Infinite",
    shortName: "Halo Infinite",
    engine: "Slipspace",
    category: "Hero / Arena",
    scaleType: "linear",
    yaw: 0.0225,
    fovType: "h16_9",
    defaultFov: 105,
    minFov: 78,
    maxFov: 120,
    defaultSens: 1.4,
    sensStep: 0.05,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 35,
    proRangeCm360: [26, 46],
    notes: "Measured at default Mouse Sensitivity Horizontal Scale = 1.0.",
  },
  {
    id: "destiny2",
    name: "Destiny 2",
    shortName: "Destiny 2",
    engine: "Tiger Engine",
    category: "Hero / Arena",
    scaleType: "linear",
    yaw: 0.0066,
    fovType: "h16_9",
    defaultFov: 105,
    minFov: 55,
    maxFov: 105,
    defaultSens: 5,
    sensStep: 1,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 35,
    proRangeCm360: [25, 48],
    notes: "Uses integer sensitivity steps on the 0.0066° yaw scale (same as Overwatch 2 & CoD).",
  },
  {
    id: "rust",
    name: "Rust",
    shortName: "Rust",
    engine: "Unity",
    category: "Survival / Sandbox",
    scaleType: "linear",
    yaw: 0.1125,
    fovType: "vertical",
    defaultFov: 90,
    minFov: 70,
    maxFov: 90,
    defaultSens: 0.25,
    sensStep: 0.01,
    rawInputDefault: true,
    rawInputForced: true,
    proMedianCm360: 40,
    proRangeCm360: [28, 56],
    notes: "Uses vertical FOV (70–90) and a high 0.1125° yaw factor.",
  },
  {
    id: "bf2042",
    name: "Battlefield 2042",
    shortName: "Battlefield 2042",
    engine: "Frostbite",
    category: "Hero / Arena",
    scaleType: "linear",
    yaw: 0.002222,
    fovType: "vertical",
    defaultFov: 74,
    minFov: 50,
    maxFov: 105,
    defaultSens: 15,
    sensStep: 0.5,
    rawInputDefault: true,
    rawInputForced: false,
    proMedianCm360: 36,
    proRangeCm360: [25, 48],
    notes: "Vertical FOV slider (74° vFOV ≈ 106.5° on 16:9). Enable Raw Mouse Input and Uniform Soldier Aiming.",
  },
];

export interface WindowsSpeedNotch {
  notch: number;
  win11Value: number;
  multiplier: number;
  label: string;
}

export const WINDOWS_POINTER_SPEEDS: WindowsSpeedNotch[] = [
  { notch: 1, win11Value: 1, multiplier: 0.0625, label: "1/11 (0.0625×)" },
  { notch: 2, win11Value: 2, multiplier: 0.125, label: "2/11 (0.125×)" },
  { notch: 3, win11Value: 4, multiplier: 0.25, label: "3/11 (0.25×)" },
  { notch: 4, win11Value: 6, multiplier: 0.5, label: "4/11 (0.5×)" },
  { notch: 5, win11Value: 8, multiplier: 0.75, label: "5/11 (0.75×)" },
  { notch: 6, win11Value: 10, multiplier: 1.0, label: "6/11 (1.0× Neutral)" },
  { notch: 7, win11Value: 12, multiplier: 1.5, label: "7/11 (1.5×)" },
  { notch: 8, win11Value: 14, multiplier: 2.0, label: "8/11 (2.0×)" },
  { notch: 9, win11Value: 16, multiplier: 2.5, label: "9/11 (2.5×)" },
  { notch: 10, win11Value: 18, multiplier: 3.0, label: "10/11 (3.0×)" },
  { notch: 11, win11Value: 20, multiplier: 3.5, label: "11/11 (3.5×)" },
];

export interface AspectRatioOption {
  id: string;
  label: string;
  ratio: number;
}

export const ASPECT_RATIOS: AspectRatioOption[] = [
  { id: "16:9", label: "16:9 (Widescreen)", ratio: 16 / 9 },
  { id: "16:10", label: "16:10", ratio: 16 / 10 },
  { id: "4:3", label: "4:3 (Classic / Stretched)", ratio: 4 / 3 },
  { id: "21:9", label: "21:9 (Ultrawide)", ratio: 21 / 9 },
];

export function getGameById(id: string): FpsGameProfile {
  return FPS_GAMES.find((g) => g.id === id) ?? FPS_GAMES[0];
}

export function getWindowsSpeedMultiplier(
  notch: number,
  rawInput: boolean
): number {
  if (rawInput) return 1.0;
  const clamped = Math.max(1, Math.min(11, Math.round(notch)));
  return WINDOWS_POINTER_SPEEDS[clamped - 1]?.multiplier ?? 1.0;
}

export function getEffectiveGameYaw(
  game: FpsGameProfile,
  options?: { customYaw?: number; r6Multiplier?: number }
): number {
  if (game.supportsR6Multiplier && options?.r6Multiplier && options.r6Multiplier > 0) {
    return options.r6Multiplier * R6_BASE_YAW_PER_UNIT;
  }
  if (game.supportsCustomYaw && options?.customYaw && options.customYaw > 0) {
    return options.customYaw;
  }
  return game.yaw;
}

/**
 * Degrees of in-game camera rotation per single raw mouse count.
 */
export function getDegreesPerCount(
  game: FpsGameProfile,
  sensitivity: number,
  options?: {
    rawInput?: boolean;
    windowsNotch?: number;
    customYaw?: number;
    r6Multiplier?: number;
  }
): number {
  const safeSens = Math.max(0.0001, sensitivity);
  const rawInput = options?.rawInput ?? true;
  const osMult = getWindowsSpeedMultiplier(options?.windowsNotch ?? 6, rawInput);

  if (game.scaleType === "pubg-exponential") {
    return 0.005 * Math.pow(10, safeSens / 50) * osMult;
  }

  const yaw = getEffectiveGameYaw(game, options);
  return safeSens * yaw * osMult;
}

/**
 * Inverse of getDegreesPerCount: returns the in-game sensitivity required
 * to achieve a desired degrees-per-count value.
 */
export function getSensitivityFromDegreesPerCount(
  game: FpsGameProfile,
  degreesPerCount: number,
  options?: {
    rawInput?: boolean;
    windowsNotch?: number;
    customYaw?: number;
    r6Multiplier?: number;
  }
): number {
  const safeDeg = Math.max(1e-7, degreesPerCount);
  const rawInput = options?.rawInput ?? true;
  const osMult = getWindowsSpeedMultiplier(options?.windowsNotch ?? 6, rawInput);
  const rawDeg = safeDeg / osMult;

  if (game.scaleType === "pubg-exponential") {
    const val = 50 * Math.log10(rawDeg / 0.005);
    return Math.max(1, Math.min(100, val));
  }

  const yaw = getEffectiveGameYaw(game, options);
  return rawDeg / yaw;
}

/** Convert any game's native FOV setting to true Vertical FOV in degrees. */
export function nativeFovToVerticalDeg(fovDeg: number, fovType: FovType): number {
  const safe = Math.max(20, Math.min(165, fovDeg));
  const rad = (safe * Math.PI) / 180;
  if (fovType === "vertical") return safe;
  const baseAspect = fovType === "h4_3" ? 4 / 3 : 16 / 9;
  const vRad = 2 * Math.atan(Math.tan(rad / 2) / baseAspect);
  return (vRad * 180) / Math.PI;
}

/** Convert Vertical FOV (degrees) to actual Horizontal FOV on a given monitor aspect ratio. */
export function verticalToHorizontalDeg(
  vFovDeg: number,
  aspectRatio: number
): number {
  const vRad = (vFovDeg * Math.PI) / 180;
  const hRad = 2 * Math.atan(Math.tan(vRad / 2) * aspectRatio);
  return (hRad * 180) / Math.PI;
}

/**
 * Compute focal-length (0% Monitor Distance Vertical) scaling factor between two vertical FOVs.
 * Multiplying degPerCount by this factor preserves identical screen velocity at the crosshair.
 */
export function computeMdv0Scale(
  sourceVerticalFovDeg: number,
  targetVerticalFovDeg: number
): number {
  const srcTan = Math.tan(((sourceVerticalFovDeg * Math.PI) / 180) / 2);
  const tgtTan = Math.tan(((targetVerticalFovDeg * Math.PI) / 180) / 2);
  if (srcTan <= 0) return 1;
  return tgtTan / srcTan;
}

export interface SensitivityInput {
  gameId: string;
  dpi: number;
  sensitivity: number;
  rawInput: boolean;
  windowsNotch: number;
  customYaw?: number;
  r6Multiplier?: number;
  fov?: number;
  aspectRatio?: number;
  horizontalResolution?: number;
}

export interface SensitivityMetrics {
  game: FpsGameProfile;
  dpi: number;
  sensitivity: number;
  osMultiplier: number;
  effectiveYaw: number;
  degreesPerCount: number;
  countsPer360: number;
  inchesPer360: number;
  cmPer360: number;
  inchesPer180: number;
  cmPer180: number;
  edpi: number;
  degreesPerInch: number;
  degreesPerCm: number;
  verticalFovDeg: number;
  horizontalFovDeg: number;
  degPerPixelAtRes: number;
  pixelSkipRatio: number;
  pixelSkipWarning: boolean;
  aimStyle: {
    label: string;
    detail: string;
    tone: "cyan" | "emerald" | "violet" | "amber" | "rose";
  };
}

export function classifyAimStyle(cmPer360: number): SensitivityMetrics["aimStyle"] {
  if (cmPer360 >= 65) {
    return {
      label: "Ultra-Low Arm Aim",
      detail: "Maximum micro-precision; requires an XL/Deskmat pad for 180° turns.",
      tone: "cyan",
    };
  }
  if (cmPer360 >= 42) {
    return {
      label: "Tactical Precision (Arm)",
      detail: "Sweet spot for CS2 & Valorant pros; crisp crosshair placement.",
      tone: "emerald",
    };
  }
  if (cmPer360 >= 28) {
    return {
      label: "Hybrid Balanced (Arm + Wrist)",
      detail: "Versatile all-rounder favored in Apex, Overwatch 2, CoD, and R6.",
      tone: "violet",
    };
  }
  if (cmPer360 >= 18) {
    return {
      label: "Fast Wrist Aim",
      detail: "Snappy 180° turns and fast tracking; demands steady fine motor control.",
      tone: "amber",
    };
  }
  return {
    label: "Ultra-High Twitch",
    detail: "Very short swipe distance; high risk of over-flicking on small targets.",
    tone: "rose",
  };
}

export function calculateSensitivityMetrics(
  input: SensitivityInput
): SensitivityMetrics {
  const game = getGameById(input.gameId);
  const dpi = Math.max(50, Math.min(30000, input.dpi));
  const sens = Math.max(0.0001, input.sensitivity);
  const effectiveRaw = game.rawInputForced ? true : input.rawInput;
  const osMultiplier = getWindowsSpeedMultiplier(input.windowsNotch, effectiveRaw);
  const effectiveYaw = getEffectiveGameYaw(game, {
    customYaw: input.customYaw,
    r6Multiplier: input.r6Multiplier,
  });

  const degreesPerCount = getDegreesPerCount(game, sens, {
    rawInput: effectiveRaw,
    windowsNotch: input.windowsNotch,
    customYaw: input.customYaw,
    r6Multiplier: input.r6Multiplier,
  });

  const countsPer360 = 360 / degreesPerCount;
  const inchesPer360 = countsPer360 / dpi;
  const cmPer360 = inchesPer360 * 2.54;
  const inchesPer180 = inchesPer360 / 2;
  const cmPer180 = cmPer360 / 2;
  const degreesPerInch = dpi * degreesPerCount;
  const degreesPerCm = degreesPerInch / 2.54;
  const edpi = dpi * sens * osMultiplier;

  const nativeFov = input.fov ?? game.defaultFov;
  const aspectRatio = input.aspectRatio ?? 16 / 9;
  const horizontalResolution = input.horizontalResolution ?? 1920;
  const verticalFovDeg = nativeFovToVerticalDeg(nativeFov, game.fovType);
  const horizontalFovDeg = verticalToHorizontalDeg(verticalFovDeg, aspectRatio);
  const degPerPixelAtRes = horizontalFovDeg / horizontalResolution;
  const pixelSkipRatio = degreesPerCount / degPerPixelAtRes;
  const pixelSkipWarning = pixelSkipRatio > 1.05;

  return {
    game,
    dpi,
    sensitivity: sens,
    osMultiplier,
    effectiveYaw,
    degreesPerCount,
    countsPer360,
    inchesPer360,
    cmPer360,
    inchesPer180,
    cmPer180,
    edpi,
    degreesPerInch,
    degreesPerCm,
    verticalFovDeg,
    horizontalFovDeg,
    degPerPixelAtRes,
    pixelSkipRatio,
    pixelSkipWarning,
    aimStyle: classifyAimStyle(cmPer360),
  };
}

export interface ConvertedGameResult {
  game: FpsGameProfile;
  sensitivity: number;
  inchesPer360: number;
  cmPer360: number;
  edpi: number;
  verticalFovDeg: number;
  horizontalFovDeg: number;
  mdv0Factor: number;
}

/**
 * Convert a source sensitivity setup into a target game using either
 * 360° physical distance matching or 0% Monitor Distance (focal length) matching.
 */
export function convertSensitivity(
  source: SensitivityMetrics,
  targetGameId: string,
  options?: {
    targetDpi?: number;
    targetFov?: number;
    aspectRatio?: number;
    method?: ConversionMethod;
    targetRawInput?: boolean;
    targetWindowsNotch?: number;
    targetR6Multiplier?: number;
    targetCustomYaw?: number;
  }
): ConvertedGameResult {
  const targetGame = getGameById(targetGameId);
  const targetDpi = Math.max(50, Math.min(30000, options?.targetDpi ?? source.dpi));
  const aspectRatio = options?.aspectRatio ?? 16 / 9;
  const targetFov = options?.targetFov ?? targetGame.defaultFov;
  const targetVFov = nativeFovToVerticalDeg(targetFov, targetGame.fovType);
  const targetHFov = verticalToHorizontalDeg(targetVFov, aspectRatio);
  const mdv0Factor = computeMdv0Scale(source.verticalFovDeg, targetVFov);
  const method = options?.method ?? "distance360";

  // Match physical deg/inch across DPIs, optionally scaled by 0% MDV
  const targetDegreesPerInch =
    source.degreesPerInch * (method === "mdv0" ? mdv0Factor : 1);
  const targetDegreesPerCount = targetDegreesPerInch / targetDpi;

  const targetRaw = targetGame.rawInputForced
    ? true
    : (options?.targetRawInput ?? true);
  const targetNotch = options?.targetWindowsNotch ?? 6;
  const targetOsMult = getWindowsSpeedMultiplier(targetNotch, targetRaw);

  const sensitivity = getSensitivityFromDegreesPerCount(
    targetGame,
    targetDegreesPerCount,
    {
      rawInput: targetRaw,
      windowsNotch: targetNotch,
      customYaw: options?.targetCustomYaw,
      r6Multiplier: options?.targetR6Multiplier,
    }
  );

  const actualDegPerCount = getDegreesPerCount(targetGame, sensitivity, {
    rawInput: targetRaw,
    windowsNotch: targetNotch,
    customYaw: options?.targetCustomYaw,
    r6Multiplier: options?.targetR6Multiplier,
  });

  const inchesPer360 = 360 / (targetDpi * actualDegPerCount);
  const cmPer360 = inchesPer360 * 2.54;
  const edpi = targetDpi * sensitivity * targetOsMult;

  return {
    game: targetGame,
    sensitivity,
    inchesPer360,
    cmPer360,
    edpi,
    verticalFovDeg: targetVFov,
    horizontalFovDeg: targetHFov,
    mdv0Factor,
  };
}

/**
 * Reverse calculator: given a desired physical inches/360° (or cm/360°),
 * compute the exact in-game sensitivity required for a given game & DPI.
 */
export function sensitivityForInches360(
  gameId: string,
  dpi: number,
  targetInchesPer360: number,
  options?: {
    rawInput?: boolean;
    windowsNotch?: number;
    customYaw?: number;
    r6Multiplier?: number;
  }
): number {
  const game = getGameById(gameId);
  const safeDpi = Math.max(50, dpi);
  const safeInches = Math.max(0.5, targetInchesPer360);
  const degPerCount = 360 / (safeDpi * safeInches);
  const effectiveRaw = game.rawInputForced ? true : (options?.rawInput ?? true);
  return getSensitivityFromDegreesPerCount(game, degPerCount, {
    ...options,
    rawInput: effectiveRaw,
  });
}

export interface AccelConfig {
  mode: AccelMode;
  /** Linear slope added per inch/sec of hand velocity (for rawaccel-linear). */
  linearSlope: number;
  /** Deadzone hand speed in inches/sec before accel kicks in. */
  offsetInPerSec: number;
  /** Maximum sensitivity multiplier cap. */
  capMultiplier: number;
}

export const DEFAULT_ACCEL_CONFIG: AccelConfig = {
  mode: "off",
  linearSlope: 0.035,
  offsetInPerSec: 4,
  capMultiplier: 1.85,
};

/**
 * Evaluates effective sensitivity multiplier at a physical hand swipe velocity (inches/sec).
 * When Raw Input is ON, Windows EPP is bypassed (returns 1.0), whereas driver-level RawAccel still applies.
 */
export function evaluateAccelMultiplier(
  speedInPerSec: number,
  config: AccelConfig,
  rawInput: boolean
): number {
  const v = Math.max(0, speedInPerSec);
  if (config.mode === "off") return 1.0;

  if (config.mode === "windows-epp") {
    if (rawInput) return 1.0;
    // Smooth approximation of Windows SmoothMouseX/Y ballistic transfer curve
    // Slow micro-aim decelerates (~0.55x), mid speed crosses ~1.0x, fast flicks climb ~2.1x
    if (v <= 2) return 0.55 + (v / 2) * 0.15;
    if (v <= 8) return 0.7 + ((v - 2) / 6) * 0.42;
    if (v <= 20) return 1.12 + ((v - 8) / 12) * 0.63;
    return Math.min(2.35, 1.75 + ((v - 20) / 25) * 0.55);
  }

  // Driver-level RawAccel Linear curve (operates below WM_INPUT so applies even with Raw Input ON)
  const excess = Math.max(0, v - Math.max(0, config.offsetInPerSec));
  const rawMult = 1 + excess * Math.max(0, config.linearSlope);
  return Math.min(Math.max(1, config.capMultiplier), rawMult);
}

export interface AccelCurvePoint {
  speedInPerSec: number;
  multiplier: number;
  effectiveInches360: number;
  effectiveCm360: number;
}

export function buildAccelCurveSamples(
  baseInchesPer360: number,
  config: AccelConfig,
  rawInput: boolean
): AccelCurvePoint[] {
  const speeds = [0, 2, 5, 8, 12, 16, 20, 26, 32, 40];
  return speeds.map((speedInPerSec) => {
    const multiplier = evaluateAccelMultiplier(speedInPerSec, config, rawInput);
    const effectiveInches360 = baseInchesPer360 / multiplier;
    return {
      speedInPerSec,
      multiplier,
      effectiveInches360,
      effectiveCm360: effectiveInches360 * 2.54,
    };
  });
}

/** Shared localStorage bridge between Sensitivity Calculator and GRames Aim Trainer. */
export interface SharedFpsProfile {
  gameId: string;
  dpi: number;
  sensitivity: number;
  fov: number;
  rawInput: boolean;
  windowsNotch: number;
  customYaw: number;
  r6Multiplier: number;
  accelMode: AccelMode;
  accelSlope: number;
  accelOffset: number;
  accelCap: number;
}

const FPS_PROFILE_KEY = "grames_fps_profile_v1";

export function createDefaultFpsProfile(): SharedFpsProfile {
  return {
    gameId: "valorant",
    dpi: 800,
    sensitivity: 0.35,
    fov: 103,
    rawInput: true,
    windowsNotch: 6,
    customYaw: 0.022,
    r6Multiplier: R6_DEFAULT_MULTIPLIER,
    accelMode: "off",
    accelSlope: 0.035,
    accelOffset: 4,
    accelCap: 1.85,
  };
}

export function loadSharedFpsProfile(): SharedFpsProfile {
  if (typeof window === "undefined") return createDefaultFpsProfile();
  try {
    const raw = window.localStorage.getItem(FPS_PROFILE_KEY);
    if (!raw) return createDefaultFpsProfile();
    const parsed = JSON.parse(raw) as Partial<SharedFpsProfile>;
    return { ...createDefaultFpsProfile(), ...parsed };
  } catch {
    return createDefaultFpsProfile();
  }
}

export function saveSharedFpsProfile(profile: SharedFpsProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FPS_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatSensNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  if (value >= 100) return value.toFixed(1);
  if (value >= 10) return value.toFixed(2);
  if (value >= 1) return value.toFixed(3);
  return value.toFixed(4);
}
