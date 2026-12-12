import { useCallback, useEffect, useRef, useState } from "react";
import {
  Crown,
  Fingerprint,
  ListOrdered,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Users,
} from "lucide-react";
import { ConfettiBurst } from "~/components/ConfettiBurst";
import { GameHeader } from "~/components/GameHeader";
import {
  PLAYER_PALETTE,
  createDefaultPlayers,
  generateTurnOrder,
  pickRandomWinner,
  type PlayerSlot,
} from "~/lib/picker-engine";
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
    "Pick who goes first in seconds for board game night! Drop fingers on the multi-touch Orb Pad or spin a 2–8 player neon Roster Wheel to choose a winner or full turn order.";
  return buildPageMeta({
    title: "Who Goes First — Free Finger & Turn Order Picker | GRames 2027",
    description,
    path: "/whogoesfirst",
    keywords:
      "who goes first app, finger chooser online, random turn order picker, board game first player picker, GRames",
    jsonLd: buildGameJsonLd({
      name: "Who Goes First",
      description,
      path: "/whogoesfirst",
      genre: "Party / Utility",
      playMode: "MultiPlayer",
    }),
  });
}

type PickerTab = "roster" | "pad";

interface PadOrb {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  color: string;
  glow: string;
}

export default function WhoGoesFirstRoute() {
  const [tab, setTab] = useState<PickerTab>("roster");
  const [players, setPlayers] = useState<PlayerSlot[]>(() =>
    createDefaultPlayers(4)
  );
  const [spinning, setSpinning] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [winner, setWinner] = useState<PlayerSlot | null>(null);
  const [turnOrder, setTurnOrder] = useState<PlayerSlot[]>([]);
  const [totalPicks, setTotalPicks] = useState(0);

  // Touch / Orb Pad state
  const [orbs, setOrbs] = useState<PadOrb[]>([]);
  const [orbWinnerId, setOrbWinnerId] = useState<string | null>(null);
  const [orbScanningId, setOrbScanningId] = useState<string | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setTotalPicks(loadStats().bests.whoGoesFirstSpins);
    return subscribeStats(() =>
      setTotalPicks(loadStats().bests.whoGoesFirstSpins)
    );
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const recordPick = useCallback(() => {
    recordGamePlay("whogoesfirst", (stats) => {
      stats.bests.whoGoesFirstSpins += 1;
      unlockAchievement(stats, "party_starter");
    });
  }, []);

  const updatePlayerCount = (delta: number) => {
    if (spinning) return;
    sound.playClick();
    setWinner(null);
    setTurnOrder([]);
    setPlayers((prev) => {
      const nextCount = Math.max(
        2,
        Math.min(PLAYER_PALETTE.length, prev.length + delta)
      );
      if (nextCount === prev.length) return prev;
      if (nextCount < prev.length) return prev.slice(0, nextCount);
      const nextIndex = prev.length;
      return [
        ...prev,
        {
          id: `player-${nextIndex + 1}`,
          name: `Player ${nextIndex + 1}`,
          color: PLAYER_PALETTE[nextIndex].color,
          glow: PLAYER_PALETTE[nextIndex].glow,
        },
      ];
    });
  };

  const cycleColor = (id: string) => {
    if (spinning) return;
    sound.playClick();
    setPlayers((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const idx = PLAYER_PALETTE.findIndex((c) => c.color === p.color);
        const next = PLAYER_PALETTE[(idx + 1) % PLAYER_PALETTE.length];
        return { ...p, color: next.color, glow: next.glow };
      })
    );
  };

  const renamePlayer = (id: string, name: string) => {
    setPlayers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name } : p))
    );
  };

  const runSpotlightSpin = (fullOrder: boolean) => {
    if (spinning || players.length < 2) return;
    setSpinning(true);
    setWinner(null);
    setTurnOrder([]);

    const chosen = pickRandomWinner(players);
    const totalSteps = 18 + Math.floor(Math.random() * 8);
    let step = 0;

    const advance = () => {
      if (step < totalSteps) {
        const current = players[step % players.length];
        setHighlightId(current.id);
        sound.playTick(step * 0.4);
        step += 1;
        const delay = 55 + Math.pow(step / totalSteps, 2) * 210;
        timerRef.current = window.setTimeout(advance, delay);
      } else {
        setHighlightId(chosen.id);
        setSpinning(false);
        sound.playWin();
        recordPick();

        if (fullOrder) {
          const rest = generateTurnOrder(
            players.filter((p) => p.id !== chosen.id)
          );
          setTurnOrder([chosen, ...rest]);
          setWinner(chosen);
        } else {
          setWinner(chosen);
        }
      }
    };

    advance();
  };

  // Orb Pad interaction (click or touch to drop colored player orbs)
  const addOrbAt = (clientX: number, clientY: number) => {
    if (spinning || !padRef.current) return;
    if (orbs.length >= PLAYER_PALETTE.length) return;
    const rect = padRef.current.getBoundingClientRect();
    const xPct = Math.max(
      10,
      Math.min(90, ((clientX - rect.left) / rect.width) * 100)
    );
    const yPct = Math.max(
      14,
      Math.min(86, ((clientY - rect.top) / rect.height) * 100)
    );
    const idx = orbs.length;
    const palette = PLAYER_PALETTE[idx % PLAYER_PALETTE.length];
    sound.playFlip();
    setOrbWinnerId(null);
    setOrbs((prev) => [
      ...prev,
      {
        id: `orb-${Date.now()}-${idx}`,
        label: `P${idx + 1}`,
        xPct,
        yPct,
        color: palette.color,
        glow: palette.glow,
      },
    ]);
  };

  const runOrbSelection = () => {
    if (spinning || orbs.length < 2) return;
    setSpinning(true);
    setOrbWinnerId(null);
    const chosen = pickRandomWinner(orbs);
    const totalSteps = 16 + Math.floor(Math.random() * 6);
    let step = 0;

    const advance = () => {
      if (step < totalSteps) {
        const current = orbs[step % orbs.length];
        setOrbScanningId(current.id);
        sound.playTick(step * 0.45);
        step += 1;
        const delay = 60 + Math.pow(step / totalSteps, 2) * 200;
        timerRef.current = window.setTimeout(advance, delay);
      } else {
        setOrbScanningId(null);
        setOrbWinnerId(chosen.id);
        setSpinning(false);
        sound.playWin();
        recordPick();
      }
    };

    advance();
  };

  const winningOrb = orbs.find((o) => o.id === orbWinnerId) ?? null;

  return (
    <div className="space-y-6 pb-8">
      <ConfettiBurst active={Boolean(winner || orbWinnerId)} />

      <GameHeader
        emoji="🎲"
        title="Who Goes First"
        subtitle="Born from ideas.txt: pick player counts, assign vibrant colors, and settle turn order."
        badge="From Ideas"
        bestLabel={totalPicks > 0 ? `${totalPicks} picks made` : null}
        controlsHint="Customize players or tap the Touch Pad"
      />

      {/* Tab Switcher */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setTab("roster");
            }}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              tab === "roster"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30"
                : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <Users className="h-4 w-4" />
            Roster & Colors
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setTab("pad");
            }}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              tab === "pad"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30"
                : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <Fingerprint className="h-4 w-4" />
            Orb Touch Pad
          </button>
        </div>

        {tab === "roster" && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">
              Players:
            </span>
            <button
              type="button"
              disabled={players.length <= 2 || spinning}
              onClick={() => updatePlayerCount(-1)}
              aria-label="Remove player"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/15 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="font-mono-num w-6 text-center text-sm font-bold text-white">
              {players.length}
            </span>
            <button
              type="button"
              disabled={players.length >= PLAYER_PALETTE.length || spinning}
              onClick={() => updatePlayerCount(1)}
              aria-label="Add player"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/15 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {tab === "roster" ? (
        <div className="space-y-6">
          {/* Player Color Cards */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {players.map((player) => {
              const isHighlighted = highlightId === player.id;
              const isWinner = winner?.id === player.id;
              return (
                <div
                  key={player.id}
                  style={{
                    borderColor:
                      isHighlighted || isWinner
                        ? player.color
                        : "rgba(255,255,255,0.12)",
                    boxShadow:
                      isHighlighted || isWinner
                        ? `0 0 32px -4px ${player.glow}`
                        : undefined,
                  }}
                  className={`glass-panel relative flex flex-col gap-3 rounded-2xl border-2 p-4 transition-all duration-150 ${
                    isWinner
                      ? "scale-[1.03] bg-white/10"
                      : isHighlighted
                        ? "scale-[1.02]"
                        : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => cycleColor(player.id)}
                      title="Click to switch color"
                      style={{ backgroundColor: player.color }}
                      className="h-8 w-8 shrink-0 cursor-pointer rounded-full border-2 border-white/40 shadow-md transition hover:scale-110"
                    />
                    {isWinner && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-300 border border-amber-400/40">
                        <Crown className="h-3.5 w-3.5" />
                        Goes First!
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={player.name}
                    maxLength={20}
                    disabled={spinning}
                    onChange={(e) => renamePlayer(player.id, e.target.value)}
                    aria-label={`Name for ${player.id}`}
                    className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm font-semibold text-white focus:border-violet-400 focus:outline-none"
                  />
                  <div className="text-[11px] text-slate-400">
                    Tap color dot to customize
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={spinning}
              onClick={() => runSpotlightSpin(false)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/30 transition hover:scale-[1.02] hover:brightness-110 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {spinning ? "Selecting..." : "Pick Who Goes First"}
            </button>

            <button
              type="button"
              disabled={spinning}
              onClick={() => runSpotlightSpin(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-white/8 px-5 py-3.5 text-sm font-semibold text-white transition hover:border-amber-400/50 hover:bg-white/14 disabled:opacity-50"
            >
              <ListOrdered className="h-4 w-4 text-amber-300" />
              Generate Full Turn Order
            </button>
          </div>

          {/* Winner & Turn Order Result */}
          {winner && !spinning && (
            <div className="glass-panel animate-pop-in mx-auto max-w-2xl rounded-3xl p-6 text-center">
              <div
                style={{
                  backgroundColor: winner.color,
                  boxShadow: `0 0 40px ${winner.glow}`,
                }}
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-2xl text-white"
              >
                <Crown className="h-8 w-8" />
              </div>
              <h2 className="font-display mt-3 text-3xl font-bold text-white">
                {winner.name} goes first!
              </h2>

              {turnOrder.length > 0 && (
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {turnOrder.map((p, idx) => (
                    <div
                      key={p.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-black/30 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <span className="font-mono-num text-slate-400">
                        #{idx + 1}
                      </span>
                      <span
                        style={{ backgroundColor: p.color }}
                        className="h-3 w-3 rounded-full"
                      />
                      <span>{p.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Interactive Orb Touch Pad */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-300">
              Tap or click anywhere on the arena to drop colored player orbs (up
              to 8), then hit <strong className="text-white">Pick Orb</strong>.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={orbs.length < 2 || spinning}
                onClick={runOrbSelection}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 disabled:opacity-40 sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                {spinning ? "Scanning..." : `Pick Orb (${orbs.length})`}
              </button>
              <button
                type="button"
                disabled={spinning}
                onClick={() => {
                  sound.playClick();
                  setOrbs([]);
                  setOrbWinnerId(null);
                  setOrbScanningId(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>

          <div
            ref={padRef}
            onClick={(e) => addOrbAt(e.clientX, e.clientY)}
            className="glass-panel relative h-[380px] w-full cursor-crosshair overflow-hidden rounded-3xl border-dashed border-amber-400/35 bg-[#090b1a] select-none sm:h-[420px]"
          >
            {orbs.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-400">
                <Fingerprint className="h-12 w-12 text-amber-400/60" />
                <div className="font-display mt-3 text-lg font-bold text-slate-200">
                  Tap to Place Player Orbs
                </div>
                <p className="mt-1 max-w-sm text-xs">
                  Each player taps a spot on the pad to claim a color ring. Add
                  at least 2 orbs to crown a winner.
                </p>
              </div>
            )}

            {orbs.map((orb) => {
              const isWinner = orb.id === orbWinnerId;
              const isScan = orb.id === orbScanningId;
              const dimmed = Boolean(orbWinnerId && !isWinner);

              return (
                <div
                  key={orb.id}
                  style={{
                    left: `${orb.xPct}%`,
                    top: `${orb.yPct}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                  className={`pointer-events-none absolute transition-opacity duration-300 ${
                    dimmed ? "opacity-25" : "opacity-100"
                  }`}
                >
                  {(isWinner || isScan) && (
                    <span
                      style={{ borderColor: orb.color }}
                      className="animate-pulse-ring absolute -inset-4 rounded-full border-4"
                    />
                  )}
                  <div
                    style={{
                      backgroundColor: orb.color,
                      boxShadow: `0 0 ${isWinner ? 50 : 24}px ${orb.glow}`,
                    }}
                    className={`flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/70 font-display text-lg font-bold text-white transition-transform ${
                      isWinner ? "scale-125" : isScan ? "scale-110" : ""
                    }`}
                  >
                    {isWinner ? <Crown className="h-7 w-7" /> : orb.label}
                  </div>
                </div>
              );
            })}

            {winningOrb && (
              <div className="animate-pop-in pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/50 bg-[#0b0d1f]/90 px-5 py-2 text-sm font-bold text-amber-200 shadow-xl">
                👑 {winningOrb.label} goes first!
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
