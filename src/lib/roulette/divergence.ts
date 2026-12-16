import { TIER_BASE, bonusFor, tierForScore } from "./scoring";
import type { TierItem, TierName, TierlistState } from "./types";

// How far each person's list sits from everyone else's. Scores use the same
// raw points as the general list (TIER_BASE + within-tier bonus, 100 pts = one
// tier), and the consensus a person is compared against leaves that person
// out, so nobody pulls the average toward themselves.

/** Fewer shared films than this and a person's average is too noisy to rank. */
export const MIN_SHARED = 3;
/** How many off-grid films each panel lists. */
export const TOP_FILMS = 3;

export interface FilmDivergence {
  item: TierItem;
  /** Their own tier for the film. */
  tier: TierName;
  /** The tier the others' average lands in. */
  othersTier: TierName;
  /** Their raw score minus the others' mean, in tiers (+ = they liked it more). */
  delta: number;
  /** How many other people ranked it. */
  others: number;
}

export interface UserDivergence {
  name: string;
  /** Mean |delta| over the films they share with someone else, in tiers. */
  score: number;
  /** Films they ranked that at least one other person ranked too. */
  shared: number;
  /** Their films, most off-grid first. */
  films: FilmDivergence[];
}

/** Each person's raw score per film key. */
function rawScores(submissions: TierlistState["submissions"]): Map<string, Map<string, number>> {
  const byName = new Map<string, Map<string, number>>();
  for (const [name, list] of Object.entries(submissions)) {
    const sizes = new Map<TierName, number>();
    for (const p of list) sizes.set(p.tier, (sizes.get(p.tier) ?? 0) + 1);
    const raws = new Map<string, number>();
    for (const p of list) raws.set(p.key, TIER_BASE[p.tier] + bonusFor(p.position, sizes.get(p.tier)!));
    byName.set(name, raws);
  }
  return byName;
}

/** Everyone's divergence from the rest of the group, most off-grid first. */
export function divergences(state: TierlistState): UserDivergence[] {
  const items = new Map(state.items.map((i) => [i.key, i]));
  const raws = rawScores(state.submissions);
  const result: UserDivergence[] = [];

  for (const [name, mine] of raws) {
    const films: FilmDivergence[] = [];
    for (const [key, raw] of mine) {
      const item = items.get(key);
      if (!item) continue;
      const others: number[] = [];
      for (const [other, theirs] of raws) {
        if (other === name) continue;
        const r = theirs.get(key);
        if (r !== undefined) others.push(r);
      }
      if (others.length === 0) continue;
      const othersMean = others.reduce((a, b) => a + b, 0) / others.length;
      films.push({
        item,
        tier: tierForScore(raw),
        othersTier: tierForScore(othersMean),
        delta: (raw - othersMean) / 100,
        others: others.length,
      });
    }
    if (films.length === 0) continue;
    films.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    const score = films.reduce((a, f) => a + Math.abs(f.delta), 0) / films.length;
    result.push({ name, score, shared: films.length, films });
  }

  return result.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

/** The two ends of the scale, among people with enough shared films. */
export function divergenceExtremes(
  state: TierlistState
): { offGrid: UserDivergence; average: UserDivergence } | null {
  const ranked = divergences(state).filter((d) => d.shared >= MIN_SHARED);
  if (ranked.length < 2) return null;
  return { offGrid: ranked[0], average: ranked[ranked.length - 1] };
}
