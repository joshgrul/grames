/**
 * Persistent IndexedDB save-state vault & mod config store for the GBA Homebrew Arcade.
 *
 * Shared between the React route and public/emulator-frame.html (same origin) so
 * states persist immediately on interval, tab hide, pagehide, cartridge switch,
 * or browser close, and auto-restore seamlessly when returning to the site.
 */

export type StateSlotId = "auto" | "1" | "2" | "3";

export interface EmulatorSavedState {
  key: string; // `${gameId}::${slot}`
  gameId: string;
  slot: StateSlotId;
  state: Uint8Array;
  savedAt: number;
  byteLength: number;
  speedAtSave?: number;
}

export interface EmulatorCheatEntry {
  id: string;
  name: string;
  code: string;
  enabled: boolean;
}

export interface EmulatorModSettings {
  speed: number; // 0.25, 0.5, 1, 1.5, 2, 3, 4, 8 (0 = unlimited)
  shader: EmulatorShaderId;
  lcdOverlay: boolean;
  volume: number; // 0..1
  muted: boolean;
  autoSaveEnabled: boolean;
  autoResumeEnabled: boolean;
}

export type EmulatorShaderId =
  | "disabled"
  | "crt-zfast"
  | "crt-easymode.glslp"
  | "crt-aperture.glslp"
  | "crt-geom.glslp"
  | "2xScaleHQ.glslp"
  | "4xScaleHQ.glslp";

export const EMU_STATE_DB_NAME = "grames_emulator_states_v1";
export const EMU_STATE_STORE_NAME = "states";

const LAST_GAME_KEY = "grames_homebrew_last_game_v1";
const MOD_SETTINGS_KEY = "grames_homebrew_mod_settings_v1";
const CHEATS_PREFIX = "grames_homebrew_cheats_v1_";

export const DEFAULT_MOD_SETTINGS: EmulatorModSettings = {
  speed: 1,
  shader: "disabled",
  lcdOverlay: false,
  volume: 0.7,
  muted: false,
  autoSaveEnabled: true,
  autoResumeEnabled: true,
};

export const SPEED_PRESETS: Array<{ label: string; value: number; hint: string }> = [
  { label: "0.25×", value: 0.25, hint: "Ultra Slow-Mo" },
  { label: "0.5×", value: 0.5, hint: "Half Speed" },
  { label: "1×", value: 1, hint: "Native 60 FPS" },
  { label: "1.5×", value: 1.5, hint: "Brisk" },
  { label: "2×", value: 2, hint: "Fast Forward" },
  { label: "3×", value: 3, hint: "Turbo" },
  { label: "4×", value: 4, hint: "Hyper" },
  { label: "MAX", value: 0, hint: "Uncapped Speed" },
];

export const SHADER_PRESETS: Array<{
  id: EmulatorShaderId;
  label: string;
  desc: string;
}> = [
  { id: "disabled", label: "Crisp Native", desc: "Raw sharp GBA pixels" },
  { id: "crt-zfast", label: "Scanlines", desc: "Lightweight retro scanlines" },
  { id: "crt-easymode.glslp", label: "CRT Classic", desc: "Balanced phosphor glow" },
  { id: "crt-aperture.glslp", label: "CRT Aperture", desc: "Trinitron-style grille" },
  { id: "crt-geom.glslp", label: "CRT Curved", desc: "Curved arcade monitor" },
  { id: "2xScaleHQ.glslp", label: "2× Smooth", desc: "Pixel-art edge smoothing" },
  { id: "4xScaleHQ.glslp", label: "4× Smooth", desc: "High-res HQ smoothing" },
];

export function makeStateKey(gameId: string, slot: StateSlotId): string {
  return `${gameId}::${slot}`;
}

/**
 * Pure helper mapping a desired speed multiplier to EmulatorJS fast-forward / slow-motion parameters.
 * - speed === 0 => uncapped fast-forward (ratio 0)
 * - speed > 1 => fast-forward with ratio = speed
 * - speed < 1 => slow-motion with divisor = 1 / speed
 * - speed === 1 => normal 1x speed
 */
export function resolveEmulatorSpeedMode(speed: number): {
  mode: "normal" | "fast-forward" | "slow-motion";
  ratio: number;
  label: string;
} {
  if (speed === 0) {
    return { mode: "fast-forward", ratio: 0, label: "MAX" };
  }
  const clamped = Math.max(0.2, Math.min(8, speed));
  if (Math.abs(clamped - 1) < 0.01) {
    return { mode: "normal", ratio: 1, label: "1×" };
  }
  if (clamped > 1) {
    const rounded = Math.round(clamped * 100) / 100;
    return { mode: "fast-forward", ratio: rounded, label: `${rounded}×` };
  }
  const divisor = Math.round((1 / clamped) * 100) / 100;
  const rounded = Math.round(clamped * 100) / 100;
  return { mode: "slow-motion", ratio: divisor, label: `${rounded}×` };
}

/**
 * Normalize raw cheat code text (GameShark / Action Replay / CodeBreaker / Raw RAM).
 * Strips whitespace noise while keeping multi-line codes intact for mGBA.
 */
export function normalizeCheatCode(raw: string): string {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, " ").toUpperCase())
    .filter(Boolean)
    .join("+");
}

function openStateDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(EMU_STATE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(EMU_STATE_STORE_NAME)) {
        const store = db.createObjectStore(EMU_STATE_STORE_NAME, {
          keyPath: "key",
        });
        store.createIndex("by_game", "gameId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error("Failed to open save-state database"));
  });
}

export async function saveEmulatorState(
  gameId: string,
  slot: StateSlotId,
  bytes: Uint8Array,
  speedAtSave?: number
): Promise<EmulatorSavedState> {
  const db = await openStateDb();
  const record: EmulatorSavedState = {
    key: makeStateKey(gameId, slot),
    gameId,
    slot,
    state: bytes.slice(),
    savedAt: Date.now(),
    byteLength: bytes.byteLength,
    speedAtSave,
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(EMU_STATE_STORE_NAME, "readwrite");
    tx.objectStore(EMU_STATE_STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return record;
}

export async function loadEmulatorState(
  gameId: string,
  slot: StateSlotId
): Promise<EmulatorSavedState | null> {
  try {
    const db = await openStateDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(EMU_STATE_STORE_NAME, "readonly");
      const req = tx
        .objectStore(EMU_STATE_STORE_NAME)
        .get(makeStateKey(gameId, slot));
      req.onsuccess = () => {
        const rec = req.result as EmulatorSavedState | undefined;
        if (!rec) {
          resolve(null);
          return;
        }
        // Handle both Uint8Array and ArrayBuffer deserializations safely
        const stateBytes =
          rec.state instanceof Uint8Array
            ? rec.state
            : new Uint8Array(rec.state as ArrayBuffer);
        resolve({ ...rec, state: stateBytes });
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function listAllSavedStateSummaries(): Promise<
  Array<Omit<EmulatorSavedState, "state">>
> {
  try {
    const db = await openStateDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(EMU_STATE_STORE_NAME, "readonly");
      const req = tx.objectStore(EMU_STATE_STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result as EmulatorSavedState[]) ?? [];
        resolve(
          rows
            .map(({ key, gameId, slot, savedAt, byteLength, speedAtSave }) => ({
              key,
              gameId,
              slot,
              savedAt,
              byteLength,
              speedAtSave,
            }))
            .sort((a, b) => b.savedAt - a.savedAt)
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteEmulatorState(
  gameId: string,
  slot: StateSlotId
): Promise<void> {
  try {
    const db = await openStateDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(EMU_STATE_STORE_NAME, "readwrite");
      tx.objectStore(EMU_STATE_STORE_NAME).delete(makeStateKey(gameId, slot));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cleanup errors
  }
}

export function getLastHomebrewGameId(fallbackId: string): string {
  if (typeof window === "undefined") return fallbackId;
  return window.localStorage.getItem(LAST_GAME_KEY) || fallbackId;
}

export function setLastHomebrewGameId(gameId: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LAST_GAME_KEY, gameId);
}

export function loadModSettings(): EmulatorModSettings {
  if (typeof window === "undefined") return { ...DEFAULT_MOD_SETTINGS };
  try {
    const raw = window.localStorage.getItem(MOD_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_MOD_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<EmulatorModSettings>;
    return {
      ...DEFAULT_MOD_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_MOD_SETTINGS };
  }
}

export function saveModSettings(settings: EmulatorModSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MOD_SETTINGS_KEY, JSON.stringify(settings));
}

export function loadCheatsForGame(gameId: string): EmulatorCheatEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${CHEATS_PREFIX}${gameId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EmulatorCheatEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveCheatsForGame(
  gameId: string,
  cheats: EmulatorCheatEntry[]
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    `${CHEATS_PREFIX}${gameId}`,
    JSON.stringify(cheats)
  );
}

export function formatRelativeTime(timestampMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}
