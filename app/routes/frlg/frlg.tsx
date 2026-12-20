import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Download,
  Flame,
  Gamepad2,
  HardDrive,
  Keyboard,
  Leaf,
  Maximize2,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { GameHeader } from "~/components/GameHeader";
import {
  FIRERED_V1_0_CRC32,
  FRLG_PLUS_151_CRC32,
  applyBpsPatch,
  detectGbaRom,
  formatCrc32,
} from "~/lib/bps-patcher";
import { PATCH_RELEASE, readLocalPatch } from "~/lib/local-patch";
import { extractGbaFromZip } from "~/lib/rom-archive";
import {
  clearStoredCartridge,
  getAutoBootPref,
  listStoredCartridges,
  loadStoredCartridge,
  saveStoredCartridge,
  setAutoBootPref,
  type StoredCartridge,
} from "~/lib/rom-vault";
import { buildGameJsonLd, buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import { recordGamePlay } from "~/lib/storage";

export function meta() {
  const description =
    "Play Pokemon FireRed & LeafGreen+ 1.5.1 in your browser with a built-in 60 FPS mGBA WebAssembly handheld console, an optional local BPS patch, save states, fast-forward, and gamepad support.";
  return buildPageMeta({
    title: "Pokemon FRLG+ 1.5.1 Web GBA Emulator Console — GRames 2027",
    description,
    path: "/frlg",
    keywords:
      "Pokemon FRLG Plus 1.5.1, FireRed LeafGreen Plus web emulator, GBA emulator in browser, mGBA WebAssembly, BPS ROM patcher, GRames",
    jsonLd: buildGameJsonLd({
      name: "Pokemon FRLG+ 1.5.1 Handheld Console",
      description,
      path: "/frlg",
      genre: "Role-Playing / Retro Emulator",
    }),
  });
}

const FRLG_FEATURES = [
  {
    title: "FireRed / LeafGreen Switch",
    desc: "Toggle between FireRed and LeafGreen right inside the Key System to catch all version exclusives.",
  },
  {
    title: "Challenge & Easy Modes",
    desc: "BW2-style difficulty scaling with smarter teams, extra boss Pokemon, and optional badge boost toggle.",
  },
  {
    title: "Built-In Nuzlocke Mode",
    desc: "Official Nuzlocke ruleset switch built directly into the game engine.",
  },
  {
    title: "IV / EV & Quality of Life",
    desc: "Optional perfect IV / zero EV battle modes, No Free Heals toggle, and modern Kanto polish.",
  },
];

const CONTROLS = [
  { key: "Arrow Keys", action: "D-Pad" },
  { key: "Z / X", action: "A / B Buttons" },
  { key: "A / S", action: "L / R Shoulders" },
  { key: "Enter", action: "Start" },
  { key: "Shift", action: "Select" },
  { key: "Space", action: "Fast Forward" },
];

export default function FrlgConsoleRoute() {
  const [stored, setStored] = useState<StoredCartridge | null>(null);
  const [vaultList, setVaultList] = useState<StoredCartridge[]>([]);
  const [autoBoot, setAutoBoot] = useState<boolean>(true);
  const [loadingVault, setLoadingVault] = useState(true);
  const [activeRom, setActiveRom] = useState<{
    buffer: ArrayBuffer;
    name: string;
    crc32: string;
    isFrlgPlus: boolean;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [patch, setPatch] = useState<Uint8Array | null>(null);
  const [pending, setPending] = useState<File | null>(null);
  const patchPanel = useRef<HTMLElement | null>(null);
  const patchInput = useRef<HTMLInputElement | null>(null);
  const [isPatching, setIsPatching] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [coreRunning, setCoreRunning] = useState(false);
  const [frameKey, setFrameKey] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const bezelRef = useRef<HTMLDivElement | null>(null);

  const bootCartridge = useCallback(
    (cart: {
      buffer: ArrayBuffer;
      name: string;
      crc32: string;
      isFrlgPlus: boolean;
    }) => {
      sound.playSuccess();
      setCoreRunning(false);
      setActiveRom(cart);
      setFrameKey((k) => k + 1);
      recordGamePlay("frlg");
    },
    []
  );

  useEffect(() => {
    let active = true;
    const pref = getAutoBootPref();
    setAutoBoot(pref);
    Promise.all([loadStoredCartridge(), listStoredCartridges()]).then(
      ([cart, all]) => {
        if (!active) return;
        setStored(cart);
        setVaultList(all.filter((c) => c.id !== "frlg_featured"));
        setLoadingVault(false);
        if (cart && pref) {
          setStatusNote(
            `Auto-booting saved cartridge "${cart.name}" from your private browser vault.`
          );
          bootCartridge({
            buffer: cart.bytes,
            name: cart.name,
            crc32: cart.crc32,
            isFrlgPlus: cart.isFrlgPlus,
          });
        }
      }
    );
    return () => {
      active = false;
    };
  }, [bootCartridge]);

  // Handshake with public/emulator-frame.html
  useEffect(() => {
    if (!activeRom) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (
        event.data?.type === "grames-gba-ready" &&
        iframeRef.current?.contentWindow
      ) {
        const copy = activeRom.buffer.slice(0);
        iframeRef.current.contentWindow.postMessage(
          {
            type: "grames-load-rom",
            buffer: copy,
            name: activeRom.name,
          },
          window.location.origin,
          [copy]
        );
      } else if (event.data?.type === "grames-gba-started") {
        setCoreRunning(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [activeRom]);

  useEffect(() => {
    if (pending) patchPanel.current?.focus();
  }, [pending]);

  const choosePatch = async (file: File) => {
    if (isPatching) return;
    setErrorMsg(null);
    setStatusNote(null);
    setIsPatching(true);
    setPatch(null);
    try {
      setPatch(await readLocalPatch(file));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to open that patch."
      );
    } finally {
      setIsPatching(false);
    }
  };

  const handleRomFile = async (file: File, original = false) => {
    if (isPatching) return;
    if (file.name.toLowerCase().endsWith(".bps")) {
      await choosePatch(file);
      return;
    }
    setErrorMsg(null);
    setStatusNote(null);

    const lowerName = file.name.toLowerCase();
    const isZip = lowerName.endsWith(".zip");
    const isGba = lowerName.endsWith(".gba");

    if (!isGba && !isZip) {
      sound.playError();
      setErrorMsg("Please select a GBA cartridge (.gba or .zip).");
      return;
    }

    try {
      setIsPatching(true);
      const rawBuffer = await file.arrayBuffer();
      let sourceBytes = new Uint8Array(rawBuffer);
      let romFileName = file.name;

      if (isZip) {
        setStatusNote(`Extracting .gba cartridge from ${file.name}...`);
        const extracted = await extractGbaFromZip(sourceBytes);
        sourceBytes = extracted.bytes;
        romFileName = extracted.fileName;
      }

      const detection = detectGbaRom(sourceBytes);

      let finalBytes = sourceBytes;
      let finalName = romFileName.replace(/\.gba$/i, "");
      let finalCrc = detection.crc;
      let isFrlgPlus = false;

      if (patch && !original && detection.kind !== "firered-v1.0") {
        throw new Error(
          "This patch needs FireRed USA v1.0. Remove the patch to play another cartridge."
        );
      }
      if (detection.kind === "firered-v1.0" && !original) {
        if (!patch) {
          // Wait for an explicit choice before changing the player's vault.
          setPending(file);
          setStatusNote(null);
          return;
        }
        finalBytes = applyBpsPatch(sourceBytes, patch);
        finalName = "Pokemon-FRLG-Plus-1.5.1";
        finalCrc = formatCrc32(FRLG_PLUS_151_CRC32);
        isFrlgPlus = true;
        setStatusNote(
          "Patched to Pokemon FireRed & LeafGreen+ v1.5.1 (CRC32 964763C0) and saved privately for automatic playback!"
        );
      } else if (detection.kind === "frlg-plus-1.5.1") {
        finalName = "Pokemon-FRLG-Plus-1.5.1";
        isFrlgPlus = true;
        setStatusNote(
          "Detected pre-patched Pokemon FRLG+ v1.5.1 cartridge! Saved locally for automatic boot."
        );
      } else if (
        detection.kind === "leafgreen-v1.1" ||
        detection.kind === "leafgreen-v1.0"
      ) {
        setStatusNote(
          `Loaded ${romFileName} (Pokemon LeafGreen, CRC32 ${
            detection.crc
          }) directly in mGBA and saved for auto-boot! Note: the optional FRLG+ 1.5.1 patch specifically requires FireRed USA v1.0 (CRC32 ${formatCrc32(
            FIRERED_V1_0_CRC32
          )}).`
        );
      } else if (detection.kind === "firered-v1.1") {
        setStatusNote(
          `Loaded FireRed v1.1 (CRC32 ${
            detection.crc
          }) directly in mGBA and saved for auto-boot! Note: the FRLG+ 1.5.1 patch requires FireRed USA v1.0 (CRC32 ${formatCrc32(
            FIRERED_V1_0_CRC32
          )}).`
        );
      } else {
        const label = detection.header.title
          ? `${detection.header.title} • `
          : "";
        setStatusNote(
          `Loaded GBA cartridge (${label}${romFileName}, CRC32 ${detection.crc}) and saved privately for automatic boot.`
        );
      }

      const finalBuffer = finalBytes.slice().buffer;
      await saveStoredCartridge({
        name: finalName,
        crc32: finalCrc,
        isFrlgPlus,
        savedAt: Date.now(),
        bytes: finalBuffer,
      });

      const saved: StoredCartridge = {
        id: "frlg_featured",
        name: finalName,
        crc32: finalCrc,
        isFrlgPlus,
        savedAt: Date.now(),
        bytes: finalBuffer,
      };
      setPending(null);
      setPatch(null);
      setStored(saved);
      const updatedAll = await listStoredCartridges();
      setVaultList(updatedAll.filter((c) => c.id !== "frlg_featured"));
      bootCartridge({
        buffer: finalBuffer,
        name: finalName,
        crc32: finalCrc,
        isFrlgPlus,
      });
    } catch (err) {
      sound.playError();
      setStatusNote(null);
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load or patch GBA ROM."
      );
    } finally {
      setIsPatching(false);
    }
  };

  const handleDownloadPatched = () => {
    const src = activeRom?.buffer ?? stored?.bytes;
    if (!src) return;
    const blob = new Blob([src], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeRom?.name ?? stored?.name ?? "FRLG-Plus-1.5.1"}.gba`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEject = async () => {
    sound.playClick();
    setPending(null);
    setPatch(null);
    await clearStoredCartridge();
    setStored(null);
    setActiveRom(null);
    setCoreRunning(false);
    setStatusNote("Local cartridge ejected from browser storage.");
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

  return (
    <div className="space-y-6 pb-10">
      <GameHeader
        emoji="🔥"
        title="FRLG+ 1.5.1 Handheld"
        subtitle="Play a local GBA cartridge with mGBA. Optionally choose your own FRLG+ patch."
        badge="Featured Favorite"
        controlsHint="Arrows • Z/X • A/S • Enter • Gamepad"
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main 2027 Handheld Console Bezel */}
        <div className="lg:col-span-8">
          <section
            ref={patchPanel}
            tabIndex={-1}
            aria-labelledby="patch-heading"
            className="mb-4 scroll-mt-20 rounded-2xl border border-emerald-400/25 bg-emerald-400/5 p-4 text-sm focus:outline-2 focus:outline-emerald-300"
          >
            <h2 id="patch-heading" className="font-bold text-emerald-200">
              {pending ? "FireRed USA v1.0 ready" : "Optional FRLG+ patch"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-300" role="status">
              {patch ? (
                pending ? (
                  "Patch verified. Apply it to your cartridge below."
                ) : (
                  "Patch verified. Choose your FireRed USA v1.0 cartridge below."
                )
              ) : (
                <>
                  Get <code>frlgPlus.bps</code> from{" "}
                  <a
                    href={PATCH_RELEASE}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-emerald-200 underline underline-offset-2"
                  >
                    the author’s v1.5.1 release
                  </a>{" "}
                  and choose it here. Patching runs in your browser.
                  {pending
                    ? " Your existing save is unchanged."
                    : " Already patched? Load your cartridge directly."}
                </>
              )}
            </p>
            <input
              ref={patchInput}
              type="file"
              accept=".bps"
              className="hidden"
              aria-label="Local BPS patch"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void choosePatch(file);
              }}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isPatching}
                className="min-h-11 rounded-xl bg-emerald-300 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-200 disabled:opacity-60"
                onClick={() => {
                  if (patch && pending) void handleRomFile(pending);
                  else if (patch) {
                    setPatch(null);
                    setErrorMsg(null);
                  } else patchInput.current?.click();
                }}
              >
                {patch
                  ? pending
                    ? "Apply patch and play"
                    : "Remove patch"
                  : "Choose .bps file"}
              </button>
              {pending && (
                <>
                  <button
                    type="button"
                    disabled={isPatching}
                    className="min-h-11 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white"
                    onClick={() => void handleRomFile(pending, true)}
                  >
                    Play original
                  </button>
                  <button
                    type="button"
                    disabled={isPatching}
                    className="min-h-11 rounded-xl px-3 text-xs text-slate-300 hover:bg-white/10"
                    onClick={() => {
                      setPending(null);
                      setPatch(null);
                      setErrorMsg(null);
                    }}
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
            {errorMsg && (
              <p
                role="alert"
                className="mt-2 break-words text-xs text-rose-200"
              >
                {errorMsg}
              </p>
            )}
          </section>

          <div
            ref={bezelRef}
            className="relative overflow-hidden rounded-[2rem] border border-rose-500/30 bg-gradient-to-b from-[#161428] via-[#0e0d1c] to-[#090814] p-4 shadow-[0_24px_70px_-16px_rgba(244,63,94,0.35)] sm:p-6"
          >
            {/* Top Hardware Bar */}
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    activeRom
                      ? "bg-emerald-400 shadow-[0_0_12px_#34d399]"
                      : "bg-rose-500/70"
                  }`}
                />
                <span className="font-display text-xs font-bold tracking-[0.2em] text-slate-300 uppercase">
                  GRames SP • mGBA Core
                </span>
                {activeRom?.isFrlgPlus && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                    <Flame className="h-3 w-3 text-rose-400" />
                    <Leaf className="h-3 w-3 text-emerald-400" />
                    FRLG+ 1.5.1
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoBoot;
                    setAutoBoot(next);
                    setAutoBootPref(next);
                    sound.playClick();
                  }}
                  title="Automatically boot your saved cartridge when opening this page"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    autoBoot
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                      : "border-white/12 bg-white/5 text-slate-400 hover:text-white"
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  <span>Auto-Boot: {autoBoot ? "ON" : "OFF"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isPatching}
                  title="Load a .gba or .zip cartridge"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:text-white"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Load .gba/.zip</span>
                </button>
                {(activeRom || stored) && (
                  <button
                    type="button"
                    onClick={handleDownloadPatched}
                    title="Export .gba cartridge"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-emerald-400/40 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Export</span>
                  </button>
                )}
                {activeRom && (
                  <button
                    type="button"
                    onClick={handleFullscreen}
                    title="Toggle fullscreen console"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-rose-400/50 hover:text-white"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Fullscreen</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3:2 GBA Screen Viewport */}
            <div
              className={`relative w-full overflow-hidden rounded-2xl border-4 border-black/80 bg-[#05050d] shadow-inner ${
                activeRom ? "aspect-[3/2]" : "min-h-80"
              }`}
            >
              {activeRom ? (
                <iframe
                  key={frameKey}
                  ref={iframeRef}
                  src="/emulator-frame.html"
                  title="GRames GBA Emulator"
                  allow="autoplay; fullscreen; gamepad; screen-wake-lock"
                  className="h-full w-full border-0"
                />
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleRomFile(file);
                  }}
                  className={`flex min-h-80 w-full flex-col items-center justify-center p-4 text-center transition sm:p-6 ${
                    isDragging
                      ? "bg-rose-500/20 ring-2 ring-inset ring-rose-400"
                      : "bg-[radial-gradient(circle_at_50%_30%,rgba(244,63,94,0.16),rgba(16,185,129,0.08)_45%,#06060f_85%)]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/20 text-2xl">
                      🔥
                    </span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/20 text-2xl">
                      🍃
                    </span>
                  </div>

                  <h2 className="font-display mt-4 text-xl font-bold text-white sm:text-2xl">
                    Pokemon FireRed &amp; LeafGreen+ v1.5.1
                  </h2>

                  {loadingVault ? (
                    <p className="mt-2 text-xs text-slate-400">
                      Checking local cartridge vault...
                    </p>
                  ) : stored ? (
                    <>
                      <p className="mt-1.5 max-w-md text-xs text-slate-300 sm:text-sm">
                        Cartridge{" "}
                        <strong className="text-emerald-300">
                          {stored.name}
                        </strong>{" "}
                        is cached locally in your browser with SRAM saves
                        intact.
                      </p>
                      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            bootCartridge({
                              buffer: stored.bytes,
                              name: stored.name,
                              crc32: stored.crc32,
                              isFrlgPlus: stored.isFrlgPlus,
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 via-orange-500 to-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-rose-500/30 transition hover:scale-[1.02] hover:brightness-110"
                        >
                          <Play className="h-4 w-4 fill-slate-950" />
                          Power On &amp; Resume
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-xs font-semibold text-white transition hover:bg-white/15"
                        >
                          <Upload className="h-4 w-4" />
                          Load Different .gba / .zip
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
                        Select a personal{" "}
                        <strong className="text-white">.gba or .zip</strong>{" "}
                        cartridge. Your browser remembers it for future visits.
                      </p>

                      <button
                        type="button"
                        disabled={isPatching}
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 via-orange-500 to-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-rose-500/30 transition hover:scale-[1.02] hover:brightness-110 disabled:opacity-50"
                      >
                        <Upload className="h-4 w-4" />
                        {isPatching
                          ? "Loading Cartridge..."
                          : "Select or Drop .gba / .zip ROM"}
                      </button>

                      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        <span>
                          100% client-side. Your ROM &amp; saves stay private in
                          your browser.
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".gba,.zip"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleRomFile(file);
                  e.target.value = "";
                }}
              />
            </div>

            {/* Bottom Console Footer Strip */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-400">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Cpu className="h-3.5 w-3.5 text-rose-400" />
                  {coreRunning ? "60 FPS mGBA Active" : "Standby"}
                </span>
                {(activeRom || stored) && (
                  <span className="font-mono-num inline-flex items-center gap-1 text-emerald-300">
                    <HardDrive className="h-3.5 w-3.5" />
                    CRC32: {activeRom?.crc32 ?? stored?.crc32}
                  </span>
                )}
              </div>

              {stored && (
                <button
                  type="button"
                  onClick={() => void handleEject()}
                  className="inline-flex cursor-pointer items-center gap-1 text-slate-400 transition hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eject Cached ROM
                </button>
              )}
            </div>
          </div>

          {/* Live Patch / Error Feedback */}
          {statusNote && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{statusNote}</span>
            </div>
          )}
          {vaultList.length > 1 && (
            <div className="glass-panel mt-4 rounded-2xl p-4">
              <div className="text-xs font-bold tracking-wider text-slate-300 uppercase">
                Your Private Browser Cartridge Shelf ({vaultList.length})
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {vaultList.map((cart) => (
                  <button
                    key={cart.id}
                    type="button"
                    onClick={() => {
                      void saveStoredCartridge({
                        name: cart.name,
                        crc32: cart.crc32,
                        isFrlgPlus: cart.isFrlgPlus,
                        savedAt: Date.now(),
                        bytes: cart.bytes,
                      });
                      setStored(cart);
                      bootCartridge({
                        buffer: cart.bytes,
                        name: cart.name,
                        crc32: cart.crc32,
                        isFrlgPlus: cart.isFrlgPlus,
                      });
                    }}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      activeRom?.crc32 === cart.crc32
                        ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                        : "border-white/12 bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {cart.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side Panel: Controls & FRLG+ Guide */}
        <div className="space-y-5 lg:col-span-4">
          {/* Controls */}
          <section className="glass-panel rounded-3xl p-5">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-rose-400" />
              <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase">
                Console Controls
              </h2>
            </div>
            <div className="mt-3.5 space-y-2">
              {CONTROLS.map((c) => (
                <div
                  key={c.action}
                  className="flex items-center justify-between rounded-xl border border-white/8 bg-black/25 px-3 py-2 text-xs"
                >
                  <span className="text-slate-300">{c.action}</span>
                  <kbd className="font-mono-num rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {c.key}
                  </kbd>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
              <Gamepad2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                USB &amp; Bluetooth controllers work automatically. Use the
                console bar for Save States &amp; SRAM export.
              </span>
            </div>
          </section>

          {/* FRLG+ 1.5.1 Highlights */}
          <section className="glass-panel rounded-3xl p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase">
                FRLG+ 1.5.1 Highlights
              </h2>
            </div>
            <div className="mt-3.5 space-y-2.5">
              {FRLG_FEATURES.map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-xl border border-white/8 bg-white/[0.03] p-3"
                >
                  <div className="font-display text-xs font-bold text-white">
                    {feat.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {feat.desc}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-3 text-[11px] text-slate-500">
              Patch by Deokishisu for{" "}
              <a
                href={PATCH_RELEASE}
                target="_blank"
                rel="noreferrer"
                className="text-emerald-300 underline hover:text-emerald-200"
              >
                FRLG-Plus v1.5.1
              </a>
              .
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
