import type { GradedParlay, Leg, LegResult, Slate } from "./types";
import { SPORTS } from "./types";
import type { Provider } from "./providers/types";
import { buildParlays, selectSingles } from "./generator";
import { combinedDecimal } from "./odds";

/** Fetch data, rank legs and build the three daily cards. Produces a *draft* slate. */
export async function prepareSlate(date: string, provider: Provider, tz: string, now = new Date()): Promise<Slate> {
  const raw = await provider.getSlate(date, tz);
  const singles = selectSingles(raw.candidates);
  const parlays = SPORTS.flatMap((sport) => buildParlays(sport, date, singles));
  const iso = now.toISOString();
  return {
    date,
    status: "draft",
    source: provider.name,
    timezone: tz,
    createdAt: iso,
    updatedAt: iso,
    games: raw.games,
    singles,
    parlays,
    notes: raw.notes,
  };
}

export function publishSlate(slate: Slate, now = new Date()): Slate {
  const iso = now.toISOString();
  return { ...slate, status: "published", publishedAt: iso, updatedAt: iso };
}

/** Pull fresh goalie info (confirmed vs projected) into the slate's games. */
export async function refreshGoalies(slate: Slate, provider: Provider, now = new Date()): Promise<{ slate: Slate; changed: boolean }> {
  const updates = await provider.getGoalies(slate.games, now);
  let changed = false;
  const games = slate.games.map((g) => {
    const u = updates[g.id];
    if (!u) return g;
    const next = { ...g, awayGoalie: u.away ?? g.awayGoalie, homeGoalie: u.home ?? g.homeGoalie };
    if (JSON.stringify(next) !== JSON.stringify(g)) changed = true;
    return next;
  });
  if (!changed) return { slate, changed: false };
  return { slate: { ...slate, games, updatedAt: now.toISOString() }, changed: true };
}

/** Grade every parlay whose legs all have results. Pushed legs drop out of the price. */
export function gradeSlate(slate: Slate, results: Record<string, LegResult>): GradedParlay[] {
  const graded: GradedParlay[] = [];
  for (const parlay of slate.parlays) {
    if (parlay.legs.some((l: Leg) => results[l.id] === undefined)) continue;
    const legs = parlay.legs.map((l) => ({
      id: l.id,
      label: l.label,
      odds: l.odds,
      gameLabel: l.gameLabel,
      result: results[l.id],
    }));
    const live = legs.filter((l) => l.result === "won");
    let result: LegResult;
    let units: number;
    if (legs.some((l) => l.result === "lost")) {
      result = "lost";
      units = -1;
    } else if (live.length === 0) {
      result = "push";
      units = 0;
    } else {
      result = "won";
      units = combinedDecimal(live.map((l) => l.odds)) - 1;
    }
    graded.push({
      id: parlay.id,
      date: slate.date,
      sport: parlay.sport,
      tier: parlay.tier,
      title: parlay.title,
      legs,
      combinedOdds: parlay.combinedOdds,
      result,
      units: Math.round(units * 100) / 100,
    });
  }
  return graded;
}
