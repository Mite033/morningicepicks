import type { Confidence, Leg, Parlay, Sport, Tier } from "./types";
import { TIER_META } from "./types";
import { combineOdds, impliedProb } from "./odds";

export const edgeOf = (leg: Leg) => leg.modelProb - impliedProb(leg.odds);

/** Ranking score for "Top Single Picks": probability first, then price edge. */
export function pickScore(leg: Leg): number {
  return leg.modelProb * 0.6 + edgeOf(leg) * 2.2 - (leg.odds < -250 ? 0.1 : 0);
}

/** Keep the best few legs per game, ranked globally. */
export function selectSingles(candidates: Leg[], perGame = 4): Leg[] {
  const byGame = new Map<string, Leg[]>();
  for (const leg of candidates) {
    const list = byGame.get(leg.gameId) ?? [];
    list.push(leg);
    byGame.set(leg.gameId, list);
  }
  const kept: Leg[] = [];
  for (const list of byGame.values()) {
    list.sort((a, b) => pickScore(b) - pickScore(a));
    kept.push(...list.slice(0, perGame));
  }
  return kept.sort((a, b) => pickScore(b) - pickScore(a));
}

/** Take the first `n` legs from `pool`, never two from the same game (avoids correlated legs). */
function distinctGames(pool: Leg[], n: number): Leg[] {
  const seen = new Set<string>();
  const out: Leg[] = [];
  for (const leg of pool) {
    if (seen.has(leg.gameId)) continue;
    seen.add(leg.gameId);
    out.push(leg);
    if (out.length === n) return out;
  }
  return [];
}

function parlayConfidence(p: number): Confidence {
  if (p >= 0.38) return "high";
  if (p >= 0.18) return "medium";
  return "low";
}

function makeParlay(sport: Sport, date: string, tier: Tier, legs: Leg[]): Parlay {
  const modelProb = legs.reduce((acc, l) => acc * l.modelProb, 1);
  return {
    id: `${date}-${sport}-${tier}`,
    sport,
    tier,
    title: TIER_META[tier].title,
    blurb: TIER_META[tier].blurb,
    legs,
    combinedOdds: combineOdds(legs.map((l) => l.odds)),
    modelProb,
    confidence: parlayConfidence(modelProb),
  };
}

/** Builds the three daily cards for one sport. Tiers without enough games are omitted. */
export function buildParlays(sport: Sport, date: string, singles: Leg[]): Parlay[] {
  const pool = singles.filter((l) => l.sport === sport);
  if (pool.length === 0) return [];
  const used = new Set<string>();
  const out: Parlay[] = [];

  // 1) Anchor: highest-probability legs at playable prices.
  let anchorPool = pool.filter((l) => l.modelProb >= 0.6 && l.odds >= -320 && l.odds <= 110);
  if (anchorPool.length < 2) anchorPool = pool.filter((l) => l.modelProb >= 0.55 && l.odds >= -320);
  anchorPool.sort((a, b) => b.modelProb - a.modelProb);
  const anchor = distinctGames(anchorPool, 2);
  if (anchor.length === 2) {
    out.push(makeParlay(sport, date, "anchor", anchor));
    anchor.forEach((l) => used.add(l.id));
  }

  // 2) Balanced: best value among medium-probability legs.
  const balancedPool = pool
    .filter((l) => l.modelProb >= 0.5 && l.modelProb <= 0.74 && l.odds >= -250)
    .sort((a, b) => pickScore(b) - pickScore(a));
  const fresh = balancedPool.filter((l) => !used.has(l.id));
  const balanced = distinctGames(fresh, 3).length === 3 ? distinctGames(fresh, 3) : distinctGames(balancedPool, 3);
  if (balanced.length === 3) {
    out.push(makeParlay(sport, date, "balanced", balanced));
    balanced.forEach((l) => used.add(l.id));
  }

  // 3) Longshot: four or more legs, ranked by price edge.
  const gameCount = new Set(pool.map((l) => l.gameId)).size;
  const byEdge = (a: Leg, b: Leg) => edgeOf(b) - edgeOf(a) || b.modelProb - a.modelProb;
  const n = gameCount >= 7 ? 5 : 4;
  // Prefer plus-money-ish prices on fresh legs; widen step by step so every sport
  // with at least 4 games still gets its longshot card.
  let longshot: Leg[] = [];
  for (const minOdds of [-140, -220, -400]) {
    const tierPool = pool.filter((l) => l.odds >= minOdds).sort(byEdge);
    const attempts = [tierPool.filter((l) => !used.has(l.id)), tierPool];
    for (const candidates of attempts) {
      for (const size of n === 5 ? [5, 4] : [4]) {
        longshot = distinctGames(candidates, size);
        if (longshot.length >= 4) break;
      }
      if (longshot.length >= 4) break;
    }
    if (longshot.length >= 4) break;
  }
  if (longshot.length >= 4) out.push(makeParlay(sport, date, "longshot", longshot));

  return out;
}
