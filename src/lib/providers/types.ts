import type { Game, Goalie, Leg, LegResult, Slate } from "../types";

export interface RawSlate {
  games: Game[];
  /** Every candidate leg (game lines + props) with odds, model probability and reasoning. */
  candidates: Leg[];
  notes?: string[];
}

export interface GoalieUpdate {
  away?: Goalie;
  home?: Goalie;
}

/**
 * A data provider turns the outside world (odds, injuries, schedules, results)
 * into the app's own types. Swap `mock` for `live` by setting ODDS_API_KEY.
 */
export interface Provider {
  name: "mock" | "live";
  /** Games + candidate legs for the given local date. */
  getSlate(date: string, tz: string): Promise<RawSlate>;
  /** Latest goalie info keyed by game id. Return {} when nothing changed. */
  getGoalies(games: Game[], now: Date): Promise<Record<string, GoalieUpdate>>;
  /** Result of every leg we can grade, keyed by leg id. Legs missing here stay ungraded. */
  getResults(slate: Slate): Promise<Record<string, LegResult>>;
}
