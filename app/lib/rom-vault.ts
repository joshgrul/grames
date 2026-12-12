/**
 * Local IndexedDB cartridge vault so players only supply/patch their GBA ROM once.
 * Supports multi-cartridge storage and an optional Auto-Play on open preference.
 * ROM bytes never leave the user's browser.
 */

export interface StoredCartridge {
  id: string;
  name: string;
  crc32: string;
  isFrlgPlus: boolean;
  savedAt: number;
  bytes: ArrayBuffer;
}

const DB_NAME = "grames_gba_vault_v1";
const STORE_NAME = "cartridges";
const ACTIVE_KEY = "frlg_featured";
const AUTO_BOOT_KEY = "grames_gba_autoboot_v1";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

export function getAutoBootPref(): boolean {
  if (typeof window === "undefined") return true;
  const raw = window.localStorage.getItem(AUTO_BOOT_KEY);
  return raw === null ? true : raw === "true";
}

export function setAutoBootPref(enabled: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(AUTO_BOOT_KEY, String(enabled));
}

export async function loadStoredCartridge(): Promise<StoredCartridge | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY);
      req.onsuccess = () => resolve((req.result as StoredCartridge) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function listStoredCartridges(): Promise<StoredCartridge[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const all = (req.result as StoredCartridge[]) ?? [];
        resolve(all.sort((a, b) => b.savedAt - a.savedAt));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveStoredCartridge(
  cartridge: Omit<StoredCartridge, "id">
): Promise<void> {
  const db = await openDb();
  const slotId = `cart_${cartridge.crc32}`;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put({ ...cartridge, id: ACTIVE_KEY });
    store.put({ ...cartridge, id: slotId });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteStoredCartridge(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function clearStoredCartridge(): Promise<void> {
  await deleteStoredCartridge(ACTIVE_KEY);
}
