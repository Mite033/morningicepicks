import type { Game, Leg, LegResult, Slate, Sport } from "../types";
import type { Provider, RawSlate } from "./types";
import { clamp } from "../rng";
import { formatOdds, impliedProb, pct } from "../odds";
import { localDateString } from "../tz";

/**
 * Live provider backed by The Odds API (https://the-odds-api.com).
 *
 * What this implements today:
 *   - Game lines (moneyline, spread/puck line, totals) from FanDuel when available.
 *   - Model probability = de-vigged market probability (no proprietary edge model yet).
 *   - Grading of game lines from the scores endpoint.
 *
 * What still needs a data source (left as clear extension points):
 *   - Player props (SOG / Points / Anytime Goalscorer): per-event odds endpoint, extra API credits.
 *   - Injuries, trades, rest/travel, special teams, xG: plug in an NHL stats/injury feed and fill
 *     `reasoning` in `reasoningFor()` below.
 *   - Goalie confirmations: wire a starting-goalie feed into `getGoalies()`.
 */

const BASE = "https://api.the-odds-api.com/v4";
const KEYS: Record<Sport, string | null> = {
  NHL: "icehockey_nhl",
  NFL: "americanfootball_nfl",
  NBA: "basketball_nba",
  MLB: null, // add "baseball_mlb" in season
};

interface OddsOutcome {
  name: string;
  price: number;
  point?: number;
}
interface OddsMarket {
  key: string;
  outcomes: OddsOutcome[];
}
interface OddsBook {
  key: string;
  markets: OddsMarket[];
}
interface OddsEvent {
  id: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: OddsBook[];
}

const abbr = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();

function reasoningFor(sport: Sport): Leg["reasoning"] {
  const pending = "Live enrichment not connected yet (see src/lib/providers/odds-api.ts).";
  return {
    injuries: [pending],
    trades: [pending],
    schedule: [pending],
    matchup: sport === "NHL" ? ["Probability is the de-vigged FanDuel market price."] : ["Probability is the de-vigged market price."],
  };
}

function deVig(a: number, b: number): [number, number] {
  const pa = impliedProb(a);
  const pb = impliedProb(b);
  const t = pa + pb;
  return [pa / t, pb / t];
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Odds API ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

export const oddsApiProvider: Provider = {
  name: "live",

  async getSlate(date, tz): Promise<RawSlate> {
    const apiKey = process.env.ODDS_API_KEY;
    if (!apiKey) throw new Error("ODDS_API_KEY is not set");
    const games: Game[] = [];
    const candidates: Leg[] = [];

    for (const sport of Object.keys(KEYS) as Sport[]) {
      const key = KEYS[sport];
      if (!key) continue;
      let events: OddsEvent[] = [];
      try {
        events = await fetchJson<OddsEvent[]>(
          `${BASE}/sports/${key}/odds?regions=us&markets=h2h,spreads,totals&bookmakers=fanduel&oddsFormat=american&apiKey=${apiKey}`,
        );
      } catch (err) {
        console.error(`[odds-api] ${sport} failed`, err);
        continue;
      }
      for (const ev of events) {
        if (localDateString(new Date(ev.commence_time), tz) !== date) continue;
        const book = ev.bookmakers.find((b) => b.key === "fanduel") ?? ev.bookmakers[0];
        if (!book) continue;
        const game: Game = {
          id: `${date}-${sport}-${ev.id}`,
          sport,
          startTime: ev.commence_time,
          away: { abbr: abbr(ev.away_team), name: ev.away_team },
          home: { abbr: abbr(ev.home_team), name: ev.home_team },
        };
        games.push(game);
        const gameLabel = `${game.away.abbr} @ ${game.home.abbr}`;
        const abbrOf = (n: string) => (n === ev.home_team ? game.home.abbr : game.away.abbr);

        const push = (
          market: Leg["market"],
          keyPart: string,
          label: string,
          odds: number,
          prob: number,
          teams: string[],
          line?: number,
        ) => {
          const p = clamp(prob, 0.03, 0.97);
          const reasoning = reasoningFor(sport);
          reasoning.matchup = [`De-vigged market probability ${pct(p)} at ${formatOdds(odds)}`, ...reasoning.matchup];
          candidates.push({
            id: `${game.id}:${market}:${keyPart}`,
            sport,
            gameId: game.id,
            gameLabel,
            startTime: game.startTime,
            market,
            label,
            odds,
            confidence: p >= 0.62 ? "high" : p >= 0.5 ? "medium" : "low",
            modelProb: p,
            teams,
            line,
            reasoning,
          });
        };

        for (const m of book.markets) {
          if (m.outcomes.length !== 2) continue;
          const [o1, o2] = m.outcomes;
          const [p1, p2] = deVig(o1.price, o2.price);
          if (m.key === "h2h") {
            push("moneyline", abbrOf(o1.name), `${o1.name} ML`, o1.price, p1, [abbrOf(o1.name)]);
            push("moneyline", abbrOf(o2.name), `${o2.name} ML`, o2.price, p2, [abbrOf(o2.name)]);
          } else if (m.key === "spreads") {
            for (const [o, p] of [
              [o1, p1],
              [o2, p2],
            ] as const) {
              const pt = o.point ?? 0;
              push("spread", `${abbrOf(o.name)}${pt}`, `${o.name} ${pt > 0 ? "+" : ""}${pt.toFixed(1)}`, o.price, p, [abbrOf(o.name)], pt);
            }
          } else if (m.key === "totals") {
            for (const [o, p] of [
              [o1, p1],
              [o2, p2],
            ] as const) {
              const pt = o.point ?? 0;
              push("total", `${o.name[0]}${pt}`, `${o.name} ${pt.toFixed(1)} Total ${sport === "NHL" ? "Goals" : "Points"}`, o.price, p, [game.home.abbr, game.away.abbr], pt);
            }
          }
        }
      }
    }
    return {
      games,
      candidates,
      notes: ["Live game lines from FanDuel via The Odds API. Player props and detailed context are not connected yet."],
    };
  },

  async getGoalies() {
    // Extension point: plug in a starting-goalie feed. Returning {} keeps projected status.
    return {};
  },

  async getResults(slate: Slate): Promise<Record<string, LegResult>> {
    const apiKey = process.env.ODDS_API_KEY;
    const out: Record<string, LegResult> = {};
    if (!apiKey) return out;
    for (const sport of Object.keys(KEYS) as Sport[]) {
      const key = KEYS[sport];
      if (!key) continue;
      type Score = { id: string; completed: boolean; home_team: string; away_team: string; scores: { name: string; score: string }[] | null };
      let scores: Score[] = [];
      try {
        scores = await fetchJson<Score[]>(`${BASE}/sports/${key}/scores?daysFrom=2&apiKey=${apiKey}`);
      } catch {
        continue;
      }
      for (const game of slate.games.filter((g) => g.sport === sport)) {
        const eventId = game.id.split("-").slice(3).join("-");
        const s = scores.find((x) => x.id === eventId);
        if (!s || !s.completed || !s.scores) continue;
        const home = Number(s.scores.find((x) => x.name === s.home_team)?.score);
        const away = Number(s.scores.find((x) => x.name === s.away_team)?.score);
        if (Number.isNaN(home) || Number.isNaN(away)) continue;
        for (const leg of slate.singles.concat(slate.parlays.flatMap((p) => p.legs))) {
          if (leg.gameId !== game.id) continue;
          if (leg.market === "moneyline") {
            const isHome = leg.teams[0] === game.home.abbr;
            const diff = isHome ? home - away : away - home;
            out[leg.id] = diff > 0 ? "won" : "lost";
          } else if (leg.market === "spread" && leg.line !== undefined) {
            const isHome = leg.teams[0] === game.home.abbr;
            const margin = (isHome ? home - away : away - home) + leg.line;
            out[leg.id] = margin > 0 ? "won" : margin < 0 ? "lost" : "push";
          } else if (leg.market === "total" && leg.line !== undefined) {
            const total = home + away;
            const over = leg.label.startsWith("Over");
            if (total === leg.line) out[leg.id] = "push";
            else out[leg.id] = (total > leg.line) === over ? "won" : "lost";
          }
          // Props need box-score data; they stay ungraded until a source is connected.
        }
      }
    }
    return out;
  },
};
