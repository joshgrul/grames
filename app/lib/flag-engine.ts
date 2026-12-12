import { FLAGS, type FlagEntry, type RegionFilter } from "~/data/flags";
import { shuffle } from "~/lib/memory-engine";

export function getFlagsByRegion(region: RegionFilter): FlagEntry[] {
  if (region === "All") return FLAGS;
  return FLAGS.filter((f) => f.region === region);
}

export interface FlagRound {
  target: FlagEntry;
  options: FlagEntry[];
}

/**
 * Generates a round with 1 target flag and 3 guaranteed-unique distractors.
 * Avoids repeating the most recent target when pool size permits.
 */
export function createFlagRound(
  pool: readonly FlagEntry[],
  previousCode?: string,
  rng = Math.random
): FlagRound {
  const eligible =
    pool.length > 1 && previousCode
      ? pool.filter((f) => f.code !== previousCode)
      : [...pool];

  const target = eligible[Math.floor(rng() * eligible.length)];
  const others = shuffle(
    pool.filter((f) => f.code !== target.code),
    rng
  ).slice(0, 3);

  return {
    target,
    options: shuffle([target, ...others], rng),
  };
}

/**
 * Builds a fixed-length deck of non-repeating rounds (used for Speedrun 15).
 */
export function createFlagDeck(
  pool: readonly FlagEntry[],
  count: number,
  rng = Math.random
): FlagRound[] {
  const targets = shuffle(pool, rng).slice(0, Math.min(count, pool.length));
  return targets.map((target) => {
    const others = shuffle(
      pool.filter((f) => f.code !== target.code),
      rng
    ).slice(0, 3);
    return {
      target,
      options: shuffle([target, ...others], rng),
    };
  });
}
