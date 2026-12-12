export type SimonMode = "classic" | "turbo" | "mirror";

export interface SimonPadDef {
  id: number;
  label: string;
  keyHint: string;
  baseClass: string;
  activeClass: string;
  glowColor: string;
}

export const SIMON_PADS: SimonPadDef[] = [
  {
    id: 0,
    label: "Emerald",
    keyHint: "Q",
    baseClass: "from-emerald-600/80 to-emerald-800/90 border-emerald-400/40",
    activeClass:
      "from-emerald-300 to-emerald-400 border-emerald-200 shadow-[0_0_48px_rgba(52,211,153,0.9)] scale-[0.98]",
    glowColor: "#34d399",
  },
  {
    id: 1,
    label: "Rose",
    keyHint: "W",
    baseClass: "from-rose-600/80 to-rose-800/90 border-rose-400/40",
    activeClass:
      "from-rose-300 to-rose-400 border-rose-200 shadow-[0_0_48px_rgba(251,113,133,0.9)] scale-[0.98]",
    glowColor: "#fb7185",
  },
  {
    id: 2,
    label: "Amber",
    keyHint: "A",
    baseClass: "from-amber-500/80 to-amber-700/90 border-amber-300/40",
    activeClass:
      "from-amber-200 to-amber-300 border-amber-100 shadow-[0_0_48px_rgba(251,191,36,0.9)] scale-[0.98]",
    glowColor: "#fbbf24",
  },
  {
    id: 3,
    label: "Cobalt",
    keyHint: "S",
    baseClass: "from-blue-600/80 to-indigo-800/90 border-blue-400/40",
    activeClass:
      "from-sky-300 to-blue-400 border-sky-200 shadow-[0_0_48px_rgba(56,189,248,0.9)] scale-[0.98]",
    glowColor: "#38bdf8",
  },
];

export function nextSequenceStep(
  current: readonly number[],
  rng = Math.random
): number[] {
  return [...current, Math.floor(rng() * 4)];
}

export function getExpectedSequence(
  sequence: readonly number[],
  mode: SimonMode
): number[] {
  return mode === "mirror" ? [...sequence].reverse() : [...sequence];
}

export function getPlaybackStepMs(round: number, mode: SimonMode): number {
  if (mode === "turbo") {
    return Math.max(210, 480 - round * 28);
  }
  return Math.max(300, 620 - round * 22);
}

export function evaluateSimonInput(
  sequence: readonly number[],
  inputIndex: number,
  padId: number,
  mode: SimonMode
): "correct-step" | "round-complete" | "wrong" {
  const expected = getExpectedSequence(sequence, mode);
  if (expected[inputIndex] !== padId) {
    return "wrong";
  }
  if (inputIndex === expected.length - 1) {
    return "round-complete";
  }
  return "correct-step";
}
