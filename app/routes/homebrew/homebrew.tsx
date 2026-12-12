import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router";
import {
  Camera,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FastForward,
  Gamepad2,
  Gauge,
  HardDrive,
  History,
  Info,
  Keyboard,
  Layers,
  Maximize2,
  Pause,
  Play,
  Plus,
  Rewind,
  RotateCcw,
  Save,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Wrench,
} from "lucide-react";
import { GameHeader } from "~/components/GameHeader";
import {
  DEFAULT_HOMEBREW_ID,
  HOMEBREW_GENRES,
  HOMEBREW_ROMS,
  getHomebrewRomById,
  type HomebrewGenre,
  type HomebrewRomEntry,
} from "~/data/homebrew-roms";
import {
  DEFAULT_MOD_SETTINGS,
  SHADER_PRESETS,
  SPEED_PRESETS,
  deleteEmulatorState,
  formatRelativeTime,
  getLastHomebrewGameId,
  listAllSavedStateSummaries,
  loadCheatsForGame,
  loadEmulatorState,
  loadModSettings,
  normalizeCheatCode,
  resolveEmulatorSpeedMode,
  saveCheatsForGame,
  saveEmulatorState,
  saveModSettings,
  setLastHomebrewGameId,
  type EmulatorCheatEntry,
  type EmulatorModSettings,
  type EmulatorShaderId,
  type StateSlotId,
} from "~/lib/emulator-state-vault";
import { extractGbaFromZip } from "~/lib/rom-archive";
import { buildGameJsonLd, buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import { recordGamePlay } from "~/lib/storage";

export function meta() {
  const description =
    "Play 10 built-in open-source Game Boy Advance homebrew games instantly in your browser with zero downloads: speed up up to 8x, slow motion, real-time rewind, CRT/LCD shaders, cheat mods, and automatic save states when you leave and come back.";
  return buildPageMeta({
    title: "GBA Homebrew Arcade — 10 Instant Open-Source ROMs & Mod Emulator — GRames 2027",
    description,
    path: "/homebrew",
    keywords:
      "open source GBA ROMs online, play GBA homebrew in browser, mGBA web emulator fast forward slow motion rewind, Skyland GBA, Varooom 3D, Butano Fighter, Blind Jump, uCity Advance, GRames",
    jsonLd: buildGameJsonLd({
      name: "GRames GBA Homebrew Arcade",
      description,
      path: "/homebrew",
      genre: "Retro Handheld / Open-Source Arcade",
    }),
  });
}

type SideTab = "saves" | "mods" | "controls";

interface SlotSummary {
  gameId: string;
  slot: StateSlotId;
  savedAt: number;
  byteLength: number;
}

const KEY_BINDINGS = [
  { key: "Arrow Keys", action: "D-Pad" },
  { key: "Z / X", action: "A / B Buttons" },
  { key: "A / S", action: "L / R Shoulders" },
  { key: "Enter / Shift", action: "Start / Select" },
  { key: "[ / ] / \\", action: "Slower / Faster / 1×" },
  { key: "Backspace", action: "Hold to Rewind" },
];

const MANUAL_SLOTS: StateSlotId[] = ["1", "2", "3"];

export default function HomebrewArcadeRoute() {
  const [selectedGenre, setSelectedGenre] = useState<HomebrewGenre>("All");
  const [activeGame, setActiveGame] = useState<HomebrewRomEntry>(HOMEBREW_ROMS[0]);
  const [sideTab, setSideTab] = useState<SideTab>("saves");

  // Emulator boot & ROM payload state
  const [romBuffer, setRomBuffer] = useState<ArrayBuffer | null>(null);
  const [pendingInitialState, setPendingInitialState] = useState<ArrayBuffer | null>(null);
  const [loadingRomMsg, setLoadingRomMsg] = useState<string | null>(
    "Preparing built-in cartridge..."
  );
  const [frameKey, setFrameKey] = useState(0);
  const [coreRunning, setCoreRunning] = useState(false);

  // Live mod & playback controls
  const [mods, setMods] = useState<EmulatorModSettings>(() => ({
    ...DEFAULT_MOD_SETTINGS,
  }));
  const [isPaused, setIsPaused] = useState(false);
  const [isRewinding, setIsRewinding] = useState(false);
  const [rewindLocked, setRewindLocked] = useState(false);
  const [gamepadName, setGamepadName] = useState<string | null>(null);

  // Save state metadata & feedback
  const [summaries, setSummaries] = useState<SlotSummary[]>([]);
  const [nowTick, setNowTick] = useState<number>(0);
  const [restoredBanner, setRestoredBanner] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Per-game cheats / RAM mods
  const [cheats, setCheats] = useState<EmulatorCheatEntry[]>([]);
  const [cheatNameInput, setCheatNameInput] = useState("");
  const [cheatCodeInput, setCheatCodeInput] = useState("");

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const bezelRef = useRef<HTMLDivElement | null>(null);
  const stateFileInputRef = useRef<HTMLInputElement | null>(null);
  const romCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());
  const pendingSaveResolveRef = useRef<Map<string, () => void>>(new Map());
  const modsRef = useRef<EmulatorModSettings>(mods);
  const cheatsRef = useRef<EmulatorCheatEntry[]>(cheats);
  const activeGameRef = useRef<HomebrewRomEntry>(activeGame);
  const coreRunningRef = useRef<boolean>(coreRunning);

  modsRef.current = mods;
  cheatsRef.current = cheats;
  activeGameRef.current = activeGame;
  coreRunningRef.current = coreRunning;

  const postToEmu = useCallback(
    (payload: Record<string, unknown>, transfer?: Transferable[]) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(payload, window.location.origin, transfer);
    },
    []
  );

  const flashStatus = useCallback((msg: string) => {
    setStatusToast(msg);
  }, []);

  useEffect(() => {
    if (!statusToast) return;
    const t = window.setTimeout(() => setStatusToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [statusToast]);

  const refreshSummaries = useCallback(async () => {
    const all = await listAllSavedStateSummaries();
    setSummaries(
      all.map((row) => ({
        gameId: row.gameId,
        slot: row.slot,
        savedAt: row.savedAt,
        byteLength: row.byteLength,
      }))
    );
    setNowTick(Date.now());
  }, []);

  // Periodic ticker so relative timestamps ("saved 12s ago") stay fresh
  useEffect(() => {
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 10000);
    return () => window.clearInterval(id);
  }, []);

  // Gamepad detection
  useEffect(() => {
    const checkPads = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const connected = Array.from(pads).find((p) => p && p.connected);
      setGamepadName(connected ? connected.id : null);
    };
    checkPads();
    window.addEventListener("gamepadconnected", checkPads);
    window.addEventListener("gamepaddisconnected", checkPads);
    return () => {
      window.removeEventListener("gamepadconnected", checkPads);
      window.removeEventListener("gamepaddisconnected", checkPads);
    };
  }, []);

  const requestSaveStateAsync = useCallback(
    (slot: StateSlotId, returnBytes = false): Promise<void> => {
      return new Promise((resolve) => {
        if (!coreRunningRef.current || !iframeRef.current?.contentWindow) {
          resolve();
          return;
        }
        const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const timeout = window.setTimeout(() => {
          pendingSaveResolveRef.current.delete(requestId);
          resolve();
        }, 600);
        pendingSaveResolveRef.current.set(requestId, () => {
          window.clearTimeout(timeout);
          resolve();
        });
        postToEmu({
          type: "grames-save-state",
          slot,
          requestId,
          returnBytes,
        });
      });
    },
    [postToEmu]
  );

  // Load & boot a built-in open-source cartridge
  const launchCartridge = useCallback(
    async (
      entry: HomebrewRomEntry,
      options?: { freshBoot?: boolean; skipPreviousAutoSave?: boolean }
    ) => {
      setErrorMsg(null);
      setRestoredBanner(null);

      // Save current running cartridge cleanly before hot-swapping
      if (
        !options?.skipPreviousAutoSave &&
        coreRunningRef.current &&
        modsRef.current.autoSaveEnabled
      ) {
        await requestSaveStateAsync("auto");
      }

      setActiveGame(entry);
      setLastHomebrewGameId(entry.id);
      const gameCheats = loadCheatsForGame(entry.id);
      setCheats(gameCheats);

      setCoreRunning(false);
      setIsPaused(false);
      setIsRewinding(false);
      setRewindLocked(false);
      setLoadingRomMsg(`Loading ${entry.title} (${entry.fileSizeLabel})...`);

      try {
        let gbaBuffer = romCacheRef.current.get(entry.id);
        if (!gbaBuffer) {
          const res = await fetch(entry.romPath);
          if (!res.ok) {
            throw new Error(`Could not download ${entry.title} ROM archive.`);
          }
          const zipBytes = new Uint8Array(await res.arrayBuffer());
          const extracted = await extractGbaFromZip(zipBytes);
          gbaBuffer = extracted.bytes.slice().buffer;
          romCacheRef.current.set(entry.id, gbaBuffer);
        }

        let initialAutoState: ArrayBuffer | null = null;
        if (!options?.freshBoot && modsRef.current.autoResumeEnabled) {
          const savedAuto = await loadEmulatorState(entry.id, "auto");
          if (savedAuto && savedAuto.state.byteLength >= 64) {
            initialAutoState = savedAuto.state.slice().buffer;
          }
        }

        setPendingInitialState(initialAutoState);
        setRomBuffer(gbaBuffer);
        setLoadingRomMsg(null);
        setFrameKey((k) => k + 1);
        recordGamePlay("homebrew");
        await refreshSummaries();
      } catch (err) {
        setLoadingRomMsg(null);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : `Failed to load ${entry.title}.`
        );
      }
    },
    [refreshSummaries, requestSaveStateAsync]
  );

  // Initial hydrate: load saved mod prefs, summaries, and auto-boot last played (or default) cartridge
  useEffect(() => {
    const savedMods = loadModSettings();
    setMods(savedMods);
    modsRef.current = savedMods;

    const lastId = getLastHomebrewGameId(DEFAULT_HOMEBREW_ID);
    const initialEntry = getHomebrewRomById(lastId) ?? HOMEBREW_ROMS[0];
    void refreshSummaries();
    void launchCartridge(initialEntry, { skipPreviousAutoSave: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronous auto-save hook right before React unmounts the iframe during in-app navigation
  useLayoutEffect(() => {
    return () => {
      if (coreRunningRef.current && modsRef.current.autoSaveEnabled) {
        try {
          const win = iframeRef.current?.contentWindow as
            | (Window & { __gramesSaveAutoNow?: () => boolean })
            | null;
          win?.__gramesSaveAutoNow?.();
        } catch {
          // Ignore cross-frame teardown race
        }
      }
    };
  }, []);

  // Parent-level visibilitychange / pagehide safety net in addition to iframe hooks
  useEffect(() => {
    const saveOnLeave = () => {
      if (coreRunningRef.current && modsRef.current.autoSaveEnabled) {
        try {
          const win = iframeRef.current?.contentWindow as
            | (Window & { __gramesSaveAutoNow?: () => boolean })
            | null;
          win?.__gramesSaveAutoNow?.();
        } catch {
          // Ignore
        }
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") saveOnLeave();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", saveOnLeave);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", saveOnLeave);
    };
  }, []);

  // Iframe postMessage handshake & live telemetry
  useEffect(() => {
    if (!romBuffer) return;

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;

      if (data.type === "grames-gba-ready" && iframeRef.current?.contentWindow) {
        const romCopy = romBuffer.slice(0);
        const transfers: Transferable[] = [romCopy];
        let stateCopy: ArrayBuffer | undefined;
        if (pendingInitialState) {
          stateCopy = pendingInitialState.slice(0);
          transfers.push(stateCopy);
        }
        const curMods = modsRef.current;
        iframeRef.current.contentWindow.postMessage(
          {
            type: "grames-load-rom",
            buffer: romCopy,
            name: activeGameRef.current.title,
            gameId: activeGameRef.current.id,
            accentColor: activeGameRef.current.accentColor,
            initialState: stateCopy,
            initialSpeed: curMods.speed,
            initialShader: curMods.shader,
            lcdOverlay: curMods.lcdOverlay,
            initialVolume: curMods.volume,
            initialMuted: curMods.muted,
            initialCheats: cheatsRef.current.map((c) => ({
              code: c.code,
              enabled: c.enabled,
            })),
            autoSaveEnabled: curMods.autoSaveEnabled,
          },
          window.location.origin,
          transfers
        );
      } else if (data.type === "grames-gba-started") {
        setCoreRunning(true);
        if (data.restoredAutoSave) {
          setRestoredBanner(
            `Resumed ${activeGameRef.current.title} right where you left off.`
          );
        }
      } else if (data.type === "grames-state-saved") {
        if (data.requestId && pendingSaveResolveRef.current.has(data.requestId)) {
          pendingSaveResolveRef.current.get(data.requestId)?.();
          pendingSaveResolveRef.current.delete(data.requestId);
        }
        if (data.ok) {
          void refreshSummaries();
          if (data.slot !== "auto") {
            sound.playSuccess();
            flashStatus(`Saved state to Slot ${data.slot}.`);
          }
          if (data.bytes instanceof ArrayBuffer) {
            const blob = new Blob([data.bytes], {
              type: "application/octet-stream",
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${activeGameRef.current.id}-slot-${data.slot}.state`;
            a.click();
            URL.revokeObjectURL(url);
          }
        }
      } else if (data.type === "grames-state-loaded") {
        if (data.ok) {
          if (data.slot !== "auto") {
            sound.playSuccess();
            flashStatus(`Loaded Slot ${data.slot}.`);
          }
        } else if (data.message) {
          setErrorMsg(String(data.message));
        }
      } else if (data.type === "grames-pause-changed") {
        setIsPaused(Boolean(data.paused));
      } else if (data.type === "grames-rewind-changed") {
        setIsRewinding(Boolean(data.active));
      } else if (data.type === "grames-screenshot-data" && data.dataUrl) {
        const a = document.createElement("a");
        a.href = String(data.dataUrl);
        a.download = `${activeGameRef.current.id}-${Date.now()}.png`;
        a.click();
        flashStatus("Screenshot saved!");
      } else if (data.type === "grames-sram-data" && data.bytes instanceof ArrayBuffer) {
        const blob = new Blob([data.bytes], { type: "application/octet-stream" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${activeGameRef.current.id}.sav`;
        a.click();
        URL.revokeObjectURL(url);
        flashStatus("Exported in-game .sav battery save!");
      } else if (data.type === "grames-error" && data.message) {
        setErrorMsg(String(data.message));
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [flashStatus, pendingInitialState, refreshSummaries, romBuffer]);

  const updateMods = useCallback(
    (patch: Partial<EmulatorModSettings>) => {
      setMods((prev) => {
        const next = { ...prev, ...patch };
        saveModSettings(next);
        modsRef.current = next;
        return next;
      });
    },
    []
  );

  const handleSetSpeed = useCallback(
    (speed: number) => {
      sound.playClick();
      updateMods({ speed });
      postToEmu({ type: "grames-set-speed", speed });
    },
    [postToEmu, updateMods]
  );

  const handleSetRewind = useCallback(
    (active: boolean) => {
      setIsRewinding(active);
      postToEmu({ type: "grames-set-rewind", active });
    },
    [postToEmu]
  );

  const handleTogglePause = useCallback(() => {
    sound.playClick();
    const next = !isPaused;
    setIsPaused(next);
    postToEmu({ type: "grames-set-paused", paused: next });
  }, [isPaused, postToEmu]);

  const handleRestartRom = useCallback(() => {
    sound.playClick();
    setRestoredBanner(null);
    setRewindLocked(false);
    setIsRewinding(false);
    setIsPaused(false);
    postToEmu({ type: "grames-restart" });
    flashStatus(`Restarted ${activeGame.title} from title screen.`);
  }, [activeGame.title, flashStatus, postToEmu]);

  const handleSetShader = useCallback(
    (shader: EmulatorShaderId) => {
      sound.playClick();
      updateMods({ shader });
      postToEmu({
        type: "grames-set-shader",
        shader,
        lcdOverlay: modsRef.current.lcdOverlay,
      });
    },
    [postToEmu, updateMods]
  );

  const handleToggleLcd = useCallback(() => {
    sound.playClick();
    const next = !modsRef.current.lcdOverlay;
    updateMods({ lcdOverlay: next });
    postToEmu({
      type: "grames-set-shader",
      shader: modsRef.current.shader,
      lcdOverlay: next,
    });
  }, [postToEmu, updateMods]);

  const handleVolumeChange = useCallback(
    (volume: number, muted: boolean) => {
      updateMods({ volume, muted });
      postToEmu({ type: "grames-set-volume", volume, muted });
    },
    [postToEmu, updateMods]
  );

  // Keyboard shortcuts for speed up / slow down / rewind (when not typing in an input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!coreRunningRef.current) return;

      if (e.key === "[") {
        e.preventDefault();
        const cur = modsRef.current.speed === 0 ? 4 : modsRef.current.speed;
        const steps = [0.25, 0.5, 1, 1.5, 2, 3, 4];
        const lower = [...steps].reverse().find((s) => s < cur - 0.01) ?? 0.25;
        handleSetSpeed(lower);
      } else if (e.key === "]") {
        e.preventDefault();
        const cur = modsRef.current.speed;
        if (cur === 0) return;
        const steps = [0.25, 0.5, 1, 1.5, 2, 3, 4, 0];
        const idx = steps.findIndex((s) => s !== 0 && s > cur + 0.01);
        handleSetSpeed(idx === -1 ? 0 : steps[idx]);
      } else if (e.key === "\\") {
        e.preventDefault();
        handleSetSpeed(1);
      } else if (e.key === "Backspace" && !e.repeat) {
        e.preventDefault();
        handleSetRewind(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Backspace" && !rewindLocked) {
        handleSetRewind(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [handleSetRewind, handleSetSpeed, rewindLocked]);

  // Cheat / RAM Mod CRUD
  const syncCheatsToEmu = useCallback(
    (nextCheats: EmulatorCheatEntry[]) => {
      setCheats(nextCheats);
      saveCheatsForGame(activeGameRef.current.id, nextCheats);
      postToEmu({
        type: "grames-set-cheats",
        cheats: nextCheats.map((c) => ({ code: c.code, enabled: c.enabled })),
      });
    },
    [postToEmu]
  );

  const handleAddCheat = () => {
    const normalized = normalizeCheatCode(cheatCodeInput);
    if (!normalized) {
      setErrorMsg("Enter a GameShark, Action Replay, or CodeBreaker hex code first.");
      return;
    }
    setErrorMsg(null);
    const entry: EmulatorCheatEntry = {
      id: `cheat_${Date.now()}`,
      name: cheatNameInput.trim() || `Mod #${cheats.length + 1}`,
      code: normalized,
      enabled: true,
    };
    syncCheatsToEmu([...cheats, entry]);
    setCheatNameInput("");
    setCheatCodeInput("");
    sound.playSuccess();
    flashStatus(`Activated mod "${entry.name}".`);
  };

  const handleImportStateFile = async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      if (buf.byteLength < 64) {
        throw new Error("File is too small to be a valid mGBA save state.");
      }
      await saveEmulatorState(activeGame.id, "1", new Uint8Array(buf), mods.speed);
      await refreshSummaries();
      const copy = buf.slice(0);
      postToEmu({ type: "grames-load-state", slot: "1", bytes: copy }, [copy]);
      sound.playSuccess();
      flashStatus(`Imported & loaded "${file.name}" into Slot 1.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not import save state."
      );
    }
  };

  const handleFullscreen = () => {
    const el = bezelRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen?.();
    }
  };

  // Derived summaries
  const autoSaveByGame = useMemo(() => {
    const map = new Map<string, SlotSummary>();
    for (const s of summaries) {
      if (s.slot === "auto") map.set(s.gameId, s);
    }
    return map;
  }, [summaries]);

  const activeGameSlots = useMemo(() => {
    const map = new Map<StateSlotId, SlotSummary>();
    for (const s of summaries) {
      if (s.gameId === activeGame.id) map.set(s.slot, s);
    }
    return map;
  }, [activeGame.id, summaries]);

  const filteredRoms =
    selectedGenre === "All"
      ? HOMEBREW_ROMS
      : HOMEBREW_ROMS.filter((r) => r.genre === selectedGenre);

  const speedInfo = resolveEmulatorSpeedMode(mods.speed);
  const autoSlot = activeGameSlots.get("auto");

  return (
    <div className="space-y-6 pb-12">
      <GameHeader
        emoji="🕹️"
        title="GBA Homebrew Arcade"
        subtitle="10 built-in open-source Game Boy Advance cartridges ready to play immediately. Speed up, slow down, rewind, apply shaders or cheat mods, and leave knowing your exact frame auto-saves for when you return."
        badge="10 Built-In ROMs"
        controlsHint="Arrows • Z/X • A/S • [ / ] Speed • Backspace Rewind"
      />

      {/* Main Console + Command Deck */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Handheld Console Bezel + Attached Speed & Mod Bar */}
        <div className="space-y-4 lg:col-span-8">
          <div
            ref={bezelRef}
            className="relative overflow-hidden rounded-[2rem] border border-cyan-400/30 bg-gradient-to-b from-[#11192e] via-[#0c1022] to-[#070914] p-4 shadow-[0_24px_70px_-16px_rgba(6,182,212,0.3)] sm:p-6"
          >
            {/* Hardware Top Bar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    coreRunning
                      ? isPaused
                        ? "bg-amber-400 shadow-[0_0_10px_#fbbf24]"
                        : "bg-emerald-400 shadow-[0_0_12px_#34d399]"
                      : "bg-cyan-400/60 animate-pulse"
                  }`}
                />
                <span className="font-display text-xs font-bold tracking-[0.16em] text-slate-300 uppercase">
                  {activeGame.emoji} {activeGame.title}
                </span>

                {/* Live Speed / Mode Pill */}
                <span
                  className={`font-mono-num inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                    isRewinding
                      ? "border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200"
                      : isPaused
                        ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                        : speedInfo.mode === "fast-forward"
                          ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                          : speedInfo.mode === "slow-motion"
                            ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                            : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  }`}
                >
                  {isRewinding
                    ? "⏪ REWIND"
                    : isPaused
                      ? "PAUSED"
                      : speedInfo.mode === "fast-forward"
                        ? `⏩ ${speedInfo.label}`
                        : speedInfo.mode === "slow-motion"
                          ? `🐢 ${speedInfo.label}`
                          : "1× 60 FPS"}
                </span>

                {autoSlot && (
                  <span className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300 sm:inline-flex">
                    <History className="h-3 w-3 text-cyan-300" />
                    Saved {nowTick ? formatRelativeTime(autoSlot.savedAt, nowTick) : "locally"}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!coreRunning}
                  onClick={() => {
                    sound.playClick();
                    void requestSaveStateAsync("auto").then(() =>
                      flashStatus(`Auto-save checkpoint updated for ${activeGame.title}.`)
                    );
                  }}
                  title="Save current frame right now"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-45"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Save Now</span>
                </button>
                <button
                  type="button"
                  disabled={!coreRunning}
                  onClick={() => postToEmu({ type: "grames-screenshot" })}
                  title="Capture PNG screenshot"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:text-white disabled:opacity-45"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleFullscreen}
                  title="Fullscreen console"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:text-white"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Full</span>
                </button>
              </div>
            </div>

            {/* 3:2 GBA Viewport */}
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl border-4 border-black/85 bg-[#05050d] shadow-inner">
              {romBuffer && !loadingRomMsg ? (
                <iframe
                  key={frameKey}
                  ref={iframeRef}
                  src="/emulator-frame.html"
                  title={`${activeGame.title} GBA Emulator`}
                  allow="autoplay; fullscreen; gamepad; screen-wake-lock"
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_50%_35%,rgba(34,211,238,0.16),rgba(139,92,246,0.08)_50%,#06060f_85%)] p-6 text-center">
                  <div className="text-4xl">{activeGame.emoji}</div>
                  <div className="font-display text-lg font-bold text-white">
                    {activeGame.title}
                  </div>
                  <p className="text-xs text-cyan-200/85">
                    {loadingRomMsg ?? "Ready to boot built-in open-source cartridge."}
                  </p>
                </div>
              )}
            </div>

            {/* Attached Emulator Speed & Playback Deck */}
            <div className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-black/35 p-3.5">
              {/* Row 1: Play/Pause, Rewind, Restart, and Speed Preset Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!coreRunning}
                    onClick={handleTogglePause}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition disabled:opacity-45 ${
                      isPaused
                        ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                        : "border-white/15 bg-white/8 text-white hover:bg-white/15"
                    }`}
                  >
                    {isPaused ? (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Resume
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Pause
                      </>
                    )}
                  </button>

                  {/* Hold-to-Rewind button */}
                  <button
                    type="button"
                    disabled={!coreRunning}
                    onPointerDown={() => {
                      if (!rewindLocked) handleSetRewind(true);
                    }}
                    onPointerUp={() => {
                      if (!rewindLocked) handleSetRewind(false);
                    }}
                    onPointerLeave={() => {
                      if (!rewindLocked && isRewinding) handleSetRewind(false);
                    }}
                    onClick={() => {
                      // Click toggles lock if user taps quickly on touch/mouse? Keep hold primary + separate lock toggle
                    }}
                    title="Hold down (or press Backspace) to rewind gameplay"
                    className={`inline-flex cursor-pointer select-none items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition disabled:opacity-45 ${
                      isRewinding
                        ? "border-fuchsia-400 bg-fuchsia-500/30 text-fuchsia-100 shadow-md shadow-fuchsia-500/30"
                        : "border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-200 hover:bg-fuchsia-500/20"
                    }`}
                  >
                    <Rewind className="h-3.5 w-3.5" />
                    Hold Rewind
                  </button>

                  <button
                    type="button"
                    disabled={!coreRunning}
                    onClick={handleRestartRom}
                    title="Restart game from title screen"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-white/25 hover:text-white disabled:opacity-45"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                </div>

                {/* Speed Presets: Slow-Mo -> 1x -> Fast Forward -> MAX */}
                <div
                  role="group"
                  aria-label="Emulator speed presets"
                  className="flex flex-wrap items-center gap-1"
                >
                  <span className="mr-1 hidden items-center gap-1 text-[11px] font-semibold text-slate-400 sm:inline-flex">
                    <Gauge className="h-3.5 w-3.5 text-cyan-400" />
                    Speed
                  </span>
                  {SPEED_PRESETS.map((preset) => {
                    const active = Math.abs(mods.speed - preset.value) < 0.01;
                    const isSlow = preset.value > 0 && preset.value < 1;
                    const isFast = preset.value === 0 || preset.value > 1;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={!coreRunning}
                        title={preset.hint}
                        onClick={() => handleSetSpeed(preset.value)}
                        className={`font-mono-num cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold transition disabled:opacity-45 ${
                          active
                            ? isSlow
                              ? "border-sky-400 bg-sky-500/30 text-sky-100 shadow-sm shadow-sky-500/30"
                              : isFast
                                ? "border-amber-400 bg-amber-500/30 text-amber-100 shadow-sm shadow-amber-500/30"
                                : "border-emerald-400 bg-emerald-500/25 text-emerald-100 shadow-sm shadow-emerald-500/30"
                            : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 2: Fine Custom Speed Slider + Audio + Auto-Save Toggles */}
              <div className="grid gap-3 border-t border-white/8 pt-3 sm:grid-cols-12 sm:items-center">
                <div className="flex items-center gap-2.5 sm:col-span-6">
                  <FastForward className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <label
                    htmlFor="emu-speed-slider"
                    className="shrink-0 text-[11px] font-semibold text-slate-300"
                  >
                    Custom
                  </label>
                  <input
                    id="emu-speed-slider"
                    type="range"
                    min={0.25}
                    max={8}
                    step={0.25}
                    disabled={!coreRunning}
                    value={mods.speed === 0 ? 8 : mods.speed}
                    onChange={(e) => handleSetSpeed(parseFloat(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-cyan-400"
                  />
                  <span className="font-mono-num w-11 text-right text-xs font-bold text-cyan-200">
                    {speedInfo.label}
                  </span>
                </div>

                <div className="flex items-center gap-2 sm:col-span-3">
                  <button
                    type="button"
                    aria-label={mods.muted ? "Unmute emulator" : "Mute emulator"}
                    onClick={() => handleVolumeChange(mods.volume, !mods.muted)}
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white"
                  >
                    {mods.muted || mods.volume === 0 ? (
                      <VolumeX className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                  </button>
                  <input
                    aria-label="Emulator volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={mods.muted ? 0 : mods.volume}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      handleVolumeChange(v, v === 0);
                    }}
                    className="h-1.5 flex-1 cursor-pointer accent-emerald-400"
                  />
                </div>

                <div className="flex items-center justify-end gap-1.5 sm:col-span-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !mods.autoSaveEnabled;
                      updateMods({ autoSaveEnabled: next });
                      postToEmu({ type: "grames-set-autosave", enabled: next });
                      sound.playClick();
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                      mods.autoSaveEnabled
                        ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Auto-Save {mods.autoSaveEnabled ? "ON" : "OFF"}
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Hardware Strip */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                  {coreRunning ? "mGBA WASM Active" : "Booting..."}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                  {activeGame.controlsTip}
                </span>
              </div>
              <a
                href={activeGame.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-cyan-300 transition hover:text-cyan-200"
              >
                <span>
                  {activeGame.creator} ({activeGame.license})
                </span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Live Auto-Resume & Status Notifications */}
          {restoredBanner && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{restoredBanner}</span>
              </div>
              <button
                type="button"
                onClick={handleRestartRom}
                className="cursor-pointer rounded-lg border border-emerald-300/35 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-100 transition hover:bg-emerald-500/30"
              >
                Start Fresh Instead
              </button>
            </div>
          )}

          {statusToast && (
            <div className="flex items-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-500/12 px-4 py-2.5 text-xs font-medium text-cyan-100">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-300" />
              <span>{statusToast}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs font-medium text-rose-200">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="cursor-pointer text-[11px] font-bold text-rose-200 underline"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {/* Right: Tabbed Command Deck (Save States, Mods/Shaders/Cheats, Controls) */}
        <div className="lg:col-span-4">
          <div className="glass-panel flex h-full flex-col rounded-3xl p-4 sm:p-5">
            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Emulator mod panels"
              className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-black/35 p-1"
            >
              {(
                [
                  { id: "saves", label: "Saves", icon: Save },
                  { id: "mods", label: "Mods", icon: Sliders },
                  { id: "controls", label: "Info", icon: Keyboard },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = sideTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => {
                      sound.playClick();
                      setSideTab(tab.id);
                    }}
                    className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                      active
                        ? "bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-white border border-cyan-400/40"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: SAVE STATES */}
            {sideTab === "saves" && (
              <div className="mt-4 space-y-4">
                {/* Auto-Save Leave & Come Back Card */}
                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/8 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                      <History className="h-4 w-4 text-emerald-400" />
                      Leave &amp; Return Auto-Save
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !mods.autoResumeEnabled;
                        updateMods({ autoResumeEnabled: next });
                        sound.playClick();
                      }}
                      className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        mods.autoResumeEnabled
                          ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100"
                          : "border-white/15 bg-white/5 text-slate-400"
                      }`}
                    >
                      Auto-Resume: {mods.autoResumeEnabled ? "ON" : "OFF"}
                    </button>
                  </div>

                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                    Your exact frame saves automatically every 8 seconds, when
                    you leave the tab or website, or when switching cartridges.
                    Come back later and pick up right where you stopped.
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/8 bg-black/30 px-3 py-2 text-[11px]">
                    <div className="text-slate-300">
                      {autoSlot ? (
                        <>
                          <span className="font-semibold text-emerald-300">
                            Saved{" "}
                            {nowTick
                              ? formatRelativeTime(autoSlot.savedAt, nowTick)
                              : "locally"}
                          </span>
                          <span className="ml-1.5 font-mono-num text-slate-400">
                            ({Math.round(autoSlot.byteLength / 1024)} KB)
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-400">
                          No auto-save yet for this game
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={!coreRunning}
                        onClick={() =>
                          void requestSaveStateAsync("auto").then(() =>
                            flashStatus("Auto-save snapshot updated!")
                          )
                        }
                        className="cursor-pointer rounded-md bg-emerald-500/25 px-2 py-1 text-[10px] font-bold text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-40"
                      >
                        Save
                      </button>
                      {autoSlot && (
                        <>
                          <button
                            type="button"
                            disabled={!coreRunning}
                            onClick={() =>
                              postToEmu({ type: "grames-load-state", slot: "auto" })
                            }
                            className="cursor-pointer rounded-md bg-cyan-500/25 px-2 py-1 text-[10px] font-bold text-cyan-100 hover:bg-cyan-500/35 disabled:opacity-40"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            aria-label="Delete auto-save"
                            onClick={async () => {
                              await deleteEmulatorState(activeGame.id, "auto");
                              await refreshSummaries();
                              flashStatus("Cleared auto-save for this game.");
                            }}
                            className="cursor-pointer rounded-md bg-rose-500/20 p-1 text-rose-200 hover:bg-rose-500/30"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Manual Quick-Save Slots 1-3 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold tracking-wider text-slate-300 uppercase">
                    <span className="inline-flex items-center gap-1.5">
                      <HardDrive className="h-3.5 w-3.5 text-cyan-400" />
                      Quick-Save Slots
                    </span>
                    <span className="text-[10px] font-normal text-slate-400 normal-case">
                      Per cartridge
                    </span>
                  </div>

                  {MANUAL_SLOTS.map((slot) => {
                    const rec = activeGameSlots.get(slot);
                    return (
                      <div
                        key={slot}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">
                            Slot {slot}
                          </div>
                          <div className="truncate text-[11px] text-slate-400">
                            {rec
                              ? `Saved ${nowTick ? formatRelativeTime(rec.savedAt, nowTick) : "locally"} • ${Math.round(rec.byteLength / 1024)} KB`
                              : "Empty slot"}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={!coreRunning}
                            onClick={() => void requestSaveStateAsync(slot)}
                            className="cursor-pointer rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-40"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            disabled={!coreRunning || !rec}
                            onClick={() =>
                              postToEmu({ type: "grames-load-state", slot })
                            }
                            className="cursor-pointer rounded-lg border border-violet-400/35 bg-violet-500/15 px-2.5 py-1 text-[11px] font-bold text-violet-200 transition hover:bg-violet-500/25 disabled:opacity-35"
                          >
                            Load
                          </button>
                          {rec && (
                            <button
                              type="button"
                              aria-label={`Delete Slot ${slot}`}
                              onClick={async () => {
                                await deleteEmulatorState(activeGame.id, slot);
                                await refreshSummaries();
                              }}
                              className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:text-rose-300"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Export / Import Backup Files */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={!coreRunning}
                    onClick={() => void requestSaveStateAsync("1", true)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/5 px-2 py-2 text-[11px] font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5 text-cyan-300" />
                    .state
                  </button>
                  <button
                    type="button"
                    disabled={!coreRunning}
                    onClick={() => stateFileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/5 px-2 py-2 text-[11px] font-semibold text-slate-200 transition hover:border-violet-400/40 hover:bg-white/10 disabled:opacity-40"
                  >
                    <Upload className="h-3.5 w-3.5 text-violet-300" />
                    Import
                  </button>
                  <button
                    type="button"
                    disabled={!coreRunning}
                    onClick={() => postToEmu({ type: "grames-export-sram" })}
                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/5 px-2 py-2 text-[11px] font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:bg-white/10 disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-300" />
                    .sav
                  </button>
                  <input
                    ref={stateFileInputRef}
                    type="file"
                    accept=".state,.ss0,.ss1,.ss2,.ss3,.bin"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImportStateFile(f);
                      e.target.value = "";
                    }}
                  />
                </div>
              </div>
            )}

            {/* TAB 2: VISUAL SHADERS & CHEAT / RAM MODS */}
            {sideTab === "mods" && (
              <div className="mt-4 space-y-5">
                {/* Visual Filters & Shaders */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-200 uppercase">
                      <Layers className="h-3.5 w-3.5 text-cyan-400" />
                      Display Filter &amp; Shaders
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleLcd}
                      className={`cursor-pointer rounded-lg border px-2 py-0.5 text-[10px] font-bold transition ${
                        mods.lcdOverlay
                          ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-100"
                          : "border-white/12 bg-white/5 text-slate-400 hover:text-white"
                      }`}
                    >
                      LCD Grid: {mods.lcdOverlay ? "ON" : "OFF"}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {SHADER_PRESETS.map((sh) => {
                      const active = mods.shader === sh.id;
                      return (
                        <button
                          key={sh.id}
                          type="button"
                          disabled={!coreRunning}
                          onClick={() => handleSetShader(sh.id)}
                          className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left transition disabled:opacity-45 ${
                            active
                              ? "border-cyan-400/60 bg-cyan-500/20 text-white"
                              : "border-white/10 bg-black/25 text-slate-300 hover:border-white/25"
                          }`}
                        >
                          <div className="text-xs font-bold">{sh.label}</div>
                          <div className="truncate text-[10px] text-slate-400">
                            {sh.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cheat & RAM Mod Engine */}
                <div className="space-y-2.5 border-t border-white/10 pt-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-200 uppercase">
                    <Wrench className="h-3.5 w-3.5 text-violet-400" />
                    Cheat &amp; Memory Mods
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    Inject live GameShark, Action Replay (`XXXXXXXX YYYYYYYY`),
                    or CodeBreaker (`XXXXXXXX YYYY`) codes for{" "}
                    <strong className="text-slate-200">{activeGame.title}</strong>.
                    Saved per game in your browser.
                  </p>

                  <div className="space-y-2 rounded-2xl border border-white/10 bg-black/30 p-3">
                    <input
                      type="text"
                      value={cheatNameInput}
                      onChange={(e) => setCheatNameInput(e.target.value)}
                      placeholder="Mod label (e.g., Infinite Shield)"
                      className="w-full rounded-xl border border-white/12 bg-black/40 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={cheatCodeInput}
                        onChange={(e) => setCheatCodeInput(e.target.value)}
                        placeholder="XXXXXXXX YYYYYYYY"
                        className="font-mono-num flex-1 rounded-xl border border-white/12 bg-black/40 px-3 py-1.5 text-xs text-cyan-200 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!coreRunning}
                        onClick={handleAddCheat}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-violet-500 disabled:opacity-45"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </div>

                  {cheats.length > 0 ? (
                    <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                      {cheats.map((cheat) => (
                        <div
                          key={cheat.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold text-white">
                              {cheat.name}
                            </div>
                            <div className="font-mono-num truncate text-[10px] text-cyan-300/80">
                              {cheat.code}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                syncCheatsToEmu(
                                  cheats.map((c) =>
                                    c.id === cheat.id
                                      ? { ...c, enabled: !c.enabled }
                                      : c
                                  )
                                )
                              }
                              className={`cursor-pointer rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                                cheat.enabled
                                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                                  : "border-white/12 bg-white/5 text-slate-400"
                              }`}
                            >
                              {cheat.enabled ? "ON" : "OFF"}
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove mod ${cheat.name}`}
                              onClick={() =>
                                syncCheatsToEmu(
                                  cheats.filter((c) => c.id !== cheat.id)
                                )
                              }
                              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-white/10 px-3 py-2.5 text-center text-[11px] text-slate-500">
                      No custom cheat codes added for this cartridge yet.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: CONTROLS, GAMEPAD & CARTRIDGE INFO */}
            {sideTab === "controls" && (
              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold tracking-wider text-slate-200 uppercase">
                    Keyboard &amp; Speed Hotkeys
                  </div>
                  {KEY_BINDINGS.map((b) => (
                    <div
                      key={b.action}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-black/25 px-3 py-1.5 text-xs"
                    >
                      <span className="text-slate-300">{b.action}</span>
                      <kbd className="font-mono-num rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white">
                        {b.key}
                      </kbd>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/25 p-3 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <Gamepad2 className="h-4 w-4 text-emerald-400" />
                    {gamepadName ? "Controller Connected" : "Controller Ready"}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {gamepadName
                      ? gamepadName
                      : "Plug in an Xbox, PlayStation, Switch Pro, or 8BitDo controller and press any button. You can also remap keys in the bottom emulator gear menu."}
                  </p>
                </div>

                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-500/8 p-3 text-xs">
                  <div className="font-display font-bold text-white">
                    About {activeGame.title}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    {activeGame.description}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px]">
                    <span className="text-slate-400">
                      By <strong className="text-slate-200">{activeGame.creator}</strong>
                    </span>
                    <a
                      href={activeGame.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:underline"
                    >
                      Source ({activeGame.license})
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BUILT-IN 10-CARTRIDGE OPEN-SOURCE SHELF */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Built-In Open-Source Cartridges ({HOMEBREW_ROMS.length})
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Click any game to hot-swap immediately. Your current game
              auto-saves first, and every cartridge keeps its own persistent
              save states.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter homebrew GBA cartridges by genre"
            className="flex flex-wrap gap-1.5"
          >
            {HOMEBREW_GENRES.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => {
                    sound.playClick();
                    setSelectedGenre(genre);
                  }}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/25"
                      : "border border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {filteredRoms.map((rom) => {
            const isPlaying = rom.id === activeGame.id;
            const savedAuto = autoSaveByGame.get(rom.id);
            return (
              <div
                key={rom.id}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border p-4 transition ${
                  isPlaying
                    ? "border-cyan-400/70 bg-cyan-500/12 shadow-lg shadow-cyan-500/20"
                    : "border-white/10 bg-white/[0.03] hover:border-cyan-400/40 hover:bg-white/[0.06]"
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-br ${rom.gradient} opacity-75`}
                />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-black/40 text-2xl">
                    {rom.emoji}
                  </span>
                  <div className="flex flex-col items-end gap-1">
                    {isPlaying ? (
                      <span className="rounded-full border border-cyan-300/60 bg-cyan-400/25 px-2 py-0.5 text-[10px] font-bold text-cyan-100 uppercase">
                        Playing
                      </span>
                    ) : (
                      <span className="rounded-full border border-white/12 bg-black/40 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {rom.genre}
                      </span>
                    )}
                    {savedAuto && (
                      <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[9px] font-semibold text-emerald-200">
                        Saved{" "}
                        {nowTick
                          ? formatRelativeTime(savedAuto.savedAt, nowTick)
                          : ""}
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative z-10 mt-3 flex-1">
                  <h3 className="font-display text-sm font-bold text-white">
                    {rom.title}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-medium text-cyan-200/85">
                    {rom.tagline}
                  </p>
                  <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                    {rom.description}
                  </p>
                </div>

                <div className="relative z-10 mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                  <a
                    href={rom.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    title={`Open source repository (${rom.license})`}
                    className="inline-flex items-center gap-1 truncate text-[10px] font-medium text-slate-400 hover:text-cyan-300"
                  >
                    <span className="truncate">{rom.license}</span>
                    <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      void launchCartridge(rom);
                    }}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      isPlaying
                        ? "border border-cyan-300/40 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30"
                        : "bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 hover:brightness-110"
                    }`}
                  >
                    <Play className="h-3 w-3 fill-current" />
                    {isPlaying ? "Reload" : savedAuto ? "Resume" : "Play"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Open-Source License Credit + Separate FRLG+ Pointer */}
      <section className="glass-panel flex flex-col items-start justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-cyan-200 uppercase">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            100% Open-Source Homebrew Collection
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            All 10 built-in cartridges are original community GBA homebrew games
            bundled with full open-source credit (
            <a
              href="/roms/LICENSES.md"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 underline hover:text-cyan-200"
            >
              view full license table
            </a>
            ). Catalog metadata verified via{" "}
            <a
              href="https://hh.gbdev.io"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 underline hover:text-cyan-200"
            >
              Homebrew Hub
            </a>
            .
          </p>
        </div>

        <Link
          to="/frlg"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
        >
          <span>🔥 Separate FRLG+ 1.5.1 Launcher →</span>
        </Link>
      </section>
    </div>
  );
}
