export type Sport = "NHL" | "NFL" | "NBA" | "MLB";
export const SPORTS: Sport[] = ["NHL", "NFL", "NBA", "MLB"];

export type Confidence = "high" | "medium" | "low";
export type Tier = "anchor" | "balanced" | "longshot";
export type MarketType =
  | "moneyline"
  | "spread"
  | "total"
  | "shots_on_goal"
  | "points"
  | "anytime_goalscorer";
export type GoalieStatus = "confirmed" | "projected";
export type LegResult = "won" | "lost" | "push";

export interface Team {
  abbr: string;
  name: string;
}

export interface Goalie {
  name: string;
  status: GoalieStatus;
  svPct?: number;
  isBackup?: boolean;
  /** True when the confirmed starter differs from who was projected at publish time. */
  changed?: boolean;
}

export interface Game {
  id: string;
  sport: Sport;
  startTime: string; // ISO
  away: Team;
  home: Team;
  awayGoalie?: Goalie;
  homeGoalie?: Goalie;
}

export interface Reasoning {
  injuries: string[];
  trades: string[];
  schedule: string[];
  matchup: string[];
}

export interface Leg {
  id: string;
  sport: Sport;
  gameId: string;
  gameLabel: string; // "EDM @ CGY"
  startTime: string; // ISO
  market: MarketType;
  /** Exact FanDuel-style naming, e.g. "Edmonton Oilers ML". */
  label: string;
  /** American odds, e.g. -135 or +240. */
  odds: number;
  confidence: Confidence;
  /** Our model's win probability (0-1). */
  modelProb: number;
  /** Team abbreviations this leg involves (used for Favorites highlighting). */
  teams: string[];
  /** For totals / spreads, the numeric line (used for push detection). */
  line?: number;
  reasoning: Reasoning;
}

export interface Parlay {
  id: string;
  sport: Sport;
  tier: Tier;
  title: string;
  blurb: string;
  legs: Leg[];
  combinedOdds: number;
  modelProb: number;
  confidence: Confidence;
}

export interface Slate {
  date: string; // YYYY-MM-DD in the app time zone
  status: "draft" | "published";
  source: "mock" | "live";
  timezone: string;
  createdAt: string;
  publishedAt?: string;
  updatedAt: string;
  games: Game[];
  singles: Leg[];
  parlays: Parlay[];
  notes?: string[];
}

export interface GradedLeg {
  id: string;
  label: string;
  odds: number;
  gameLabel: string;
  result: LegResult;
}

export interface GradedParlay {
  id: string;
  date: string;
  sport: Sport;
  tier: Tier;
  title: string;
  legs: GradedLeg[];
  combinedOdds: number;
  result: LegResult;
  /** Profit/loss in units for a flat 1u stake. */
  units: number;
}

export interface SlateResponse {
  slate: Slate;
  /** "Today" in the app time zone. */
  today: string;
  /** Next scheduled publish time (ISO). */
  nextPublishAt: string;
  timezone: string;
  pushConfigured: boolean;
}

export interface HistoryResponse {
  items: GradedParlay[];
  /** True when results come from simulated sample data. */
  sample: boolean;
}

export const TIER_META: Record<Tier, { title: string; blurb: string }> = {
  anchor: { title: "High-Confidence 2-Legger", blurb: "Safer anchor picks" },
  balanced: { title: "Balanced 3-Legger", blurb: "Best value / risk mix" },
  longshot: { title: "High-Payout Longshot", blurb: "Bigger payout, lower hit rate" },
};
