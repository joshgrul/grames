import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Crosshair,
  Flame,
  Lock,
  Maximize2,
  MousePointerClick,
  Play,
  RotateCcw,
  Ruler,
  Sliders,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { ConfettiBurst } from "~/components/ConfettiBurst";
import { GameHeader } from "~/components/GameHeader";
import {
  AIM_DRILLS,
  DEFAULT_CROSSHAIR,
  TARGET_THEMES,
  clampPitch,
  getAimRank,
  getCameraBasis,
  getDrillById,
  getFocalLength,
  projectPoint,
  raycastTargets,
  screenPointToRay,
  spawnTargetForDrill,
  type AimDrillId,
  type AimTarget,
  type CrosshairConfig,
  type TargetTheme,
} from "~/lib/aim-engine";
import {
  DEFAULT_ACCEL_CONFIG,
  FPS_GAMES,
  WINDOWS_POINTER_SPEEDS,
  calculateSensitivityMetrics,
  createDefaultFpsProfile,
  evaluateAccelMultiplier,
  formatSensNumber,
  getGameById,
  loadSharedFpsProfile,
  saveSharedFpsProfile,
  sensitivityForInches360,
  type AccelMode,
  type SharedFpsProfile,
} from "~/lib/fps-sensitivity";
import { buildGameJsonLd, buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import {
  loadStats,
  recordGamePlay,
  subscribeStats,
  unlockAchievement,
} from "~/lib/storage";

export function meta() {
  const description =
    "Train FPS muscle memory in GRames Aim Trainer: a 3D first-person browser aim trainer with Raw Input Pointer Lock, adjustable DPI, per-game sensitivity presets (Valorant, CS2, Overwatch 2, Apex, CoD, Fortnite), custom crosshairs, and 6 esports drills.";
  return buildPageMeta({
    title: "GRames Aim Trainer — Free 3D FPS Aim Trainer with DPI & Sens | GRames 2027",
    description,
    path: "/aim",
    keywords:
      "GRames Aim Trainer, free browser aim trainer, 3D FPS aim trainer, Valorant aim trainer, CS2 aim trainer, raw input pointer lock aim trainer, DPI sensitivity aim practice, gridshot online",
    jsonLd: buildGameJsonLd({
      name: "GRames Aim Trainer",
      description,
      path: "/aim",
      genre: "First-Person Shooter / Aim Trainer",
    }),
  });
}

type RunPhase = "ready" | "running" | "paused" | "finished";
type SettingsTab = "mouse" | "crosshair";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface RunSummary {
  drillId: AimDrillId;
  score: number;
  hits: number;
  misses: number;
  kills: number;
  accuracy: number;
  avgTtkMs: number | null;
  bestStreak: number;
  trackPct: number;
  kpm: number;
  inchesPer360: number;
  cmPer360: number;
  isNewBest: boolean;
}

const CROSSHAIR_KEY = "grames_aim_crosshair_v1";
const THEME_KEY = "grames_aim_theme_v1";

const CROSSHAIR_COLORS = [
  "#22d3ee",
  "#4ade80",
  "#f43f5e",
  "#facc15",
  "#ffffff",
  "#e879f9",
];

const DPI_PRESETS = [400, 800, 1200, 1600, 3200];

export default function AimTrainerRoute() {
  const [searchParams] = useSearchParams();

  const [drillId, setDrillId] = useState<AimDrillId>("gridshot");
  const [durationSec, setDurationSec] = useState<number>(60);
  const [phase, setPhase] = useState<RunPhase>("ready");
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("mouse");

  const [profile, setProfile] = useState<SharedFpsProfile>(() =>
    createDefaultFpsProfile()
  );
  const [lockIn360OnDpi, setLockIn360OnDpi] = useState(false);
  const [invertY, setInvertY] = useState(false);
  const [use2DCursor, setUse2DCursor] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [rawLockStatus, setRawLockStatus] = useState<
    "idle" | "raw" | "standard"
  >("idle");

  const [crosshair, setCrosshair] = useState<CrosshairConfig>(DEFAULT_CROSSHAIR);
  const [themeId, setThemeId] = useState<TargetTheme["id"]>("cyan");
  const [hydrated, setHydrated] = useState(false);

  // Live HUD state throttled smoothly from the animation loop
  const [hud, setHud] = useState({
    timeLeft: 60,
    score: 0,
    hits: 0,
    misses: 0,
    kills: 0,
    streak: 0,
    trackPct: 0,
  });
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [bestByDrill, setBestByDrill] = useState<Partial<Record<string, number>>>(
    {}
  );

  // Refs for 120-240Hz Canvas loop without React re-render overhead
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<RunPhase>("ready");
  const drillIdRef = useRef<AimDrillId>("gridshot");
  const durationRef = useRef<number>(60);
  const use2DCursorRef = useRef<boolean>(false);
  const invertYRef = useRef<boolean>(false);
  const crosshairRef = useRef<CrosshairConfig>(DEFAULT_CROSSHAIR);
  const themeRef = useRef<TargetTheme>(TARGET_THEMES[0]);

  const cameraRef = useRef({ yaw: 0, pitch: 0 });
  const cursor2DRef = useRef({ x: 480, y: 270 });
  const mouseDownRef = useRef(false);
  const lastMoveTimeRef = useRef(0);
  const hitmarkerRef = useRef({ alpha: 0, isKill: false });
  const recoilRef = useRef(0);
  const lastTrackSoundRef = useRef(0);

  const simRef = useRef({
    targets: [] as AimTarget[],
    particles: [] as Particle[],
    floaters: [] as FloatingText[],
    nextTargetId: 1,
    nextSpiderAnchor: true,
    timeLeft: 60,
    elapsed: 0,
    score: 0,
    hits: 0,
    misses: 0,
    kills: 0,
    streak: 0,
    bestStreak: 0,
    ttkSumMs: 0,
    ttkSamples: 0,
    trackOnMs: 0,
    trackTotalMs: 0,
  });

  // Load persisted profile, query param overrides, crosshair, and best scores
  useEffect(() => {
    const base = loadSharedFpsProfile();
    const qGame = searchParams.get("game");
    const qDpi = Number(searchParams.get("dpi"));
    const qSens = Number(searchParams.get("sens"));
    const qFov = Number(searchParams.get("fov"));
    const qRaw = searchParams.get("raw");
    const qNotch = Number(searchParams.get("wps"));

    const nextProfile: SharedFpsProfile = { ...base };
    if (qGame && FPS_GAMES.some((g) => g.id === qGame)) {
      nextProfile.gameId = qGame;
      const g = getGameById(qGame);
      nextProfile.fov = g.defaultFov;
    }
    if (Number.isFinite(qDpi) && qDpi >= 50 && qDpi <= 30000) {
      nextProfile.dpi = qDpi;
    }
    if (Number.isFinite(qSens) && qSens > 0 && qSens <= 500) {
      nextProfile.sensitivity = qSens;
    }
    if (Number.isFinite(qFov) && qFov >= 50 && qFov <= 140) {
      nextProfile.fov = qFov;
    }
    if (qRaw === "0" || qRaw === "false") {
      nextProfile.rawInput = false;
    } else if (qRaw === "1" || qRaw === "true") {
      nextProfile.rawInput = true;
    }
    if (Number.isFinite(qNotch) && qNotch >= 1 && qNotch <= 11) {
      nextProfile.windowsNotch = Math.round(qNotch);
    }

    setProfile(nextProfile);

    try {
      const savedCrosshair = window.localStorage.getItem(CROSSHAIR_KEY);
      if (savedCrosshair) {
        setCrosshair({ ...DEFAULT_CROSSHAIR, ...JSON.parse(savedCrosshair) });
      }
      const savedTheme = window.localStorage.getItem(THEME_KEY) as
        | TargetTheme["id"]
        | null;
      if (savedTheme && TARGET_THEMES.some((t) => t.id === savedTheme)) {
        setThemeId(savedTheme);
      }
    } catch {
      // Ignore invalid localStorage data
    }

    const syncStats = () => {
      setBestByDrill(loadStats().bests.aimBestScoreByDrill ?? {});
    };
    syncStats();
    setHydrated(true);
    return subscribeStats(syncStats);
  }, [searchParams]);

  // Persist FPS profile + crosshair when changed after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveSharedFpsProfile(profile);
  }, [hydrated, profile]);

  useEffect(() => {
    crosshairRef.current = crosshair;
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CROSSHAIR_KEY, JSON.stringify(crosshair));
    } catch {
      // Ignore storage errors
    }
  }, [crosshair, hydrated]);

  useEffect(() => {
    themeRef.current =
      TARGET_THEMES.find((t) => t.id === themeId) ?? TARGET_THEMES[0];
    if (!hydrated) return;
    try {
      window.localStorage.setItem(THEME_KEY, themeId);
    } catch {
      // Ignore storage errors
    }
  }, [themeId, hydrated]);

  const activeDrill = useMemo(() => getDrillById(drillId), [drillId]);
  const activeGame = useMemo(() => getGameById(profile.gameId), [profile.gameId]);
  const activeTheme = useMemo(
    () => TARGET_THEMES.find((t) => t.id === themeId) ?? TARGET_THEMES[0],
    [themeId]
  );

  const metrics = useMemo(
    () =>
      calculateSensitivityMetrics({
        gameId: profile.gameId,
        dpi: profile.dpi,
        sensitivity: profile.sensitivity,
        rawInput: profile.rawInput,
        windowsNotch: profile.windowsNotch,
        customYaw: profile.customYaw,
        r6Multiplier: profile.r6Multiplier,
        fov: profile.fov,
      }),
    [profile]
  );

  const metricsRef = useRef(metrics);
  const profileRef = useRef(profile);
  useEffect(() => {
    metricsRef.current = metrics;
    profileRef.current = profile;
  }, [metrics, profile]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    drillIdRef.current = drillId;
  }, [drillId]);

  useEffect(() => {
    durationRef.current = durationSec;
  }, [durationSec]);

  useEffect(() => {
    use2DCursorRef.current = use2DCursor;
  }, [use2DCursor]);

  useEffect(() => {
    invertYRef.current = invertY;
  }, [invertY]);

  const resetArenaTargets = useCallback(
    (nextDrill: AimDrillId, nextDuration: number) => {
      const drill = getDrillById(nextDrill);
      const now = performance.now();
      const targets: AimTarget[] = [];
      let nextId = 1;

      if (nextDrill === "spidershot") {
        targets.push(
          spawnTargetForDrill(nextDrill, targets, nextId++, now, {
            nextIsAnchor: true,
          })
        );
      } else {
        for (let i = 0; i < drill.targetCount; i += 1) {
          targets.push(spawnTargetForDrill(nextDrill, targets, nextId++, now));
        }
      }

      simRef.current = {
        targets,
        particles: [],
        floaters: [],
        nextTargetId: nextId,
        nextSpiderAnchor: false,
        timeLeft: nextDuration,
        elapsed: 0,
        score: 0,
        hits: 0,
        misses: 0,
        kills: 0,
        streak: 0,
        bestStreak: 0,
        ttkSumMs: 0,
        ttkSamples: 0,
        trackOnMs: 0,
        trackTotalMs: 0,
      };
      cameraRef.current = { yaw: 0, pitch: 0 };
      mouseDownRef.current = false;
      setSummary(null);
      setHud({
        timeLeft: nextDuration,
        score: 0,
        hits: 0,
        misses: 0,
        kills: 0,
        streak: 0,
        trackPct: 0,
      });
    },
    []
  );

  // Initialize initial scene targets once mounted
  useEffect(() => {
    resetArenaTargets(drillId, durationSec);
  }, [drillId, durationSec, resetArenaTargets]);

  const requestRawPointerLock = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || use2DCursorRef.current) return;
    if (document.pointerLockElement === canvas) return;

    try {
      const maybePromise = (
        canvas.requestPointerLock as unknown as (opts?: {
          unadjustedMovement?: boolean;
        }) => Promise<void> | void
      )({ unadjustedMovement: true });
      if (maybePromise && typeof maybePromise.then === "function") {
        await maybePromise;
      }
      setRawLockStatus("raw");
    } catch {
      try {
        canvas.requestPointerLock();
        setRawLockStatus("standard");
      } catch {
        setRawLockStatus("idle");
      }
    }
  }, []);

  const finishRun = useCallback(() => {
    const s = simRef.current;
    const drill = getDrillById(drillIdRef.current);
    const finalScore = Math.round(s.score);
    const totalShots = s.hits + s.misses;
    const accuracy = drill.isContinuousTrack
      ? s.trackTotalMs > 0
        ? Math.round((s.trackOnMs / s.trackTotalMs) * 100)
        : 0
      : totalShots > 0
        ? Math.round((s.hits / totalShots) * 100)
        : 0;
    const avgTtkMs =
      s.ttkSamples > 0 ? Math.round(s.ttkSumMs / s.ttkSamples) : null;
    const elapsedMin = Math.max(0.05, durationRef.current / 60);
    const kpm = Math.round(s.kills / elapsedMin);
    const trackPct =
      s.trackTotalMs > 0 ? Math.round((s.trackOnMs / s.trackTotalMs) * 100) : 0;

    let isNewBest = false;
    recordGamePlay("aim", (stats) => {
      const prevBest = stats.bests.aimBestScoreByDrill[drill.id] ?? 0;
      if (finalScore > prevBest) {
        stats.bests.aimBestScoreByDrill[drill.id] = finalScore;
        isNewBest = true;
      }
      if (accuracy > stats.bests.aimBestAccuracy) {
        stats.bests.aimBestAccuracy = accuracy;
      }
      unlockAchievement(stats, "aim_calibrated");
      if (finalScore >= 50000) {
        unlockAchievement(stats, "aim_diamond");
      }
    });

    if (document.pointerLockElement === canvasRef.current) {
      document.exitPointerLock?.();
    }

    phaseRef.current = "finished";
    setPhase("finished");
    sound.playWin();

    setSummary({
      drillId: drill.id,
      score: finalScore,
      hits: s.hits,
      misses: s.misses,
      kills: s.kills,
      accuracy,
      avgTtkMs,
      bestStreak: s.bestStreak,
      trackPct,
      kpm,
      inchesPer360: metricsRef.current.inchesPer360,
      cmPer360: metricsRef.current.cmPer360,
      isNewBest,
    });
  }, []);

  const startOrRestartDrill = useCallback(
    async (lockMouse = true) => {
      resetArenaTargets(drillIdRef.current, durationRef.current);
      phaseRef.current = "running";
      setPhase("running");
      sound.playClick();
      if (lockMouse && !use2DCursorRef.current) {
        await requestRawPointerLock();
      }
    },
    [requestRawPointerLock, resetArenaTargets]
  );

  const resumeDrill = useCallback(async () => {
    phaseRef.current = "running";
    setPhase("running");
    if (!use2DCursorRef.current) {
      await requestRawPointerLock();
    }
  }, [requestRawPointerLock]);

  // Pointer lock state listener
  useEffect(() => {
    const onLockChange = () => {
      const locked = document.pointerLockElement === canvasRef.current;
      setPointerLocked(locked);
      if (!locked && phaseRef.current === "running" && !use2DCursorRef.current) {
        phaseRef.current = "paused";
        setPhase("paused");
        mouseDownRef.current = false;
      }
    };
    document.addEventListener("pointerlockchange", onLockChange);
    return () => document.removeEventListener("pointerlockchange", onLockChange);
  }, []);

  // Keyboard shortcuts: R to instant restart while running/paused/finished
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if ((e.key === "r" || e.key === "R") && !e.repeat) {
        if (phaseRef.current === "running" || phaseRef.current === "paused" || phaseRef.current === "finished") {
          e.preventDefault();
          void startOrRestartDrill(true);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [startOrRestartDrill]);

  // Spawn visual hit burst particles
  const spawnBurst = useCallback((sx: number, sy: number, color: string, count = 12) => {
    const particles = simRef.current.particles;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 75 + Math.random() * 190;
      particles.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.28 + Math.random() * 0.16,
        maxLife: 0.44,
        color,
        size: 2.2 + Math.random() * 2.5,
      });
    }
  }, []);

  const fireShot = useCallback(() => {
    if (phaseRef.current !== "running") return;
    const drill = getDrillById(drillIdRef.current);
    if (drill.isContinuousTrack || drill.isMultiHp) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const focal = getFocalLength(height, metricsRef.current.verticalFovDeg);
    const basis = getCameraBasis(cameraRef.current.yaw, cameraRef.current.pitch);

    const aimX = use2DCursorRef.current ? cursor2DRef.current.x : width / 2;
    const aimY = use2DCursorRef.current ? cursor2DRef.current.y : height / 2;
    const ray = screenPointToRay(aimX, aimY, width, height, focal, basis);

    const hit = raycastTargets(ray, simRef.current.targets);
    const now = performance.now();
    recoilRef.current = 1;

    if (hit) {
      const s = simRef.current;
      s.hits += 1;
      s.kills += 1;
      s.streak += 1;
      if (s.streak > s.bestStreak) s.bestStreak = s.streak;

      const ttk = Math.max(40, now - hit.target.spawnedAt);
      s.ttkSumMs += ttk;
      s.ttkSamples += 1;

      const speedBonus = Math.max(0, Math.round(700 - ttk * 0.65));
      const streakBonus = Math.min(25, s.streak) * 45;
      const points = 1000 + speedBonus + streakBonus;
      s.score += points;

      hitmarkerRef.current = { alpha: 1, isKill: true };
      sound.playAimHit(s.streak);

      const projected = projectPoint(hit.target, basis, width, height, focal);
      spawnBurst(projected.sx, projected.sy, themeRef.current.mid, 14);
      s.floaters.push({
        x: projected.sx,
        y: projected.sy - 14,
        text: `+${points}`,
        color: themeRef.current.core,
        life: 0.45,
        maxLife: 0.45,
      });

      const remaining = s.targets.filter((t) => t.id !== hit.target.id);
      const nextIsAnchor =
        drill.id === "spidershot" ? !hit.target.isAnchor : false;
      remaining.push(
        spawnTargetForDrill(drill.id, remaining, s.nextTargetId++, now, {
          nextIsAnchor,
        })
      );
      s.targets = remaining;
    } else {
      const s = simRef.current;
      s.misses += 1;
      s.streak = 0;
      s.score = Math.max(0, s.score - 220);
      sound.playAimMiss();
    }
  }, [spawnBurst]);

  // Mouse input listener (Pointer Lock 3D + 2D fallback)
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (phaseRef.current !== "running") return;

      if (use2DCursorRef.current) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        cursor2DRef.current = {
          x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
          y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
        };
        return;
      }

      if (document.pointerLockElement !== canvasRef.current) return;

      const dx = e.movementX;
      const dy = e.movementY;
      // Guard against rare browser pointer-lock jump spikes (> 500px in a single event)
      if (Math.abs(dx) > 500 || Math.abs(dy) > 500) return;

      const now = performance.now();
      const dtSec = Math.max(0.001, Math.min(0.05, (now - lastMoveTimeRef.current) / 1000));
      lastMoveTimeRef.current = now;

      const p = profileRef.current;
      const m = metricsRef.current;
      let accelMult = 1.0;

      if (p.accelMode !== "off") {
        const countSpeed = Math.hypot(dx, dy) / dtSec;
        const speedInPerSec = countSpeed / Math.max(50, p.dpi);
        accelMult = evaluateAccelMultiplier(
          speedInPerSec,
          {
            mode: p.accelMode,
            linearSlope: p.accelSlope,
            offsetInPerSec: p.accelOffset,
            capMultiplier: p.accelCap,
          },
          p.rawInput
        );
      }

      const radPerCount = ((m.degreesPerCount * accelMult) * Math.PI) / 180;
      cameraRef.current.yaw += dx * radPerCount;
      cameraRef.current.pitch = clampPitch(
        cameraRef.current.pitch + -dy * radPerCount * (invertYRef.current ? -1 : 1)
      );
    };

    const onMouseUp = () => {
      mouseDownRef.current = false;
    };

    document.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  // Main 3D perspective Canvas render & simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHudSync = 0;

    const renderFrame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(300, Math.round(rect.width));
        const cssH = Math.max(220, Math.round(rect.height));
        if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);

          const m = metricsRef.current;
          const drill = getDrillById(drillIdRef.current);
          const focal = getFocalLength(cssH, m.verticalFovDeg);
          const basis = getCameraBasis(
            cameraRef.current.yaw,
            cameraRef.current.pitch
          );
          const s = simRef.current;
          const theme = themeRef.current;

          // Simulation update while running
          if (phaseRef.current === "running") {
            s.timeLeft = Math.max(0, s.timeLeft - dt);
            s.elapsed += dt;

            // Update moving targets (Strafe Track & Target Switch)
            for (const t of s.targets) {
              if (t.vx !== 0 || t.vy !== 0) {
                t.x += t.vx * dt;
                t.y += t.vy * dt;

                const maxX = drill.id === "strafetrack" ? 6.8 : 7.5;
                const maxY = drill.id === "strafetrack" ? 2.4 : 3.2;

                if (t.x > maxX) {
                  t.x = maxX;
                  t.vx = -Math.abs(t.vx);
                } else if (t.x < -maxX) {
                  t.x = -maxX;
                  t.vx = Math.abs(t.vx);
                }

                if (t.y > maxY) {
                  t.y = maxY;
                  t.vy = -Math.abs(t.vy);
                } else if (t.y < -maxY) {
                  t.y = -maxY;
                  t.vy = Math.abs(t.vy);
                }

                if (t.nextDirChangeAt && ts >= t.nextDirChangeAt) {
                  if (drill.id === "strafetrack") {
                    const flip = Math.random() < 0.72 ? -1 : 1;
                    const newSpeed = 4.6 + Math.random() * 4.2;
                    t.vx = Math.sign(t.vx || 1) * flip * newSpeed;
                    t.vy = (Math.random() - 0.5) * 2.4;
                    t.nextDirChangeAt = ts + 450 + Math.random() * 950;
                  } else {
                    t.vx = -t.vx * (0.85 + Math.random() * 0.3);
                    t.nextDirChangeAt = ts + 900 + Math.random() * 1400;
                  }
                }
              }
            }

            // Expire timed Headshot Reflex targets
            if (drill.id === "headshotreflex") {
              const expired = s.targets.filter(
                (t) => t.expiresAt !== null && ts >= t.expiresAt
              );
              if (expired.length > 0) {
                s.misses += expired.length;
                s.streak = 0;
                const alive = s.targets.filter(
                  (t) => t.expiresAt === null || ts < t.expiresAt
                );
                for (let i = 0; i < expired.length; i += 1) {
                  alive.push(
                    spawnTargetForDrill(drill.id, alive, s.nextTargetId++, ts)
                  );
                }
                s.targets = alive;
              }
            }

            // Continuous beam / tracking drills (Strafe Track & Target Switch)
            const aimX = use2DCursorRef.current ? cursor2DRef.current.x : cssW / 2;
            const aimY = use2DCursorRef.current ? cursor2DRef.current.y : cssH / 2;
            const aimRay = screenPointToRay(aimX, aimY, cssW, cssH, focal, basis);
            const hovered = raycastTargets(aimRay, s.targets);

            if (drill.isContinuousTrack) {
              s.trackTotalMs += dt * 1000;
              if (hovered) {
                s.trackOnMs += dt * 1000;
                s.score += dt * 1750;
                s.hits += 1;
                hitmarkerRef.current = { alpha: 0.75, isKill: false };
                if (ts - lastTrackSoundRef.current > 95) {
                  lastTrackSoundRef.current = ts;
                  sound.playAimTrackTick();
                }
              }
            } else if (drill.isMultiHp && mouseDownRef.current) {
              s.trackTotalMs += dt * 1000;
              if (hovered) {
                s.trackOnMs += dt * 1000;
                hovered.target.hp -= dt * 420; // ~238ms TTK
                s.score += dt * 520;
                hitmarkerRef.current = { alpha: 0.8, isKill: false };
                if (ts - lastTrackSoundRef.current > 85) {
                  lastTrackSoundRef.current = ts;
                  sound.playAimTrackTick();
                }
                if (hovered.target.hp <= 0) {
                  s.hits += 1;
                  s.kills += 1;
                  s.streak += 1;
                  if (s.streak > s.bestStreak) s.bestStreak = s.streak;
                  s.score += 1250 + Math.min(20, s.streak) * 40;
                  const ttk = Math.max(80, ts - hovered.target.spawnedAt);
                  s.ttkSumMs += ttk;
                  s.ttkSamples += 1;

                  const proj = projectPoint(hovered.target, basis, cssW, cssH, focal);
                  spawnBurst(proj.sx, proj.sy, theme.mid, 14);
                  s.floaters.push({
                    x: proj.sx,
                    y: proj.sy - 14,
                    text: "SWITCH!",
                    color: theme.core,
                    life: 0.4,
                    maxLife: 0.4,
                  });
                  hitmarkerRef.current = { alpha: 1, isKill: true };
                  sound.playAimHit(s.streak);

                  const rest = s.targets.filter((t) => t.id !== hovered.target.id);
                  rest.push(
                    spawnTargetForDrill(drill.id, rest, s.nextTargetId++, ts)
                  );
                  s.targets = rest;
                }
              }
            }

            if (s.timeLeft <= 0) {
              finishRun();
            }
          }

          // Decay FX
          hitmarkerRef.current.alpha = Math.max(0, hitmarkerRef.current.alpha - dt * 4.5);
          recoilRef.current = Math.max(0, recoilRef.current - dt * 10);

          // Update particles & floaters
          for (let i = s.particles.length - 1; i >= 0; i -= 1) {
            const p = s.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.94;
            p.vy *= 0.94;
            p.life -= dt;
            if (p.life <= 0) s.particles.splice(i, 1);
          }
          for (let i = s.floaters.length - 1; i >= 0; i -= 1) {
            const f = s.floaters[i];
            f.y -= 36 * dt;
            f.life -= dt;
            if (f.life <= 0) s.floaters.splice(i, 1);
          }

          // --- DRAW 3D CYBER-RANGE ENVIRONMENT ---
          const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
          bgGrad.addColorStop(0, "#070916");
          bgGrad.addColorStop(0.55, "#0b1024");
          bgGrad.addColorStop(1, "#060812");
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, cssW, cssH);

          // Helper to draw a clipped 3D line segment
          const drawLine3D = (
            a: { x: number; y: number; z: number },
            b: { x: number; y: number; z: number },
            stroke: string,
            lineWidth = 1
          ) => {
            const pa = projectPoint(a, basis, cssW, cssH, focal);
            const pb = projectPoint(b, basis, cssW, cssH, focal);
            if (!pa.visible || !pb.visible) return;
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lineWidth;
            ctx.beginPath();
            ctx.moveTo(pa.sx, pa.sy);
            ctx.lineTo(pb.sx, pb.sy);
            ctx.stroke();
          };

          const roomHalfW = 11.5;
          const floorY = -4.6;
          const ceilY = 5.4;
          const backZ = 21.5;

          // Back target wall grid
          for (let x = -10; x <= 10; x += 2) {
            drawLine3D(
              { x, y: floorY, z: backZ },
              { x, y: ceilY, z: backZ },
              x === 0 ? "rgba(56, 189, 248, 0.24)" : "rgba(148, 163, 184, 0.1)"
            );
          }
          for (let y = -4; y <= 5; y += 1.5) {
            drawLine3D(
              { x: -roomHalfW, y, z: backZ },
              { x: roomHalfW, y, z: backZ },
              Math.abs(y) < 0.2
                ? "rgba(56, 189, 248, 0.28)"
                : "rgba(148, 163, 184, 0.1)"
            );
          }

          // Floor & ceiling perspective rails
          for (let x = -10; x <= 10; x += 2.5) {
            drawLine3D(
              { x, y: floorY, z: 3 },
              { x, y: floorY, z: backZ },
              "rgba(99, 102, 241, 0.14)"
            );
            drawLine3D(
              { x, y: ceilY, z: 3 },
              { x, y: ceilY, z: backZ },
              "rgba(99, 102, 241, 0.08)"
            );
          }
          for (let z = 5; z <= 21; z += 3.2) {
            drawLine3D(
              { x: -roomHalfW, y: floorY, z },
              { x: roomHalfW, y: floorY, z },
              "rgba(99, 102, 241, 0.14)"
            );
            // Side wall vertical ribs
            drawLine3D(
              { x: -roomHalfW, y: floorY, z },
              { x: -roomHalfW, y: ceilY, z },
              "rgba(148, 163, 184, 0.07)"
            );
            drawLine3D(
              { x: roomHalfW, y: floorY, z },
              { x: roomHalfW, y: ceilY, z },
              "rgba(148, 163, 184, 0.07)"
            );
          }

          // Back wall border highlight
          drawLine3D(
            { x: -roomHalfW, y: floorY, z: backZ },
            { x: roomHalfW, y: floorY, z: backZ },
            "rgba(34, 211, 238, 0.35)",
            1.5
          );
          drawLine3D(
            { x: -roomHalfW, y: ceilY, z: backZ },
            { x: roomHalfW, y: ceilY, z: backZ },
            "rgba(139, 92, 246, 0.3)",
            1.5
          );

          // Head-level reference lane for Headshot Reflex
          if (drill.id === "headshotreflex") {
            drawLine3D(
              { x: -roomHalfW, y: 0, z: 16 },
              { x: roomHalfW, y: 0, z: 16 },
              "rgba(244, 63, 94, 0.32)",
              1.5
            );
          }

          // Sort targets far-to-near (painter's algorithm)
          const sortedTargets = [...s.targets].sort((a, b) => {
            const da = a.x * a.x + a.y * a.y + a.z * a.z;
            const db = b.x * b.x + b.y * b.y + b.z * b.z;
            return db - da;
          });

          const aimX = use2DCursorRef.current ? cursor2DRef.current.x : cssW / 2;
          const aimY = use2DCursorRef.current ? cursor2DRef.current.y : cssH / 2;
          const hoverRay = screenPointToRay(aimX, aimY, cssW, cssH, focal, basis);
          const hoveredHit = raycastTargets(hoverRay, s.targets);

          for (const t of sortedTargets) {
            // Draw floor shadow under each sphere
            const shadowProj = projectPoint(
              { x: t.x, y: floorY + 0.02, z: t.z },
              basis,
              cssW,
              cssH,
              focal
            );
            if (shadowProj.visible) {
              const shadowR = Math.max(4, (t.radius / shadowProj.depth) * focal * 0.9);
              ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
              ctx.beginPath();
              ctx.ellipse(
                shadowProj.sx,
                shadowProj.sy,
                shadowR,
                shadowR * 0.28,
                0,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }

            const proj = projectPoint(t, basis, cssW, cssH, focal);
            if (!proj.visible) continue;

            const dist = Math.hypot(t.x, t.y, t.z);
            const denom = Math.sqrt(Math.max(0.1, dist * dist - t.radius * t.radius));
            const rPx = Math.max(4, (focal * t.radius) / denom);
            const isHovered = hoveredHit?.target.id === t.id;

            // Outer ambient glow
            const glowGrad = ctx.createRadialGradient(
              proj.sx,
              proj.sy,
              rPx * 0.4,
              proj.sx,
              proj.sy,
              rPx * 1.75
            );
            glowGrad.addColorStop(
              0,
              t.isAnchor ? "rgba(250, 204, 21, 0.45)" : theme.glow
            );
            glowGrad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, rPx * 1.75, 0, Math.PI * 2);
            ctx.fill();

            // 3D shaded sphere body
            const sphereGrad = ctx.createRadialGradient(
              proj.sx - rPx * 0.32,
              proj.sy - rPx * 0.34,
              rPx * 0.08,
              proj.sx,
              proj.sy,
              rPx
            );
            if (t.isAnchor) {
              sphereGrad.addColorStop(0, "#fefce8");
              sphereGrad.addColorStop(0.55, "#facc15");
              sphereGrad.addColorStop(1, "#ca8a04");
            } else {
              sphereGrad.addColorStop(0, theme.core);
              sphereGrad.addColorStop(0.5, theme.mid);
              sphereGrad.addColorStop(1, theme.edge);
            }
            ctx.fillStyle = sphereGrad;
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, rPx, 0, Math.PI * 2);
            ctx.fill();

            // Rim highlight (brightens on hover/tracking lock)
            ctx.strokeStyle = isHovered
              ? "#ffffff"
              : "rgba(255, 255, 255, 0.45)";
            ctx.lineWidth = isHovered ? 2.4 : 1.25;
            ctx.stroke();

            // Expiring ring for Headshot Reflex
            if (t.expiresAt !== null) {
              const totalLife = Math.max(1, t.expiresAt - t.spawnedAt);
              const frac = Math.max(0, Math.min(1, (t.expiresAt - ts) / totalLife));
              ctx.strokeStyle = frac < 0.35 ? "#fb7185" : "#fef08a";
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.arc(
                proj.sx,
                proj.sy,
                rPx + 5,
                -Math.PI / 2,
                -Math.PI / 2 + Math.PI * 2 * frac
              );
              ctx.stroke();
            }

            // HP bar for Target Switch
            if (drill.isMultiHp) {
              const barW = Math.max(28, rPx * 1.8);
              const barH = 4;
              const bx = proj.sx - barW / 2;
              const by = proj.sy - rPx - 12;
              const hpFrac = Math.max(0, Math.min(1, t.hp / t.maxHp));
              ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
              ctx.fillRect(bx, by, barW, barH);
              ctx.fillStyle = hpFrac > 0.4 ? theme.mid : "#f43f5e";
              ctx.fillRect(bx, by, barW * hpFrac, barH);
            }
          }

          // Particles
          for (const p of s.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Floating scores
          ctx.font = "700 13px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          for (const f of s.floaters) {
            const alpha = Math.max(0, f.life / f.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = f.color;
            ctx.fillText(f.text, f.x, f.y);
          }
          ctx.globalAlpha = 1;

          // Hitmarker around crosshair
          if (hitmarkerRef.current.alpha > 0.02) {
            const a = hitmarkerRef.current.alpha;
            const d1 = 6;
            const d2 = 13;
            ctx.save();
            ctx.strokeStyle = hitmarkerRef.current.isKill
              ? `rgba(250, 204, 21, ${a})`
              : `rgba(255, 255, 255, ${a})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(aimX - d2, aimY - d2);
            ctx.lineTo(aimX - d1, aimY - d1);
            ctx.moveTo(aimX + d2, aimY - d2);
            ctx.lineTo(aimX + d1, aimY - d1);
            ctx.moveTo(aimX - d2, aimY + d2);
            ctx.lineTo(aimX - d1, aimY + d1);
            ctx.moveTo(aimX + d2, aimY + d2);
            ctx.lineTo(aimX + d1, aimY + d1);
            ctx.stroke();
            ctx.restore();
          }

          // Custom Crosshair
          if (phaseRef.current === "running" || phaseRef.current === "ready") {
            const ch = crosshairRef.current;
            const dynamicGap = ch.gap + recoilRef.current * 4;
            const drawCrosshairGeometry = (strokeWidth: number, color: string) => {
              ctx.strokeStyle = color;
              ctx.fillStyle = color;
              ctx.lineWidth = strokeWidth;
              ctx.lineCap = "square";

              if (ch.style === "cross" || ch.style === "cross-dot") {
                ctx.beginPath();
                ctx.moveTo(aimX - dynamicGap - ch.size, aimY);
                ctx.lineTo(aimX - dynamicGap, aimY);
                ctx.moveTo(aimX + dynamicGap, aimY);
                ctx.lineTo(aimX + dynamicGap + ch.size, aimY);
                ctx.moveTo(aimX, aimY - dynamicGap - ch.size);
                ctx.lineTo(aimX, aimY - dynamicGap);
                ctx.moveTo(aimX, aimY + dynamicGap);
                ctx.lineTo(aimX, aimY + dynamicGap + ch.size);
                ctx.stroke();
              }
              if (ch.style === "dot" || ch.style === "cross-dot") {
                ctx.beginPath();
                ctx.arc(aimX, aimY, Math.max(1.5, strokeWidth * 0.65), 0, Math.PI * 2);
                ctx.fill();
              }
              if (ch.style === "circle") {
                ctx.beginPath();
                ctx.arc(aimX, aimY, Math.max(4, ch.size + dynamicGap * 0.5), 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(aimX, aimY, 1.5, 0, Math.PI * 2);
                ctx.fill();
              }
            };

            if (ch.outline) {
              drawCrosshairGeometry(ch.thickness + 2, "rgba(0,0,0,0.85)");
            }
            drawCrosshairGeometry(ch.thickness, ch.color);
          }

          ctx.restore();

          // Throttle React HUD updates (~15Hz)
          if (ts - lastHudSync > 65 && phaseRef.current === "running") {
            lastHudSync = ts;
            setHud({
              timeLeft: Math.ceil(s.timeLeft),
              score: Math.round(s.score),
              hits: s.hits,
              misses: s.misses,
              kills: s.kills,
              streak: s.streak,
              trackPct:
                s.trackTotalMs > 0
                  ? Math.round((s.trackOnMs / s.trackTotalMs) * 100)
                  : 0,
            });
          }
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishRun, spawnBurst]);

  const handleGamePresetChange = (nextGameId: string) => {
    const nextGame = getGameById(nextGameId);
    // Preserve current inches/360° so switching games converts your sens seamlessly!
    const convertedSens = sensitivityForInches360(
      nextGameId,
      profile.dpi,
      metrics.inchesPer360,
      {
        rawInput: nextGame.rawInputForced ? true : profile.rawInput,
        windowsNotch: profile.windowsNotch,
        customYaw: nextGame.supportsCustomYaw ? nextGame.yaw : undefined,
        r6Multiplier: nextGame.supportsR6Multiplier
          ? profile.r6Multiplier
          : undefined,
      }
    );
    setProfile((prev) => ({
      ...prev,
      gameId: nextGameId,
      sensitivity: Number(formatSensNumber(convertedSens)),
      fov: nextGame.defaultFov,
      rawInput: nextGame.rawInputForced ? true : prev.rawInput,
    }));
  };

  const handleDpiChange = (nextDpi: number) => {
    if (!Number.isFinite(nextDpi) || nextDpi < 50) return;
    const clampedDpi = Math.min(30000, Math.round(nextDpi));
    if (lockIn360OnDpi) {
      const nextSens = sensitivityForInches360(
        profile.gameId,
        clampedDpi,
        metrics.inchesPer360,
        {
          rawInput: activeGame.rawInputForced ? true : profile.rawInput,
          windowsNotch: profile.windowsNotch,
          customYaw: profile.customYaw,
          r6Multiplier: profile.r6Multiplier,
        }
      );
      setProfile((prev) => ({
        ...prev,
        dpi: clampedDpi,
        sensitivity: Number(formatSensNumber(nextSens)),
      }));
    } else {
      setProfile((prev) => ({ ...prev, dpi: clampedDpi }));
    }
  };

  const handleDirectInches360Change = (targetIn: number) => {
    if (!Number.isFinite(targetIn) || targetIn < 1 || targetIn > 120) return;
    const nextSens = sensitivityForInches360(
      profile.gameId,
      profile.dpi,
      targetIn,
      {
        rawInput: activeGame.rawInputForced ? true : profile.rawInput,
        windowsNotch: profile.windowsNotch,
        customYaw: profile.customYaw,
        r6Multiplier: profile.r6Multiplier,
      }
    );
    setProfile((prev) => ({
      ...prev,
      sensitivity: Number(formatSensNumber(nextSens)),
    }));
  };

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen?.();
    }
  };

  const liveAccuracy = activeDrill.isContinuousTrack
    ? hud.trackPct
    : hud.hits + hud.misses > 0
      ? Math.round((hud.hits / (hud.hits + hud.misses)) * 100)
      : 100;

  const calcHref = `/sensitivity?game=${encodeURIComponent(profile.gameId)}&dpi=${profile.dpi}&sens=${profile.sensitivity}&fov=${profile.fov}&raw=${profile.rawInput ? "1" : "0"}&wps=${profile.windowsNotch}`;
  const currentDrillBest = bestByDrill[drillId] ?? 0;

  return (
    <div className="space-y-6 pb-10">
      <ConfettiBurst active={Boolean(summary?.isNewBest && summary.score >= 25000)} />

      <GameHeader
        emoji="🎯"
        title="GRames Aim Trainer"
        subtitle="True 3D first-person perspective aim trainer with Raw Input Pointer Lock, exact per-game DPI & sensitivity scaling, and 6 esports drills."
        badge="3D FPS • Raw Input"
        bestLabel={
          currentDrillBest > 0
            ? `${activeDrill.shortTag}: ${currentDrillBest.toLocaleString()}`
            : null
        }
        controlsHint="Click Arena to Lock • ESC Pause • R Restart"
        actions={
          <Link
            to={calcHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Ruler className="h-3.5 w-3.5" />
            <span>Inches/360° Calc</span>
          </Link>
        }
      />

      {/* Drill Selector Bar */}
      <section className="glass-panel rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Aim drills">
            {AIM_DRILLS.map((drill) => {
              const active = drill.id === drillId;
              return (
                <button
                  key={drill.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    sound.playClick();
                    setDrillId(drill.id);
                    setDurationSec(drill.defaultDurationSec);
                    phaseRef.current = "ready";
                    setPhase("ready");
                  }}
                  className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-md shadow-cyan-500/25"
                      : "border border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {drill.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 uppercase">
              Timer
            </span>
            {[30, 45, 60].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setDurationSec(sec);
                  phaseRef.current = "ready";
                  setPhase("ready");
                }}
                className={`font-mono-num cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  durationSec === sec
                    ? "border border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                    : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2.5 text-xs text-slate-400">
          <strong className="text-slate-200">{activeDrill.category}:</strong>{" "}
          {activeDrill.description}
        </p>
      </section>

      {/* Main 3D Aim Arena Stage */}
      <section
        ref={stageRef}
        className="relative overflow-hidden rounded-[1.75rem] border border-cyan-500/30 bg-[#060814] shadow-[0_24px_70px_-16px_rgba(6,182,212,0.3)]"
      >
        {/* Top Live Telemetry Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#090c1c]/90 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase">
                Time
              </span>
              <div className="font-mono-num text-base font-bold text-white">
                {hud.timeLeft}s
              </div>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase">
                Score
              </span>
              <div className="font-mono-num text-base font-bold text-cyan-300">
                {hud.score.toLocaleString()}
              </div>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase">
                {activeDrill.isContinuousTrack ? "Track %" : "Accuracy"}
              </span>
              <div className="font-mono-num text-base font-bold text-emerald-300">
                {liveAccuracy}%
              </div>
            </div>
            <div className="hidden sm:block">
              <span className="text-[10px] font-semibold text-slate-400 uppercase">
                {activeDrill.isContinuousTrack ? "Mode" : "Streak"}
              </span>
              <div className="font-mono-num flex items-center gap-1 text-base font-bold text-amber-300">
                <Flame className="h-3.5 w-3.5" />
                {activeDrill.isContinuousTrack ? "Smooth" : `${hud.streak}x`}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-num rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">
              {activeGame.shortName} • {profile.dpi} DPI • {formatSensNumber(profile.sensitivity)}
              {activeGame.sensUnit ?? ""}
            </span>
            <span className="font-mono-num hidden rounded-lg border border-violet-400/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-200 md:inline-flex">
              {metrics.inchesPer360.toFixed(2)} in/360° ({metrics.cmPer360.toFixed(1)} cm)
            </span>
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Toggle fullscreen arena"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-cyan-400/50 hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Fullscreen</span>
            </button>
          </div>
        </div>

        {/* 16:9 Perspective Canvas */}
        <div className="relative aspect-[16/10] w-full min-h-[380px] max-h-[640px] select-none sm:aspect-[16/9]">
          <canvas
            ref={canvasRef}
            onMouseDown={(e) => {
              if (e.button !== 0) return;
              if (phaseRef.current !== "running") return;
              if (!use2DCursorRef.current && document.pointerLockElement !== canvasRef.current) {
                void requestRawPointerLock();
                return;
              }
              mouseDownRef.current = true;
              fireShot();
            }}
            className={`h-full w-full block ${
              phase === "running" ? "cursor-none" : "cursor-crosshair"
            }`}
          />

          {/* Pointer lock raw-input pill */}
          {phase === "running" && (
            <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/55 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
              <Lock className="h-3 w-3 text-emerald-400" />
              <span>
                {use2DCursor
                  ? "2D Cursor Practice Mode"
                  : pointerLocked
                    ? rawLockStatus === "raw"
                      ? "3D Pointer Lock • Raw Input Active"
                      : "3D Pointer Lock Active"
                    : "Click arena to lock mouse"}
              </span>
              <span className="text-slate-500">•</span>
              <span>ESC Pause • R Restart</span>
            </div>
          )}

          {/* READY OVERLAY */}
          {phase === "ready" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060814]/78 p-6 text-center backdrop-blur-sm">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-xs font-bold tracking-wider text-cyan-200 uppercase">
                <Target className="h-3.5 w-3.5" />
                {activeDrill.name} • {durationSec}s
              </div>

              <h2 className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl">
                {use2DCursor
                  ? "Ready for 2D Cursor Practice"
                  : "Click to Lock Mouse & Enter 3D Arena"}
              </h2>

              <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-300 sm:text-sm">
                Matched to{" "}
                <strong className="text-white">{activeGame.name}</strong> at{" "}
                <strong className="font-mono-num text-cyan-300">
                  {metrics.inchesPer360.toFixed(2)} in/360°
                </strong>{" "}
                ({metrics.cmPer360.toFixed(1)} cm/360° • {profile.dpi} DPI •{" "}
                {metrics.horizontalFovDeg.toFixed(1)}° hFOV).
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void startOrRestartDrill(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/35 transition hover:scale-[1.02] hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-slate-950" />
                  Start {activeDrill.shortTag}
                </button>
                <button
                  type="button"
                  onClick={() => setUse2DCursor((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-white/15 bg-white/8 px-4 py-3.5 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
                >
                  <MousePointerClick className="h-4 w-4 text-cyan-300" />
                  {use2DCursor ? "Switch to 3D Pointer Lock" : "Use 2D Cursor (Touch/Trackpad)"}
                </button>
              </div>
            </div>
          )}

          {/* PAUSED OVERLAY */}
          {phase === "paused" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060814]/82 p-6 text-center backdrop-blur-md">
              <div className="text-xs font-bold tracking-widest text-amber-300 uppercase">
                Drill Paused
              </div>
              <h2 className="font-display mt-2 text-3xl font-bold text-white">
                {hud.timeLeft}s Remaining
              </h2>
              <p className="mt-1 font-mono-num text-sm text-slate-300">
                Score: <strong className="text-cyan-300">{hud.score.toLocaleString()}</strong> •{" "}
                {activeDrill.isContinuousTrack ? "Track" : "Accuracy"}: {liveAccuracy}%
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void resumeDrill()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-slate-950" />
                  Resume Drill
                </button>
                <button
                  type="button"
                  onClick={() => void startOrRestartDrill(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  <RotateCcw className="h-4 w-4" />
                  Restart (R)
                </button>
              </div>
            </div>
          )}

          {/* POST-RUN SCORECARD OVERLAY */}
          {phase === "finished" && summary && (
            <div className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-[#060814]/88 p-5 text-center backdrop-blur-md">
              {(() => {
                const rank = getAimRank(summary.drillId, summary.score);
                return (
                  <div className="w-full max-w-lg space-y-4">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${rank.badgeClass}`}
                      >
                        {rank.tier} Rank
                      </span>
                      {summary.isNewBest && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200">
                          <Trophy className="h-3.5 w-3.5" />
                          New Personal Best!
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="font-mono-num text-5xl font-black text-white">
                        {summary.score.toLocaleString()}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {getDrillById(summary.drillId).name} •{" "}
                        {summary.inchesPer360.toFixed(2)} in/360° ({summary.cmPer360.toFixed(1)} cm)
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          {activeDrill.isContinuousTrack ? "Time on Target" : "Accuracy"}
                        </div>
                        <div className="font-mono-num mt-0.5 text-lg font-bold text-emerald-300">
                          {summary.accuracy}%
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          {activeDrill.isContinuousTrack ? "Track Ticks" : "Kills / Min"}
                        </div>
                        <div className="font-mono-num mt-0.5 text-lg font-bold text-cyan-300">
                          {activeDrill.isContinuousTrack ? summary.hits : summary.kpm}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          Avg TTK
                        </div>
                        <div className="font-mono-num mt-0.5 text-lg font-bold text-violet-300">
                          {summary.avgTtkMs !== null ? `${summary.avgTtkMs}ms` : "N/A"}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          Best Streak
                        </div>
                        <div className="font-mono-num mt-0.5 text-lg font-bold text-amber-300">
                          {summary.bestStreak}x
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void startOrRestartDrill(true)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/30 transition hover:brightness-110"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Run Again (R)
                      </button>
                      <Link
                        to={calcHref}
                        className="inline-flex items-center gap-1.5 rounded-2xl border border-cyan-400/35 bg-cyan-500/15 px-4 py-3 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                      >
                        <Ruler className="h-4 w-4" />
                        Convert This Sens
                      </Link>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </section>

      {/* Calibration & Crosshair Control Deck */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSettingsTab("mouse")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                settingsTab === "mouse"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                  : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Sliders className="h-4 w-4" />
              DPI, Sensitivity &amp; FOV
            </button>
            <button
              type="button"
              onClick={() => setSettingsTab("crosshair")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                settingsTab === "crosshair"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                  : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Crosshair className="h-4 w-4" />
              Crosshair &amp; Targets
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Zap className="h-3.5 w-3.5 text-cyan-400" />
            <span>
              Synced live with{" "}
              <Link
                to={calcHref}
                className="font-semibold text-cyan-300 underline hover:text-cyan-200"
              >
                Inches/360° Calculator
              </Link>
            </span>
          </div>
        </div>

        {settingsTab === "mouse" ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* Game, DPI, Sensitivity */}
            <div className="space-y-4 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="aim-game-select"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Game Sensitivity Profile
                  </label>
                  <select
                    id="aim-game-select"
                    value={profile.gameId}
                    onChange={(e) => handleGamePresetChange(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-3 py-2.5 text-sm font-medium text-white"
                  >
                    {FPS_GAMES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="aim-dpi-input"
                      className="text-xs font-semibold text-slate-300"
                    >
                      Mouse DPI
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-400">
                      <input
                        type="checkbox"
                        checked={lockIn360OnDpi}
                        onChange={(e) => setLockIn360OnDpi(e.target.checked)}
                        className="accent-cyan-400"
                      />
                      Lock in/360°
                    </label>
                  </div>
                  <input
                    id="aim-dpi-input"
                    type="number"
                    min={50}
                    max={30000}
                    step={50}
                    value={profile.dpi}
                    onChange={(e) => handleDpiChange(Number(e.target.value))}
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-3 py-2.5 text-sm font-bold text-white"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {DPI_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleDpiChange(preset)}
                        className={`font-mono-num cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                          profile.dpi === preset
                            ? "bg-cyan-500/25 text-cyan-200 border border-cyan-400/50"
                            : "bg-white/5 text-slate-400 hover:text-white border border-white/10"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="aim-sens-input"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    In-Game Sensitivity ({activeGame.shortName})
                  </label>
                  <input
                    id="aim-sens-input"
                    type="number"
                    min={0.001}
                    max={500}
                    step={activeGame.sensStep}
                    value={profile.sensitivity}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val > 0) {
                        setProfile((prev) => ({ ...prev, sensitivity: val }));
                      }
                    }}
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-3 py-2.5 text-sm font-bold text-cyan-300"
                  />
                </div>

                <div>
                  <label
                    htmlFor="aim-in360-input"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Direct Inches / 360° Override
                  </label>
                  <input
                    id="aim-in360-input"
                    type="number"
                    min={1}
                    max={100}
                    step={0.25}
                    value={Number(metrics.inchesPer360.toFixed(2))}
                    onChange={(e) =>
                      handleDirectInches360Change(Number(e.target.value))
                    }
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-3 py-2.5 text-sm font-bold text-violet-300"
                  />
                </div>
              </div>

              {/* FOV + Raw Input + Accel */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="aim-fov-range" className="font-semibold text-slate-300">
                      FOV ({activeGame.fovType === "vertical" ? "Vertical" : activeGame.fovType === "h4_3" ? "4:3 Hor+" : "16:9 Hor"})
                    </label>
                    <span className="font-mono-num font-bold text-white">
                      {profile.fov}°
                    </span>
                  </div>
                  <input
                    id="aim-fov-range"
                    type="range"
                    min={60}
                    max={125}
                    step={1}
                    value={profile.fov}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        fov: Number(e.target.value),
                      }))
                    }
                    className="mt-2 w-full accent-cyan-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="aim-accel-select"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Mouse Acceleration
                  </label>
                  <select
                    id="aim-accel-select"
                    value={profile.accelMode}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        accelMode: e.target.value as AccelMode,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a0c1b] px-2.5 py-2 text-xs font-medium text-white"
                  >
                    <option value="off">Off (1:1 Linear)</option>
                    <option value="windows-epp">Windows EPP (Curve)</option>
                    <option value="rawaccel-linear">RawAccel Linear</option>
                  </select>
                </div>

                <div className="flex flex-col justify-center gap-2 pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      checked={profile.rawInput}
                      onChange={(e) =>
                        setProfile((prev) => ({
                          ...prev,
                          rawInput: e.target.checked,
                        }))
                      }
                      className="accent-emerald-400"
                    />
                    Raw Input (Bypass OS)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      checked={invertY}
                      onChange={(e) => setInvertY(e.target.checked)}
                      className="accent-violet-400"
                    />
                    Invert Y-Axis
                  </label>
                </div>
              </div>

              {!profile.rawInput && !activeGame.rawInputForced && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-200">
                      Windows Pointer Speed (Raw Input OFF)
                    </span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {WINDOWS_POINTER_SPEEDS[profile.windowsNotch - 1]?.label}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={11}
                    step={1}
                    value={profile.windowsNotch}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        windowsNotch: Number(e.target.value),
                      }))
                    }
                    className="mt-2 w-full accent-amber-400"
                  />
                </div>
              )}
            </div>

            {/* Live Physics Summary Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-black/30 p-4 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-cyan-300 uppercase">
                    Active Aim Calibration
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                    {metrics.aimStyle.label}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 p-3">
                    <div className="text-[10px] font-semibold text-cyan-200/80 uppercase">
                      Inches / 360°
                    </div>
                    <div className="font-mono-num mt-0.5 text-2xl font-black text-white">
                      {metrics.inchesPer360.toFixed(2)}&quot;
                    </div>
                  </div>
                  <div className="rounded-xl border border-violet-400/25 bg-violet-500/10 p-3">
                    <div className="text-[10px] font-semibold text-violet-200/80 uppercase">
                      cm / 360°
                    </div>
                    <div className="font-mono-num mt-0.5 text-2xl font-black text-white">
                      {metrics.cmPer360.toFixed(1)} cm
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <div className="text-[10px] text-slate-400 uppercase">
                      180° Swipe
                    </div>
                    <div className="font-mono-num text-sm font-bold text-slate-100">
                      {metrics.inchesPer180.toFixed(2)}&quot; ({metrics.cmPer180.toFixed(1)} cm)
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <div className="text-[10px] text-slate-400 uppercase">
                      Game eDPI
                    </div>
                    <div className="font-mono-num text-sm font-bold text-slate-100">
                      {Math.round(metrics.edpi).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                <span className="text-slate-400">
                  True 16:9 hFOV:{" "}
                  <strong className="font-mono-num text-slate-200">
                    {metrics.horizontalFovDeg.toFixed(1)}°
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const def = createDefaultFpsProfile();
                    setProfile({
                      ...def,
                      accelSlope: DEFAULT_ACCEL_CONFIG.linearSlope,
                      accelOffset: DEFAULT_ACCEL_CONFIG.offsetInPerSec,
                      accelCap: DEFAULT_ACCEL_CONFIG.capMultiplier,
                    });
                    setInvertY(false);
                    sound.playClick();
                  }}
                  className="cursor-pointer font-semibold text-slate-400 hover:text-white"
                >
                  Reset Defaults
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Crosshair & Target Theme Customizer */
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-slate-300">
                    Crosshair Style
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "cross-dot", label: "Cross + Dot" },
                        { id: "cross", label: "Classic Cross" },
                        { id: "dot", label: "Center Dot" },
                        { id: "circle", label: "Precision Ring" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setCrosshair((c) => ({ ...c, style: opt.id }))
                        }
                        className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition ${
                          crosshair.style === opt.id
                            ? "border border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                            : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-300">
                    Crosshair Color
                  </span>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {CROSSHAIR_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Crosshair color ${hex}`}
                        onClick={() => setCrosshair((c) => ({ ...c, color: hex }))}
                        className={`h-8 w-8 cursor-pointer rounded-full border-2 transition ${
                          crosshair.color === hex
                            ? "scale-110 border-white shadow-lg"
                            : "border-white/20"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={crosshair.outline}
                      onChange={(e) =>
                        setCrosshair((c) => ({ ...c, outline: e.target.checked }))
                      }
                      className="accent-cyan-400"
                    />
                    Black Contrast Outline
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Length</span>
                    <span className="font-mono-num text-white">{crosshair.size}px</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={18}
                    value={crosshair.size}
                    onChange={(e) =>
                      setCrosshair((c) => ({ ...c, size: Number(e.target.value) }))
                    }
                    className="mt-1.5 w-full accent-cyan-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Thickness</span>
                    <span className="font-mono-num text-white">
                      {crosshair.thickness}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={crosshair.thickness}
                    onChange={(e) =>
                      setCrosshair((c) => ({
                        ...c,
                        thickness: Number(e.target.value),
                      }))
                    }
                    className="mt-1.5 w-full accent-cyan-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Center Gap</span>
                    <span className="font-mono-num text-white">{crosshair.gap}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    value={crosshair.gap}
                    onChange={(e) =>
                      setCrosshair((c) => ({ ...c, gap: Number(e.target.value) }))
                    }
                    className="mt-1.5 w-full accent-cyan-400"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-300">
                  Target Orb Color Theme
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {TARGET_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeId(t.id)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        themeId === t.id
                          ? "border-white/50 bg-white/15 text-white"
                          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: t.mid }}
                      />
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live SVG Crosshair Preview */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#070a18] p-6 lg:col-span-5">
              <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                Live Crosshair Preview
              </div>
              <svg
                viewBox="0 0 120 120"
                className="h-32 w-32 rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.16),#050712_70%)]"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="24"
                  fill={activeTheme.mid}
                  fillOpacity="0.22"
                  stroke={activeTheme.mid}
                  strokeOpacity="0.45"
                />
                {(crosshair.style === "cross" || crosshair.style === "cross-dot") && (
                  <>
                    <line
                      x1={60 - crosshair.gap - crosshair.size}
                      y1="60"
                      x2={60 - crosshair.gap}
                      y2="60"
                      stroke={crosshair.color}
                      strokeWidth={crosshair.thickness}
                    />
                    <line
                      x1={60 + crosshair.gap}
                      y1="60"
                      x2={60 + crosshair.gap + crosshair.size}
                      y2="60"
                      stroke={crosshair.color}
                      strokeWidth={crosshair.thickness}
                    />
                    <line
                      x1="60"
                      y1={60 - crosshair.gap - crosshair.size}
                      x2="60"
                      y2={60 - crosshair.gap}
                      stroke={crosshair.color}
                      strokeWidth={crosshair.thickness}
                    />
                    <line
                      x1="60"
                      y1={60 + crosshair.gap}
                      x2="60"
                      y2={60 + crosshair.gap + crosshair.size}
                      stroke={crosshair.color}
                      strokeWidth={crosshair.thickness}
                    />
                  </>
                )}
                {(crosshair.style === "dot" || crosshair.style === "cross-dot") && (
                  <circle
                    cx="60"
                    cy="60"
                    r={Math.max(1.5, crosshair.thickness * 0.7)}
                    fill={crosshair.color}
                  />
                )}
                {crosshair.style === "circle" && (
                  <>
                    <circle
                      cx="60"
                      cy="60"
                      r={Math.max(4, crosshair.size + crosshair.gap * 0.5)}
                      fill="none"
                      stroke={crosshair.color}
                      strokeWidth={crosshair.thickness}
                    />
                    <circle cx="60" cy="60" r="1.5" fill={crosshair.color} />
                  </>
                )}
              </svg>
              <button
                type="button"
                onClick={() => setCrosshair(DEFAULT_CROSSHAIR)}
                className="mt-3 cursor-pointer text-xs font-semibold text-slate-400 hover:text-white"
              >
                Reset Crosshair
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
