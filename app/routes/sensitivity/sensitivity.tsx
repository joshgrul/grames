import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  Crosshair,
  Gauge,
  Info,
  Mouse,
  Ruler,
  Search,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { GameHeader } from "~/components/GameHeader";
import {
  ASPECT_RATIOS,
  FPS_GAMES,
  R6_DEFAULT_MULTIPLIER,
  R6_PRO_KIXSTAR_MULTIPLIER,
  WINDOWS_POINTER_SPEEDS,
  buildAccelCurveSamples,
  calculateSensitivityMetrics,
  convertSensitivity,
  createDefaultFpsProfile,
  evaluateAccelMultiplier,
  formatSensNumber,
  getGameById,
  loadSharedFpsProfile,
  saveSharedFpsProfile,
  sensitivityForInches360,
  type AccelMode,
  type ConversionMethod,
  type SharedFpsProfile,
} from "~/lib/fps-sensitivity";
import { buildGameJsonLd, buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import { recordGamePlay, unlockAchievement } from "~/lib/storage";

export function meta() {
  const description =
    "Calculate exact FPS inches/360° and cm/360° mouse sensitivity across 16 popular shooters (VALORANT, CS2, Overwatch 2, Apex Legends, Call of Duty, Fortnite, R6 Siege, Marvel Rivals, THE FINALS, PUBG) with DPI, Windows pointer speed, Raw Input, mouse acceleration curves, and 0% Monitor Distance FOV matching.";
  return buildPageMeta({
    title: "FPS Inches/360° & cm/360° Sensitivity Calculator — GRames 2027",
    description,
    path: "/sensitivity",
    keywords:
      "inches per 360 calculator, cm per 360 calculator, FPS sensitivity converter, Valorant to CS2 sensitivity, mouse DPI eDPI calculator, Windows pointer speed 6/11, raw input, mouse acceleration curve, 0% monitor distance match",
    jsonLd: buildGameJsonLd({
      name: "GRames FPS Inches/360° Sensitivity Calculator",
      description,
      path: "/sensitivity",
      genre: "FPS Utility / Esports Calculator",
    }),
  });
}

const DPI_PRESETS = [400, 800, 1200, 1600, 3200];
const RESOLUTIONS = [
  { label: "1920×1080 (1080p)", width: 1920 },
  { label: "2560×1440 (1440p)", width: 2560 },
  { label: "3840×2160 (4K)", width: 3840 },
];

const MOUSEPADS = [
  { label: "Medium (32 cm / 12.6\")", cm: 32 },
  { label: "Large (45 cm / 17.7\")", cm: 45 },
  { label: "XL Esports (49 cm / 19.3\")", cm: 49 },
  { label: "Deskmat (90 cm / 35.4\")", cm: 90 },
];

export default function SensitivityCalculatorRoute() {
  const [searchParams] = useSearchParams();
  const [profile, setProfile] = useState<SharedFpsProfile>(() =>
    createDefaultFpsProfile()
  );
  const [targetGameId, setTargetGameId] = useState<string>("cs2");
  const [targetDpi, setTargetDpi] = useState<number>(800);
  const [sameTargetDpi, setSameTargetDpi] = useState<boolean>(true);
  const [targetFov, setTargetFov] = useState<number>(90);
  const [targetR6Multiplier, setTargetR6Multiplier] = useState<number>(
    R6_DEFAULT_MULTIPLIER
  );
  const [conversionMethod, setConversionMethod] =
    useState<ConversionMethod>("distance360");
  const [aspectId, setAspectId] = useState<string>("16:9");
  const [resWidth, setResWidth] = useState<number>(1920);
  const [padIndex, setPadIndex] = useState<number>(2); // XL 49cm default
  const [tableFilter, setTableFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const recordedVisitRef = useRef(false);

  // Hydrate from URL params or shared localStorage profile
  useEffect(() => {
    const base = loadSharedFpsProfile();
    const qGame = searchParams.get("game");
    const qDpi = Number(searchParams.get("dpi"));
    const qSens = Number(searchParams.get("sens"));
    const qFov = Number(searchParams.get("fov"));
    const qRaw = searchParams.get("raw");
    const qNotch = Number(searchParams.get("wps"));

    const next: SharedFpsProfile = { ...base };
    if (qGame && FPS_GAMES.some((g) => g.id === qGame)) {
      next.gameId = qGame;
      next.fov = getGameById(qGame).defaultFov;
    }
    if (Number.isFinite(qDpi) && qDpi >= 50 && qDpi <= 30000) {
      next.dpi = qDpi;
    }
    if (Number.isFinite(qSens) && qSens > 0 && qSens <= 500) {
      next.sensitivity = qSens;
    }
    if (Number.isFinite(qFov) && qFov >= 50 && qFov <= 140) {
      next.fov = qFov;
    }
    if (qRaw === "0" || qRaw === "false") next.rawInput = false;
    else if (qRaw === "1" || qRaw === "true") next.rawInput = true;
    if (Number.isFinite(qNotch) && qNotch >= 1 && qNotch <= 11) {
      next.windowsNotch = Math.round(qNotch);
    }

    setProfile(next);
    setTargetDpi(next.dpi);
    const defaultTarget = next.gameId === "cs2" ? "valorant" : "cs2";
    setTargetGameId(defaultTarget);
    setTargetFov(getGameById(defaultTarget).defaultFov);
    setHydrated(true);

    if (!recordedVisitRef.current) {
      recordedVisitRef.current = true;
      recordGamePlay("sensitivity", (stats) => {
        unlockAchievement(stats, "sens_scientist");
      });
    }
  }, [searchParams]);

  useEffect(() => {
    if (!hydrated) return;
    saveSharedFpsProfile(profile);
  }, [hydrated, profile]);

  const effectiveTargetDpi = sameTargetDpi ? profile.dpi : targetDpi;
  const aspectRatio =
    ASPECT_RATIOS.find((a) => a.id === aspectId)?.ratio ?? 16 / 9;
  const sourceGame = useMemo(() => getGameById(profile.gameId), [profile.gameId]);
  const targetGame = useMemo(() => getGameById(targetGameId), [targetGameId]);

  const effectiveRawInput = sourceGame.rawInputForced ? true : profile.rawInput;

  const sourceMetrics = useMemo(
    () =>
      calculateSensitivityMetrics({
        gameId: profile.gameId,
        dpi: profile.dpi,
        sensitivity: profile.sensitivity,
        rawInput: effectiveRawInput,
        windowsNotch: profile.windowsNotch,
        customYaw: profile.customYaw,
        r6Multiplier: profile.r6Multiplier,
        fov: profile.fov,
        aspectRatio,
        horizontalResolution: resWidth,
      }),
    [profile, effectiveRawInput, aspectRatio, resWidth]
  );

  const headToHead = useMemo(
    () =>
      convertSensitivity(sourceMetrics, targetGameId, {
        targetDpi: effectiveTargetDpi,
        targetFov,
        aspectRatio,
        method: conversionMethod,
        targetRawInput: targetGame.rawInputForced ? true : profile.rawInput,
        targetWindowsNotch: profile.windowsNotch,
        targetR6Multiplier,
      }),
    [
      sourceMetrics,
      targetGameId,
      effectiveTargetDpi,
      targetFov,
      aspectRatio,
      conversionMethod,
      targetGame.rawInputForced,
      profile.rawInput,
      profile.windowsNotch,
      targetR6Multiplier,
    ]
  );

  const allConversions = useMemo(
    () =>
      FPS_GAMES.map((g) =>
        convertSensitivity(sourceMetrics, g.id, {
          targetDpi: effectiveTargetDpi,
          targetFov: g.defaultFov,
          aspectRatio,
          method: conversionMethod,
          targetRawInput: g.rawInputForced ? true : profile.rawInput,
          targetWindowsNotch: profile.windowsNotch,
          targetR6Multiplier: g.supportsR6Multiplier
            ? profile.r6Multiplier
            : undefined,
        })
      ),
    [
      sourceMetrics,
      effectiveTargetDpi,
      aspectRatio,
      conversionMethod,
      profile.rawInput,
      profile.windowsNotch,
      profile.r6Multiplier,
    ]
  );

  const filteredConversions = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    return allConversions.filter((row) => {
      const catOk =
        categoryFilter === "All" || row.game.category === categoryFilter;
      const searchOk =
        !q ||
        row.game.name.toLowerCase().includes(q) ||
        row.game.engine.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [allConversions, categoryFilter, tableFilter]);

  const accelConfig = useMemo(
    () => ({
      mode: profile.accelMode,
      linearSlope: profile.accelSlope,
      offsetInPerSec: profile.accelOffset,
      capMultiplier: profile.accelCap,
    }),
    [
      profile.accelMode,
      profile.accelSlope,
      profile.accelOffset,
      profile.accelCap,
    ]
  );

  const accelSamples = useMemo(
    () =>
      buildAccelCurveSamples(
        sourceMetrics.inchesPer360,
        accelConfig,
        effectiveRawInput
      ),
    [sourceMetrics.inchesPer360, accelConfig, effectiveRawInput]
  );

  const slowAccelMult = evaluateAccelMultiplier(4, accelConfig, effectiveRawInput);
  const medAccelMult = evaluateAccelMultiplier(15, accelConfig, effectiveRawInput);
  const fastAccelMult = evaluateAccelMultiplier(35, accelConfig, effectiveRawInput);

  const handleSourceGameChange = (nextId: string) => {
    const nextGame = getGameById(nextId);
    setProfile((prev) => ({
      ...prev,
      gameId: nextId,
      fov: nextGame.defaultFov,
      sensitivity: nextGame.defaultSens,
      customYaw: nextGame.supportsCustomYaw ? nextGame.yaw : prev.customYaw,
    }));
  };

  const handleTargetGameChange = (nextId: string) => {
    const nextGame = getGameById(nextId);
    setTargetGameId(nextId);
    setTargetFov(nextGame.defaultFov);
  };

  const handleSwapGames = () => {
    sound.playClick();
    const oldSourceId = profile.gameId;
    const oldSourceFov = profile.fov;
    setProfile((prev) => ({
      ...prev,
      gameId: targetGameId,
      dpi: effectiveTargetDpi,
      sensitivity: Number(formatSensNumber(headToHead.sensitivity)),
      fov: targetFov,
    }));
    setTargetGameId(oldSourceId);
    setTargetFov(oldSourceFov);
  };

  const handleReverseInches = (targetInches: number) => {
    if (!Number.isFinite(targetInches) || targetInches < 0.5 || targetInches > 200) {
      return;
    }
    const solved = sensitivityForInches360(
      profile.gameId,
      profile.dpi,
      targetInches,
      {
        rawInput: effectiveRawInput,
        windowsNotch: profile.windowsNotch,
        customYaw: profile.customYaw,
        r6Multiplier: profile.r6Multiplier,
      }
    );
    setProfile((prev) => ({
      ...prev,
      sensitivity: Number(formatSensNumber(solved)),
    }));
  };

  const copyValue = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      sound.playClick();
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1500);
    } catch {
      // Clipboard blocked in non-secure context
    }
  };

  const selectedPad = MOUSEPADS[padIndex] ?? MOUSEPADS[2];
  const padWidthCm = selectedPad.cm;
  const pct180 = Math.min(100, (sourceMetrics.cmPer180 / padWidthCm) * 100);
  const pct360 = Math.min(100, (sourceMetrics.cmPer360 / padWidthCm) * 100);

  // Spectrum position on 10cm (ultra-fast) to 85cm (ultra-low) scale
  const cmToSpectrumPct = (cm: number) =>
    Math.max(0, Math.min(100, ((cm - 10) / 75) * 100));
  const userSpecPct = cmToSpectrumPct(sourceMetrics.cmPer360);
  const proMinPct = cmToSpectrumPct(sourceGame.proRangeCm360[0]);
  const proMaxPct = cmToSpectrumPct(sourceGame.proRangeCm360[1]);
  const proMedPct = cmToSpectrumPct(sourceGame.proMedianCm360);

  const trainSourceHref = `/aim?game=${encodeURIComponent(profile.gameId)}&dpi=${profile.dpi}&sens=${profile.sensitivity}&fov=${profile.fov}&raw=${effectiveRawInput ? "1" : "0"}&wps=${profile.windowsNotch}`;
  const trainTargetHref = `/aim?game=${encodeURIComponent(targetGameId)}&dpi=${effectiveTargetDpi}&sens=${formatSensNumber(headToHead.sensitivity)}&fov=${targetFov}&raw=${(targetGame.rawInputForced ? true : profile.rawInput) ? "1" : "0"}&wps=${profile.windowsNotch}`;

  const eppActive = profile.accelMode === "windows-epp" && !effectiveRawInput;
  const rawAccelActive = profile.accelMode === "rawaccel-linear";

  // SVG Acceleration Graph Geometry
  const graphW = 420;
  const graphH = 148;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const maxMultY = Math.max(
    2.5,
    ...accelSamples.map((p) => p.multiplier + 0.25)
  );
  const xForSpeed = (v: number) =>
    padL + (v / 40) * (graphW - padL - padR);
  const yForMult = (m: number) =>
    graphH - padB - (m / maxMultY) * (graphH - padT - padB);
  const curvePath = accelSamples
    .map(
      (pt, i) =>
        `${i === 0 ? "M" : "L"} ${xForSpeed(pt.speedInPerSec).toFixed(1)} ${yForMult(pt.multiplier).toFixed(1)}`
    )
    .join(" ");

  return (
    <div className="space-y-6 pb-12">
      <GameHeader
        emoji="📐"
        title="Inches/360° Sensitivity Calculator"
        subtitle="Exact physical turn distance, cross-game sensitivity conversion, Windows Pointer Speed, Raw Input, Mouse Accel curves, and 0% MDV FOV matching across 16 popular FPS titles."
        badge="16 FPS Engines"
        actions={
          <Link
            to={trainSourceHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-md shadow-cyan-500/25 transition hover:brightness-110"
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>Open Aim Trainer</span>
          </Link>
        }
      />

      {/* PRIMARY METRICS HERO STRIP */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/18 via-[#101428] to-[#0a0c1b] p-5 shadow-lg shadow-cyan-500/10">
          <div className="flex items-center justify-between text-xs font-bold tracking-wider text-cyan-300 uppercase">
            <span>Inches / 360°</span>
            <Ruler className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-2 text-4xl font-black text-white">
            {sourceMetrics.inchesPer360.toFixed(2)}
            <span className="ml-1 text-lg font-semibold text-cyan-300">in</span>
          </div>
          <div className="font-mono-num mt-1.5 text-xs text-slate-300">
            180° swipe:{" "}
            <strong className="text-white">
              {sourceMetrics.inchesPer180.toFixed(2)}&quot;
            </strong>
          </div>
        </div>

        <div className="rounded-3xl border border-violet-400/35 bg-gradient-to-br from-violet-500/18 via-[#12112a] to-[#0a0c1b] p-5 shadow-lg shadow-violet-500/10">
          <div className="flex items-center justify-between text-xs font-bold tracking-wider text-violet-300 uppercase">
            <span>cm / 360°</span>
            <Gauge className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-2 text-4xl font-black text-white">
            {sourceMetrics.cmPer360.toFixed(2)}
            <span className="ml-1 text-lg font-semibold text-violet-300">cm</span>
          </div>
          <div className="font-mono-num mt-1.5 text-xs text-slate-300">
            180° swipe:{" "}
            <strong className="text-white">
              {sourceMetrics.cmPer180.toFixed(2)} cm
            </strong>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-bold tracking-wider text-emerald-300 uppercase">
            <span>eDPI ({sourceGame.shortName})</span>
            <Mouse className="h-4 w-4" />
          </div>
          <div className="font-mono-num mt-2 text-3xl font-black text-white">
            {sourceMetrics.edpi >= 100
              ? Math.round(sourceMetrics.edpi).toLocaleString()
              : sourceMetrics.edpi.toFixed(1)}
          </div>
          <div className="font-mono-num mt-1.5 text-xs text-slate-400">
            {sourceMetrics.degreesPerInch.toFixed(1)}°/in •{" "}
            {sourceMetrics.degreesPerCm.toFixed(1)}°/cm
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-bold tracking-wider text-amber-300 uppercase">
            <span>Sensor Precision</span>
            {sourceMetrics.pixelSkipWarning ? (
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            )}
          </div>
          <div className="font-mono-num mt-2 text-2xl font-black text-white">
            {sourceMetrics.degreesPerCount.toFixed(4)}°
            <span className="ml-1 text-xs font-medium text-slate-400">
              /count
            </span>
          </div>
          <div className="mt-1.5 text-xs">
            {sourceMetrics.pixelSkipWarning ? (
              <span className="font-semibold text-amber-300">
                Coarse ({sourceMetrics.pixelSkipRatio.toFixed(2)} px/count) —
                raise DPI &amp; lower sens
              </span>
            ) : (
              <span className="font-semibold text-emerald-300">
                Sub-pixel crisp ({sourceMetrics.pixelSkipRatio.toFixed(2)} px/count
                @ {resWidth}px)
              </span>
            )}
          </div>
        </div>
      </section>

      {/* MAIN INPUTS + CONVERTER GRID */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Mouse, OS, Raw Input, Accel & FOV Inputs */}
        <section className="glass-panel space-y-5 rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-base font-bold text-white sm:text-lg">
                Your Current Setup
              </h2>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono-num text-[11px] text-slate-300">
              Yaw: {sourceMetrics.effectiveYaw.toFixed(6)}°
            </span>
          </div>

          {/* Game + Sensitivity */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="calc-source-game"
                className="block text-xs font-semibold text-slate-300"
              >
                Source Game
              </label>
              <select
                id="calc-source-game"
                value={profile.gameId}
                onChange={(e) => handleSourceGameChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-3 py-2.5 text-sm font-medium text-white"
              >
                {FPS_GAMES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.engine})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-source-sens"
                className="block text-xs font-semibold text-slate-300"
              >
                In-Game Sensitivity{" "}
                {sourceGame.sensUnit ? `(${sourceGame.sensUnit})` : ""}
              </label>
              <input
                id="calc-source-sens"
                type="number"
                min={0.001}
                max={500}
                step={sourceGame.sensStep}
                value={profile.sensitivity}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val > 0) {
                    setProfile((p) => ({ ...p, sensitivity: val }));
                  }
                }}
                className="font-mono-num mt-1.5 w-full rounded-xl border border-cyan-400/35 bg-[#0a0c1b] px-3 py-2.5 text-sm font-bold text-cyan-300"
              />
            </div>
          </div>

          {/* DPI + Direct Reverse Target */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="calc-dpi"
                className="block text-xs font-semibold text-slate-300"
              >
                Mouse DPI (CPI)
              </label>
              <input
                id="calc-dpi"
                type="number"
                min={50}
                max={30000}
                step={50}
                value={profile.dpi}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= 50) {
                    setProfile((p) => ({ ...p, dpi: Math.min(30000, Math.round(v)) }));
                  }
                }}
                className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-3 py-2.5 text-sm font-bold text-white"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {DPI_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, dpi: d }))}
                    className={`font-mono-num cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                      profile.dpi === d
                        ? "border border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                        : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="calc-reverse-in360"
                className="block text-xs font-semibold text-slate-300"
              >
                Reverse Solve: Target Inches / 360°
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <div className="relative">
                  <input
                    id="calc-reverse-in360"
                    type="number"
                    min={1}
                    max={150}
                    step={0.25}
                    value={Number(sourceMetrics.inchesPer360.toFixed(2))}
                    onChange={(e) => handleReverseInches(Number(e.target.value))}
                    className="font-mono-num w-full rounded-xl border border-white/15 bg-[#0a0c1b] py-2.5 pr-8 pl-3 text-sm font-bold text-white"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[11px] text-slate-400">
                    in
                  </span>
                </div>
                <div className="relative">
                  <input
                    aria-label="Target centimeters per 360"
                    type="number"
                    min={2}
                    max={380}
                    step={0.5}
                    value={Number(sourceMetrics.cmPer360.toFixed(1))}
                    onChange={(e) =>
                      handleReverseInches(Number(e.target.value) / 2.54)
                    }
                    className="font-mono-num w-full rounded-xl border border-white/15 bg-[#0a0c1b] py-2.5 pr-8 pl-3 text-sm font-bold text-violet-300"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[11px] text-slate-400">
                    cm
                  </span>
                </div>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Type a desired turn distance to solve for exact in-game sens.
              </p>
            </div>
          </div>

          {/* Game-specific advanced yaw / R6 multiplier */}
          {sourceGame.supportsCustomYaw && (
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="calc-custom-yaw"
                  className="text-xs font-semibold text-slate-200"
                >
                  Source Engine <code className="text-cyan-300">m_yaw</code>
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, customYaw: 0.022 }))}
                    className={`font-mono-num cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                      Math.abs(profile.customYaw - 0.022) < 0.0001
                        ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                        : "bg-white/5 text-slate-400 border border-white/10"
                    }`}
                  >
                    Default 0.022
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, customYaw: 0.0165 }))}
                    className={`font-mono-num cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                      Math.abs(profile.customYaw - 0.0165) < 0.0001
                        ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                        : "bg-white/5 text-slate-400 border border-white/10"
                    }`}
                  >
                    4:3 Stretched 0.0165
                  </button>
                </div>
              </div>
              <input
                id="calc-custom-yaw"
                type="number"
                min={0.001}
                max={0.2}
                step={0.0005}
                value={profile.customYaw}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v > 0) {
                    setProfile((p) => ({ ...p, customYaw: v }));
                  }
                }}
                className="font-mono-num mt-2 w-full rounded-xl border border-white/12 bg-[#0a0c1b] px-3 py-1.5 text-xs font-bold text-white"
              />
            </div>
          )}

          {sourceGame.supportsR6Multiplier && (
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="calc-r6-mult"
                  className="text-xs font-semibold text-slate-200"
                >
                  R6{" "}
                  <code className="text-cyan-300">
                    MouseSensitivityMultiplierUnit
                  </code>
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setProfile((p) => ({
                        ...p,
                        r6Multiplier: R6_DEFAULT_MULTIPLIER,
                      }))
                    }
                    className={`font-mono-num cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                      Math.abs(profile.r6Multiplier - R6_DEFAULT_MULTIPLIER) < 0.0001
                        ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                        : "bg-white/5 text-slate-400 border border-white/10"
                    }`}
                  >
                    Default 0.02
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setProfile((p) => ({
                        ...p,
                        r6Multiplier: R6_PRO_KIXSTAR_MULTIPLIER,
                      }))
                    }
                    className={`font-mono-num cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                      Math.abs(profile.r6Multiplier - R6_PRO_KIXSTAR_MULTIPLIER) <
                      0.0001
                        ? "bg-violet-500/20 text-violet-200 border border-violet-400/40"
                        : "bg-white/5 text-slate-400 border border-white/10"
                    }`}
                  >
                    Pro 0.00223 (Kixstar)
                  </button>
                </div>
              </div>
              <input
                id="calc-r6-mult"
                type="number"
                min={0.0001}
                max={0.1}
                step={0.0001}
                value={profile.r6Multiplier}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v > 0) {
                    setProfile((p) => ({ ...p, r6Multiplier: v }));
                  }
                }}
                className="font-mono-num mt-2 w-full rounded-xl border border-white/12 bg-[#0a0c1b] px-3 py-1.5 text-xs font-bold text-white"
              />
            </div>
          )}

          {/* RAW INPUT & WINDOWS POINTER SPEED */}
          <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <ShieldCheck
                    className={`h-4 w-4 ${
                      effectiveRawInput ? "text-emerald-400" : "text-amber-400"
                    }`}
                  />
                  Raw Input (WM_INPUT)
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {sourceGame.rawInputForced
                    ? `${sourceGame.shortName} enforces Raw Input natively — OS pointer speed & Windows EPP are bypassed.`
                    : effectiveRawInput
                      ? "Bypassing Windows pointer speed & Enhance Pointer Precision (1.0× exact USB counts)."
                      : "Raw Input OFF — Windows desktop pointer speed and EPP scale your in-game turn distance!"}
                </p>
              </div>

              <button
                type="button"
                disabled={sourceGame.rawInputForced}
                onClick={() =>
                  setProfile((p) => ({ ...p, rawInput: !p.rawInput }))
                }
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-75 ${
                  effectiveRawInput
                    ? "border border-emerald-400/45 bg-emerald-500/20 text-emerald-200"
                    : "border border-amber-400/45 bg-amber-500/20 text-amber-200"
                }`}
              >
                {effectiveRawInput ? "Raw Input: ON" : "Raw Input: OFF"}
              </button>
            </div>

            {/* Windows Pointer Speed Slider (1/11 to 11/11) */}
            <div
              className={`rounded-xl border p-3 transition ${
                effectiveRawInput
                  ? "border-white/8 bg-white/[0.02] opacity-60"
                  : profile.windowsNotch === 6
                    ? "border-emerald-400/25 bg-emerald-500/5"
                    : "border-amber-400/35 bg-amber-500/10"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="calc-wps-slider"
                  className="font-semibold text-slate-200"
                >
                  Windows Pointer Speed (Control Panel / Win11 1–20)
                </label>
                <span className="font-mono-num font-bold text-white">
                  {WINDOWS_POINTER_SPEEDS[profile.windowsNotch - 1]?.label} • Win11:{" "}
                  {WINDOWS_POINTER_SPEEDS[profile.windowsNotch - 1]?.win11Value}/20
                  {effectiveRawInput ? " (Bypassed)" : ""}
                </span>
              </div>
              <input
                id="calc-wps-slider"
                type="range"
                min={1}
                max={11}
                step={1}
                value={profile.windowsNotch}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    windowsNotch: Number(e.target.value),
                  }))
                }
                className="mt-2 w-full accent-cyan-400"
              />
              <div className="mt-1 flex justify-between font-mono-num text-[10px] text-slate-500">
                <span>1/11 (0.06×)</span>
                <span className="font-bold text-emerald-300">6/11 (1.0×)</span>
                <span>11/11 (3.5×)</span>
              </div>
              {!effectiveRawInput && profile.windowsNotch !== 6 && (
                <p className="mt-2 text-[11px] text-amber-200">
                  Warning: Running {profile.windowsNotch}/11 without Raw Input{" "}
                  {profile.windowsNotch < 6
                    ? "drops sensor counts"
                    : "artificially skips/interpolates counts"}
                  . Set Windows to 6/11 (10/20 in Win11) or turn Raw Input ON.
                </p>
              )}
            </div>
          </div>

          {/* FOV & MONITOR SPECS */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="calc-source-fov"
                  className="font-semibold text-slate-300"
                >
                  Source FOV ({sourceGame.fovType === "vertical" ? "vFOV" : sourceGame.fovType === "h4_3" ? "4:3 Hor+" : "16:9 hFOV"})
                </label>
                <span className="font-mono-num font-bold text-white">
                  {profile.fov}°
                </span>
              </div>
              <input
                id="calc-source-fov"
                type="range"
                min={sourceGame.minFov}
                max={sourceGame.maxFov}
                step={1}
                disabled={sourceGame.fovLocked}
                value={profile.fov}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, fov: Number(e.target.value) }))
                }
                className="mt-2 w-full accent-violet-400 disabled:opacity-50"
              />
              <div className="font-mono-num mt-1 text-[10px] text-slate-400">
                True hFOV: {sourceMetrics.horizontalFovDeg.toFixed(1)}° • vFOV:{" "}
                {sourceMetrics.verticalFovDeg.toFixed(1)}°
              </div>
            </div>

            <div>
              <label
                htmlFor="calc-aspect"
                className="block text-xs font-semibold text-slate-300"
              >
                Monitor Aspect Ratio
              </label>
              <select
                id="calc-aspect"
                value={aspectId}
                onChange={(e) => setAspectId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-2.5 py-2 text-xs font-medium text-white"
              >
                {ASPECT_RATIOS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-resolution"
                className="block text-xs font-semibold text-slate-300"
              >
                Display Resolution
              </label>
              <select
                id="calc-resolution"
                value={resWidth}
                onChange={(e) => setResWidth(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-2.5 py-2 text-xs font-medium text-white"
              >
                {RESOLUTIONS.map((r) => (
                  <option key={r.width} value={r.width}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-2xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <span>
              <strong className="text-white">{sourceGame.shortName} Note:</strong>{" "}
              {sourceGame.notes}
            </span>
          </div>
        </section>

        {/* RIGHT COLUMN: Head-to-Head Game Converter + 0% MDV */}
        <section className="glass-panel flex flex-col justify-between space-y-5 rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 text-violet-400" />
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  Convert to Target Game
                </h2>
              </div>
              <button
                type="button"
                onClick={handleSwapGames}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-violet-400/40 hover:text-white"
              >
                <ArrowLeftRight className="h-3 w-3" />
                Swap
              </button>
            </div>

            <div>
              <label
                htmlFor="calc-target-game"
                className="block text-xs font-semibold text-slate-300"
              >
                Target Game
              </label>
              <select
                id="calc-target-game"
                value={targetGameId}
                onChange={(e) => handleTargetGameChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-3 py-2.5 text-sm font-medium text-white"
              >
                {FPS_GAMES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Conversion Method: 360° Distance vs 0% MDV */}
            <div>
              <span className="block text-xs font-semibold text-slate-300">
                Conversion Method
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConversionMethod("distance360")}
                  className={`cursor-pointer rounded-xl px-3 py-2 text-left text-xs transition ${
                    conversionMethod === "distance360"
                      ? "border border-cyan-400/50 bg-cyan-500/20 text-white"
                      : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="font-bold">360° Distance</div>
                  <div className="text-[10px] opacity-80">
                    Exact same in/360°
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setConversionMethod("mdv0")}
                  className={`cursor-pointer rounded-xl px-3 py-2 text-left text-xs transition ${
                    conversionMethod === "mdv0"
                      ? "border border-violet-400/50 bg-violet-500/20 text-white"
                      : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="font-bold">0% MDV (Focal)</div>
                  <div className="text-[10px] opacity-80">
                    Matches crosshair speed
                  </div>
                </button>
              </div>
            </div>

            {/* Target DPI + Target FOV */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="calc-target-dpi"
                    className="font-semibold text-slate-300"
                  >
                    Target DPI
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[10px] text-slate-400">
                    <input
                      type="checkbox"
                      checked={sameTargetDpi}
                      onChange={(e) => {
                        setSameTargetDpi(e.target.checked);
                        if (e.target.checked) setTargetDpi(profile.dpi);
                      }}
                      className="accent-cyan-400"
                    />
                    Same
                  </label>
                </div>
                <input
                  id="calc-target-dpi"
                  type="number"
                  min={50}
                  max={30000}
                  step={50}
                  disabled={sameTargetDpi}
                  value={effectiveTargetDpi}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v) && v >= 50) setTargetDpi(v);
                  }}
                  className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="calc-target-fov"
                    className="font-semibold text-slate-300"
                  >
                    Target FOV
                  </label>
                  <span className="font-mono-num text-white">{targetFov}°</span>
                </div>
                <input
                  id="calc-target-fov"
                  type="range"
                  min={targetGame.minFov}
                  max={targetGame.maxFov}
                  disabled={targetGame.fovLocked}
                  value={targetFov}
                  onChange={(e) => setTargetFov(Number(e.target.value))}
                  className="mt-3 w-full accent-violet-400 disabled:opacity-50"
                />
              </div>
            </div>

            {targetGame.supportsR6Multiplier && (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs">
                <span className="text-slate-300">R6 Target Multiplier</span>
                <div className="flex gap-1.5">
                  {[R6_DEFAULT_MULTIPLIER, R6_PRO_KIXSTAR_MULTIPLIER].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTargetR6Multiplier(m)}
                      className={`font-mono-num cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        Math.abs(targetR6Multiplier - m) < 0.0001
                          ? "bg-violet-500/25 text-violet-200 border border-violet-400/40"
                          : "bg-white/5 text-slate-400 border border-white/10"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Converted Output Spotlight */}
            <div className="rounded-2xl border border-violet-400/40 bg-gradient-to-br from-violet-600/20 via-[#121229] to-cyan-500/12 p-4">
              <div className="flex items-center justify-between text-xs text-violet-200">
                <span className="font-semibold uppercase">
                  {targetGame.shortName} Sensitivity
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void copyValue(
                      "head-to-head",
                      formatSensNumber(headToHead.sensitivity)
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                >
                  {copiedId === "head-to-head" ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-300" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <div className="font-mono-num mt-1.5 text-4xl font-black text-white">
                {formatSensNumber(headToHead.sensitivity)}
                {targetGame.sensUnit ?? ""}
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5 font-mono-num text-[11px]">
                <div>
                  <div className="text-slate-400">in/360°</div>
                  <div className="font-bold text-cyan-300">
                    {headToHead.inchesPer360.toFixed(2)}&quot;
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">cm/360°</div>
                  <div className="font-bold text-violet-300">
                    {headToHead.cmPer360.toFixed(1)} cm
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Target eDPI</div>
                  <div className="font-bold text-white">
                    {Math.round(headToHead.edpi).toLocaleString()}
                  </div>
                </div>
              </div>

              {conversionMethod === "mdv0" && (
                <div className="mt-2 text-[11px] text-violet-200/90">
                  0% MDV focal scale:{" "}
                  <strong className="font-mono-num">
                    {(headToHead.mdv0Factor * 100).toFixed(1)}%
                  </strong>{" "}
                  ({sourceMetrics.verticalFovDeg.toFixed(1)}° →{" "}
                  {headToHead.verticalFovDeg.toFixed(1)}° vFOV)
                </div>
              )}
            </div>
          </div>

          <Link
            to={trainTargetHref}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110"
          >
            <Crosshair className="h-4 w-4" />
            Test {targetGame.shortName} Sens in GRames Aim Trainer
          </Link>
        </section>
      </div>

      {/* MOUSEPAD SWIPE VISUALIZER + MOUSE ACCELERATION LAB */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Mousepad & Pro Benchmark Visualizer */}
        <section className="glass-panel space-y-5 rounded-3xl p-5 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-white sm:text-lg">
                Mousepad Swipe &amp; Pro Range
              </h2>
              <p className="text-xs text-slate-400">
                {sourceMetrics.aimStyle.label} — {sourceMetrics.aimStyle.detail}
              </p>
            </div>
            <select
              aria-label="Mousepad size"
              value={padIndex}
              onChange={(e) => setPadIndex(Number(e.target.value))}
              className="rounded-xl border border-white/15 bg-[#0a0c1b] px-2.5 py-1.5 text-xs font-semibold text-white"
            >
              {MOUSEPADS.map((p, idx) => (
                <option key={p.label} value={idx}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Physical Pad Ruler */}
          <div className="rounded-2xl border border-white/12 bg-[#080b18] p-4 space-y-3">
            <div className="flex items-center justify-between font-mono-num text-[11px] text-slate-400">
              <span>0 cm (Left Edge)</span>
              <span>
                Pad Width: {padWidthCm} cm ({(padWidthCm / 2.54).toFixed(1)}&quot;)
              </span>
            </div>

            {/* 180° Swipe Bar */}
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-emerald-300">
                  180° Quick Turn
                </span>
                <span className="font-mono-num text-white">
                  {sourceMetrics.inchesPer180.toFixed(2)}&quot; /{" "}
                  {sourceMetrics.cmPer180.toFixed(1)} cm
                  {sourceMetrics.cmPer180 > padWidthCm ? " (needs lift)" : " (fits 1 swipe)"}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                  style={{ width: `${pct180}%` }}
                />
              </div>
            </div>

            {/* 360° Full Rotation Bar */}
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-violet-300">
                  360° Full Rotation
                </span>
                <span className="font-mono-num text-white">
                  {sourceMetrics.inchesPer360.toFixed(2)}&quot; /{" "}
                  {sourceMetrics.cmPer360.toFixed(1)} cm
                  {sourceMetrics.cmPer360 > padWidthCm ? " (exceeds pad)" : " (fits pad)"}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-300"
                  style={{ width: `${pct360}%` }}
                />
              </div>
            </div>
          </div>

          {/* Pro Sensitivity Spectrum */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                {sourceGame.shortName} Pro Range ({sourceGame.proRangeCm360[0]}–
                {sourceGame.proRangeCm360[1]} cm • Median {sourceGame.proMedianCm360}{" "}
                cm)
              </span>
              <span className="font-mono-num font-bold text-cyan-300">
                You: {sourceMetrics.cmPer360.toFixed(1)} cm
              </span>
            </div>
            <div className="relative h-6 rounded-full border border-white/10 bg-black/40">
              {/* Pro shaded band */}
              <div
                className="absolute top-0 bottom-0 rounded-full bg-emerald-500/30 border border-emerald-400/40"
                style={{
                  left: `${proMinPct}%`,
                  width: `${Math.max(4, proMaxPct - proMinPct)}%`,
                }}
              />
              {/* Pro median tick */}
              <div
                title={`Pro Median: ${sourceGame.proMedianCm360} cm`}
                className="absolute top-0 bottom-0 w-0.5 bg-emerald-300"
                style={{ left: `${proMedPct}%` }}
              />
              {/* User position pin */}
              <div
                title={`Your Setup: ${sourceMetrics.cmPer360.toFixed(1)} cm`}
                className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-cyan-400 shadow-[0_0_12px_#22d3ee]"
                style={{ left: `${userSpecPct}%` }}
              />
            </div>
            <div className="flex justify-between font-mono-num text-[10px] text-slate-500">
              <span>10 cm (Ultra Fast)</span>
              <span>35 cm (Hybrid)</span>
              <span>60 cm (Tactical)</span>
              <span>85+ cm (Ultra Low)</span>
            </div>
          </div>
        </section>

        {/* Mouse Acceleration & Velocity Transfer Curve Lab */}
        <section className="glass-panel space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-base font-bold text-white sm:text-lg">
                Mouse Acceleration Lab
              </h2>
            </div>

            <div className="flex gap-1.5">
              {(
                [
                  { id: "off", label: "Off (1:1)" },
                  { id: "windows-epp", label: "Windows EPP" },
                  { id: "rawaccel-linear", label: "RawAccel" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setProfile((p) => ({
                      ...p,
                      accelMode: opt.id as AccelMode,
                    }))
                  }
                  className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    profile.accelMode === opt.id
                      ? "bg-amber-500/25 text-amber-200 border border-amber-400/50"
                      : "bg-white/5 text-slate-400 border border-white/10 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {profile.accelMode === "windows-epp" && effectiveRawInput && (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <strong>Raw Input is ON:</strong> Windows Enhance Pointer Precision
              is completely bypassed in {sourceGame.shortName}. Your curve stays
              flat at 1.0× ({sourceMetrics.inchesPer360.toFixed(2)} in/360°).
            </div>
          )}

          {eppActive && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-200">
              <strong>No fixed in/360° with EPP ON &amp; Raw Input OFF:</strong>{" "}
              Slow micro-aim drops to ~{(sourceMetrics.inchesPer360 / slowAccelMult).toFixed(1)}
              &quot;/360°, while fast flicks speed up to ~
              {(sourceMetrics.inchesPer360 / fastAccelMult).toFixed(1)}&quot;/360°.
              Disable EPP in Windows Mouse Settings for consistent muscle memory.
            </div>
          )}

          {rawAccelActive && (
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-black/25 p-3">
              <div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Slope</span>
                  <span className="font-mono-num text-amber-300">
                    {profile.accelSlope.toFixed(3)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.005}
                  max={0.1}
                  step={0.005}
                  value={profile.accelSlope}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      accelSlope: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full accent-amber-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Offset</span>
                  <span className="font-mono-num text-amber-300">
                    {profile.accelOffset} in/s
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={profile.accelOffset}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      accelOffset: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full accent-amber-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Cap</span>
                  <span className="font-mono-num text-amber-300">
                    {profile.accelCap.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={1.1}
                  max={3.0}
                  step={0.05}
                  value={profile.accelCap}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      accelCap: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full accent-amber-400"
                />
              </div>
            </div>
          )}

          {/* SVG Transfer Curve */}
          <div className="rounded-2xl border border-white/10 bg-[#070a17] p-3">
            <svg
              viewBox={`0 0 ${graphW} ${graphH}`}
              className="h-36 w-full"
              role="img"
              aria-label="Mouse acceleration sensitivity multiplier versus swipe speed graph"
            >
              {/* Horizontal reference lines */}
              {[0.5, 1.0, 1.5, 2.0].map((val) => {
                if (val > maxMultY) return null;
                const y = yForMult(val);
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={graphW - padR}
                      y2={y}
                      stroke={
                        val === 1.0
                          ? "rgba(34, 211, 238, 0.35)"
                          : "rgba(148, 163, 184, 0.14)"
                      }
                      strokeDasharray={val === 1.0 ? "4 4" : undefined}
                    />
                    <text
                      x={padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {val.toFixed(1)}×
                    </text>
                  </g>
                );
              })}

              {/* X-axis speed ticks */}
              {[0, 10, 20, 30, 40].map((spd) => (
                <text
                  key={spd}
                  x={xForSpeed(spd)}
                  y={graphH - 6}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {spd} in/s
                </text>
              ))}

              {/* Curve path */}
              <path
                d={curvePath}
                fill="none"
                stroke={
                  eppActive
                    ? "#fb7185"
                    : rawAccelActive
                      ? "#facc15"
                      : "#22d3ee"
                }
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <div className="text-[10px] text-slate-400 uppercase">
                Slow (4 in/s)
              </div>
              <div className="mt-0.5 font-bold text-white">
                {(sourceMetrics.inchesPer360 / slowAccelMult).toFixed(2)}&quot;
              </div>
              <div className="text-[10px] text-slate-400">
                {slowAccelMult.toFixed(2)}×
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <div className="text-[10px] text-slate-400 uppercase">
                Mid (15 in/s)
              </div>
              <div className="mt-0.5 font-bold text-white">
                {(sourceMetrics.inchesPer360 / medAccelMult).toFixed(2)}&quot;
              </div>
              <div className="text-[10px] text-slate-400">
                {medAccelMult.toFixed(2)}×
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <div className="text-[10px] text-slate-400 uppercase">
                Flick (35 in/s)
              </div>
              <div className="mt-0.5 font-bold text-white">
                {(sourceMetrics.inchesPer360 / fastAccelMult).toFixed(2)}&quot;
              </div>
              <div className="text-[10px] text-slate-400">
                {fastAccelMult.toFixed(2)}×
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ALL 16 POPULAR GAMES MASTER TABLE */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              Every Popular FPS Game at a Glance
            </h2>
            <p className="text-xs text-slate-400">
              Matched via{" "}
              <strong className="text-slate-200">
                {conversionMethod === "distance360"
                  ? "Exact 360° Physical Distance"
                  : "0% Monitor Distance (Focal Length)"}
              </strong>{" "}
              at {effectiveTargetDpi} DPI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={tableFilter}
                onChange={(e) => setTableFilter(e.target.value)}
                placeholder="Filter games..."
                aria-label="Filter FPS games table"
                className="w-44 rounded-xl border border-white/15 bg-[#0a0c1b] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-slate-500"
              />
            </div>

            {(
              ["All", "Tactical", "Hero / Arena", "Battle Royale"] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                  categoryFilter === cat
                    ? "bg-violet-600 text-white"
                    : "border border-white/10 bg-white/5 text-slate-300 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/12 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-3">Game</th>
                <th className="py-2.5 px-3">Converted Sens</th>
                <th className="py-2.5 px-3">in / 360°</th>
                <th className="py-2.5 px-3">cm / 360°</th>
                <th className="py-2.5 px-3">eDPI</th>
                <th className="py-2.5 px-3">Pro Median</th>
                <th className="py-2.5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {filteredConversions.map((row) => {
                const isSource = row.game.id === profile.gameId;
                const formattedSens = `${formatSensNumber(row.sensitivity)}${row.game.sensUnit ?? ""}`;
                const rowTrainHref = `/aim?game=${encodeURIComponent(row.game.id)}&dpi=${effectiveTargetDpi}&sens=${formatSensNumber(row.sensitivity)}&fov=${row.game.defaultFov}&raw=${(row.game.rawInputForced ? true : profile.rawInput) ? "1" : "0"}&wps=${profile.windowsNotch}`;

                return (
                  <tr
                    key={row.game.id}
                    className={`transition hover:bg-white/[0.04] ${
                      isSource ? "bg-cyan-500/[0.08]" : ""
                    }`}
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-white">
                          {row.game.name}
                        </span>
                        {isSource && (
                          <span className="rounded-full border border-cyan-400/40 bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
                            Source
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {row.game.engine} • Default {row.game.defaultFov}°{" "}
                        {row.game.fovType === "vertical"
                          ? "vFOV"
                          : row.game.fovType === "h4_3"
                            ? "4:3"
                            : "16:9"}
                      </div>
                    </td>
                    <td className="font-mono-num py-3 px-3 text-sm font-bold text-cyan-300">
                      {formattedSens}
                    </td>
                    <td className="font-mono-num py-3 px-3 font-semibold text-white">
                      {row.inchesPer360.toFixed(2)}&quot;
                    </td>
                    <td className="font-mono-num py-3 px-3 text-violet-300">
                      {row.cmPer360.toFixed(1)} cm
                    </td>
                    <td className="font-mono-num py-3 px-3 text-slate-300">
                      {Math.round(row.edpi).toLocaleString()}
                    </td>
                    <td className="font-mono-num py-3 px-3 text-slate-400">
                      {(row.game.proMedianCm360 / 2.54).toFixed(1)}&quot; (
                      {row.game.proMedianCm360} cm)
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void copyValue(row.game.id, formatSensNumber(row.sensitivity))
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/15"
                        >
                          {copiedId === row.game.id ? (
                            <Check className="h-3 w-3 text-emerald-300" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedId === row.game.id ? "Copied" : "Copy"}</span>
                        </button>
                        <Link
                          to={rowTrainHref}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                        >
                          <Crosshair className="h-3 w-3" />
                          Train
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* PRO ADS / SCOPE & FORMULA REFERENCE */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="glass-panel rounded-2xl p-4">
          <h3 className="font-display text-sm font-bold text-white">
            Core Inches / 360° Formula
          </h3>
          <p className="mt-1.5 font-mono-num rounded-xl border border-white/10 bg-black/35 p-2.5 text-[11px] text-cyan-200">
            in/360° = 360 ÷ (DPI × Sens × Yaw × OS_Mult)
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Multiply inches by <strong className="text-slate-200">2.54</strong>{" "}
            for cm/360°. eDPI only compares players inside the{" "}
            <em>same game</em>; inches/360° and cm/360° work across every engine.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <h3 className="font-display text-sm font-bold text-white">
            0% MDV Scoped / ADS Cheat Sheet
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
            <li className="flex justify-between">
              <span>CS2 AWP / Scout zoom ratio</span>
              <code className="font-mono-num text-cyan-300">0.818933</code>
            </li>
            <li className="flex justify-between">
              <span>Overwatch 2 Widow / Ana</span>
              <code className="font-mono-num text-cyan-300">37.89%</code>
            </li>
            <li className="flex justify-between">
              <span>Overwatch 2 Ashe ADS</span>
              <code className="font-mono-num text-cyan-300">51.47%</code>
            </li>
            <li className="flex justify-between">
              <span>CoD Relative ADS Coeff</span>
              <code className="font-mono-num text-cyan-300">0.00</code>
            </li>
          </ul>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <h3 className="font-display text-sm font-bold text-white">
            Competitive Mouse Checklist
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
            <li>• Enable <strong className="text-emerald-300">Raw Input</strong> in every game that supports it.</li>
            <li>• Keep Windows Pointer Speed at <strong className="text-white">6/11 (10/20 in Win11)</strong>.</li>
            <li>• Disable <strong className="text-rose-300">Enhance Pointer Precision</strong> unless intentionally using RawAccel.</li>
            <li>• Prefer <strong className="text-white">800–1600 DPI</strong> with lower in-game sens to prevent pixel skipping.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
