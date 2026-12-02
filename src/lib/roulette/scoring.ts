import { TIERS } from "./tierlist";
import type { TierName, TierlistState } from "./types";

// Mirror of the API's `computeGeneral` (passoca-api/src/services/roulette/
// tierlist.ts). The server stays the source of truth for the general list;
// this copy only *explains* a placement, so keep the constants in sync.

/** Points a placement in each tier starts from. */
export const TIER_BASE: Record<TierName, number> = { S: 600, A: 500, B: 400, C: 300, D: 200 };
/** Max within-tier bonus: the top of a tier gets +50, the bottom +0. */
export const POSITION_K = 50;
/** Where each tier's band is centred — the average snaps to the nearest one. */
export const TIER_CENTER: Record<TierName, number> = Object.fromEntries(
  TIERS.map((t) => [t, TIER_BASE[t] + POSITION_K / 2])
) as Record<TierName, number>;
/** Lowest average that still lands in each tier (ties round up a tier). */
export const TIER_FLOOR: Record<TierName, number> = { S: 575, A: 475, B: 375, C: 275, D: -Infinity };

/** One person's contribution to a film's score. */
export interface ScoreVote {
  name: string;
  tier: TierName;
  /** 0-based slot inside their tier (0 = leftmost = best). */
  position: number;
  /** How many films they put in that tier. */
  tierSize: number;
  /** Within-tier bonus, 0..50. */
  bonus: number;
  /** TIER_BASE + bonus. */
  raw: number;
}

export interface PlacementRoute {
  votes: ScoreVote[];
  /** Mean of the raw scores — only people who ranked the film count. */
  score: number;
  tier: TierName;
  /** Distance from the score to the nearest band edge (how close a call it was). */
  margin: number;
  /** The tier on the other side of that nearest edge, if any. */
  neighbour: TierName | null;
  /** 1-based slot inside the general tier (films are ordered by score). */
  rank: number;
  /** How many people have a list at all. */
  listCount: number;
}

export function bonusFor(position: number, tierSize: number): number {
  return ((tierSize - 1 - position) / tierSize) * POSITION_K;
}

/** Tier whose band contains `score` — same rule as the server's `tierForScore`. */
export function tierForScore(score: number): TierName {
  let best: TierName = "D";
  let bestDist = Infinity;
  for (const tier of TIERS) {
    const dist = Math.abs(score - TIER_CENTER[tier]);
    if (dist < bestDist) {
      best = tier;
      bestDist = dist;
    }
  }
  return best;
}

function votesFor(key: string, submissions: TierlistState["submissions"]): ScoreVote[] {
  return Object.keys(submissions)
    .sort()
    .flatMap((name) => {
      const list = submissions[name];
      const p = list.find((x) => x.key === key);
      if (!p) return [];
      const tierSize = list.filter((x) => x.tier === p.tier).length;
      const bonus = bonusFor(p.position, tierSize);
      return [{ name, tier: p.tier, position: p.position, tierSize, bonus, raw: TIER_BASE[p.tier] + bonus }];
    });
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** How a film got to its general placement, step by step. Null if nobody ranked it. */
export function placementRoute(key: string, state: TierlistState): PlacementRoute | null {
  const votes = votesFor(key, state.submissions);
  if (votes.length === 0) return null;
  const score = mean(votes.map((v) => v.raw));
  const tier = tierForScore(score);

  const i = TIERS.indexOf(tier);
  const upper = i > 0 ? TIER_FLOOR[TIERS[i - 1]] : Infinity; // first score of the tier above
  const lower = TIER_FLOOR[tier];
  const toUpper = upper - score;
  const toLower = score - lower;
  const neighbour =
    toUpper <= toLower ? (i > 0 ? TIERS[i - 1] : null) : i < TIERS.length - 1 ? TIERS[i + 1] : null;
  const margin = neighbour ? Math.min(toUpper, toLower) : 0;

  const inTier = state.general[tier] ?? [];
  const rank = inTier.indexOf(key) + 1 || inTier.length + 1;

  return { votes, score, tier, margin, neighbour, rank, listCount: Object.keys(state.submissions).length };
}

/** Every computed score/bonus in one format: one decimal, always. */
export function fmtScore(n: number): string {
  return n.toFixed(1);
}
