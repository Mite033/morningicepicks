import type { Confidence, Game, Goalie, Leg, LegResult, MarketType, Reasoning, Slate, Sport } from "../types";
import type { GoalieUpdate, Provider, RawSlate } from "./types";
import { clamp, pick, round, rngFor, shuffle, type Rng } from "../rng";
import { formatOdds, impliedProb, pct, probToAmerican, roundAmerican } from "../odds";
import { weekdayOf, zonedTimeToUtc } from "../tz";

/* ------------------------------------------------------------------ */
/* Sample teams. All stats, injuries and moves below are FABRICATED   */
/* sample data so the app can be demoed without API keys.             */
/* ------------------------------------------------------------------ */

interface NhlTeam {
  abbr: string;
  name: string;
  star: string;
  goalies: [string, string];
  strength: number;
}

const NHL_TEAMS: NhlTeam[] = [
  { abbr: "EDM", name: "Edmonton Oilers", star: "Connor McDavid", goalies: ["Stuart Skinner", "Calvin Pickard"], strength: 0.68 },
  { abbr: "CGY", name: "Calgary Flames", star: "Nazem Kadri", goalies: ["Dustin Wolf", "Devin Cooley"], strength: 0.44 },
  { abbr: "VAN", name: "Vancouver Canucks", star: "Quinn Hughes", goalies: ["Kevin Lankinen", "Thatcher Demko"], strength: 0.5 },
  { abbr: "TOR", name: "Toronto Maple Leafs", star: "Auston Matthews", goalies: ["Joseph Woll", "Anthony Stolarz"], strength: 0.64 },
  { abbr: "MTL", name: "Montreal Canadiens", star: "Nick Suzuki", goalies: ["Sam Montembeault", "Jakub Dobes"], strength: 0.46 },
  { abbr: "BOS", name: "Boston Bruins", star: "David Pastrnak", goalies: ["Jeremy Swayman", "Joonas Korpisalo"], strength: 0.52 },
  { abbr: "FLA", name: "Florida Panthers", star: "Sam Reinhart", goalies: ["Sergei Bobrovsky", "Daniil Tarasov"], strength: 0.7 },
  { abbr: "TBL", name: "Tampa Bay Lightning", star: "Nikita Kucherov", goalies: ["Andrei Vasilevskiy", "Jonas Johansson"], strength: 0.66 },
  { abbr: "NYR", name: "New York Rangers", star: "Artemi Panarin", goalies: ["Igor Shesterkin", "Jonathan Quick"], strength: 0.56 },
  { abbr: "NJD", name: "New Jersey Devils", star: "Jack Hughes", goalies: ["Jacob Markstrom", "Jake Allen"], strength: 0.58 },
  { abbr: "CAR", name: "Carolina Hurricanes", star: "Sebastian Aho", goalies: ["Frederik Andersen", "Pyotr Kochetkov"], strength: 0.67 },
  { abbr: "WSH", name: "Washington Capitals", star: "Alex Ovechkin", goalies: ["Logan Thompson", "Charlie Lindgren"], strength: 0.62 },
  { abbr: "COL", name: "Colorado Avalanche", star: "Nathan MacKinnon", goalies: ["Scott Wedgewood", "Mackenzie Blackwood"], strength: 0.65 },
  { abbr: "DAL", name: "Dallas Stars", star: "Jason Robertson", goalies: ["Jake Oettinger", "Casey DeSmith"], strength: 0.66 },
  { abbr: "VGK", name: "Vegas Golden Knights", star: "Jack Eichel", goalies: ["Adin Hill", "Carter Hart"], strength: 0.63 },
  { abbr: "LAK", name: "Los Angeles Kings", star: "Adrian Kempe", goalies: ["Darcy Kuemper", "Anton Forsberg"], strength: 0.55 },
  { abbr: "MIN", name: "Minnesota Wild", star: "Kirill Kaprizov", goalies: ["Filip Gustavsson", "Jesper Wallstedt"], strength: 0.6 },
  { abbr: "WPG", name: "Winnipeg Jets", star: "Kyle Connor", goalies: ["Connor Hellebuyck", "Eric Comrie"], strength: 0.69 },
  { abbr: "CHI", name: "Chicago Blackhawks", star: "Connor Bedard", goalies: ["Spencer Knight", "Arvid Soderblom"], strength: 0.36 },
  { abbr: "STL", name: "St. Louis Blues", star: "Robert Thomas", goalies: ["Jordan Binnington", "Joel Hofer"], strength: 0.45 },
];

interface SimpleTeam {
  abbr: string;
  name: string;
  strength: number;
}

const NBA_TEAMS: SimpleTeam[] = [
  { abbr: "BOS", name: "Boston Celtics", strength: 0.68 },
  { abbr: "NYK", name: "New York Knicks", strength: 0.62 },
  { abbr: "MIL", name: "Milwaukee Bucks", strength: 0.55 },
  { abbr: "PHI", name: "Philadelphia 76ers", strength: 0.48 },
  { abbr: "CLE", name: "Cleveland Cavaliers", strength: 0.66 },
  { abbr: "OKC", name: "Oklahoma City Thunder", strength: 0.74 },
  { abbr: "DEN", name: "Denver Nuggets", strength: 0.64 },
  { abbr: "MIN", name: "Minnesota Timberwolves", strength: 0.58 },
  { abbr: "LAL", name: "Los Angeles Lakers", strength: 0.57 },
  { abbr: "GSW", name: "Golden State Warriors", strength: 0.54 },
  { abbr: "PHX", name: "Phoenix Suns", strength: 0.44 },
  { abbr: "DAL", name: "Dallas Mavericks", strength: 0.52 },
  { abbr: "MIA", name: "Miami Heat", strength: 0.5 },
  { abbr: "ORL", name: "Orlando Magic", strength: 0.56 },
  { abbr: "SAS", name: "San Antonio Spurs", strength: 0.53 },
  { abbr: "HOU", name: "Houston Rockets", strength: 0.6 },
];

const NFL_TEAMS: SimpleTeam[] = [
  { abbr: "KC", name: "Kansas City Chiefs", strength: 0.68 },
  { abbr: "BUF", name: "Buffalo Bills", strength: 0.7 },
  { abbr: "PHI", name: "Philadelphia Eagles", strength: 0.66 },
  { abbr: "BAL", name: "Baltimore Ravens", strength: 0.67 },
  { abbr: "DET", name: "Detroit Lions", strength: 0.65 },
  { abbr: "SF", name: "San Francisco 49ers", strength: 0.55 },
  { abbr: "DAL", name: "Dallas Cowboys", strength: 0.45 },
  { abbr: "GB", name: "Green Bay Packers", strength: 0.62 },
  { abbr: "HOU", name: "Houston Texans", strength: 0.57 },
  { abbr: "CIN", name: "Cincinnati Bengals", strength: 0.52 },
  { abbr: "MIN", name: "Minnesota Vikings", strength: 0.6 },
  { abbr: "SEA", name: "Seattle Seahawks", strength: 0.54 },
  { abbr: "LAR", name: "Los Angeles Rams", strength: 0.59 },
  { abbr: "WAS", name: "Washington Commanders", strength: 0.56 },
  { abbr: "CHI", name: "Chicago Bears", strength: 0.46 },
  { abbr: "DEN", name: "Denver Broncos", strength: 0.58 },
];

/* ------------------------------------------------------------------ */
/* Season calendar (simplified)                                       */
/* ------------------------------------------------------------------ */

function inSeason(sport: Sport, date: string): boolean {
  const m = Number(date.slice(5, 7));
  const wd = weekdayOf(date);
  switch (sport) {
    case "NHL":
    case "NBA":
      return m >= 10 || m <= 6;
    case "NFL":
      return (m >= 9 || m === 1 || m === 2) && (wd === 0 || wd === 1 || wd === 4);
    case "MLB":
      return m >= 4 && m <= 9;
  }
}

/* ------------------------------------------------------------------ */
/* Small stat helpers                                                 */
/* ------------------------------------------------------------------ */

const logistic = (x: number) => 1 / (1 + Math.exp(-x));

function poissonAtLeast(lambda: number, t: number): number {
  let sum = 0;
  let term = Math.exp(-lambda);
  for (let k = 0; k < t; k++) {
    sum += term;
    term *= lambda / (k + 1);
  }
  return 1 - sum;
}

function confidenceOf(p: number): Confidence {
  if (p >= 0.62) return "high";
  if (p >= 0.5) return "medium";
  return "low";
}

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Chicago" });

/* ------------------------------------------------------------------ */
/* NHL                                                                */
/* ------------------------------------------------------------------ */

interface TeamFacts {
  team: NhlTeam;
  pp: number;
  pk: number;
  xgf: number;
  l10: string;
  homeRec: string;
  awayRec: string;
  b2b: boolean;
  threeInFour: boolean;
  restDays: number;
  travelMi: number;
  rating: number;
  injuries: string[];
  moves: string[];
  starter: Goalie;
  backup: Goalie;
  sogAgainst: number;
}

const INJURY_POOL = [
  "Top-4 defenseman out (lower-body, IR)",
  "Second-line center day-to-day (upper-body)",
  "Top-six winger returns after missing 6 games",
  "Third-pair defenseman on long-term IR",
  "Depth forward out (illness)",
  "No significant lineup absences reported",
];

const MOVE_POOL = [
  "Recalled a forward from the AHL affiliate; slotted on the fourth line",
  "Line combinations reshuffled after a 2-game skid (top-six wingers swapped)",
  "Added a depth defenseman via trade; expected on the third pair",
  "Power-play units rearranged; second unit has a new defenseman",
  "No recent roster moves; lines unchanged",
];

function nhlFacts(date: string, t: NhlTeam): TeamFacts {
  const r = rngFor(date, "facts", t.abbr);
  const b2b = r() < 0.22;
  const threeInFour = b2b ? r() < 0.5 : r() < 0.1;
  const starterSv = round(0.898 + r() * 0.03, 3);
  const backupSv = round(0.885 + r() * 0.03, 3);
  const backupStarts = b2b ? r() < 0.55 : r() < 0.08;
  const [g1, g2] = t.goalies;
  const starter: Goalie = backupStarts
    ? { name: g2, status: "projected", svPct: backupSv, isBackup: true }
    : { name: g1, status: "projected", svPct: starterSv };
  const backup: Goalie = backupStarts
    ? { name: g1, status: "projected", svPct: starterSv }
    : { name: g2, status: "projected", svPct: backupSv, isBackup: true };
  const w = 5 + Math.floor(r() * 5);
  const l = 10 - w - Math.floor(r() * 2);
  const injuries = [pick(r, INJURY_POOL)];
  if (r() < 0.35) injuries.push(pick(r, INJURY_POOL.slice(0, 5)));
  const injuryPenalty = injuries.some((i) => /out|IR/.test(i)) ? 0.03 : 0;
  const rating = t.strength + (r() - 0.5) * 0.12 + (starter.svPct! - 0.905) * 4 - injuryPenalty;
  return {
    team: t,
    pp: round(16 + r() * 12, 1),
    pk: round(74 + r() * 13, 1),
    xgf: round(46 + r() * 8, 1),
    l10: `${w}-${Math.max(0, l)}-${10 - w - Math.max(0, l)}`,
    homeRec: `${6 + Math.floor(r() * 6)}-${2 + Math.floor(r() * 4)}`,
    awayRec: `${3 + Math.floor(r() * 6)}-${4 + Math.floor(r() * 5)}`,
    b2b,
    threeInFour,
    restDays: b2b ? 0 : 1 + Math.floor(r() * 3),
    travelMi: Math.round((b2b ? 300 + r() * 1500 : r() * 2000) / 50) * 50,
    rating,
    injuries,
    moves: [pick(r, MOVE_POOL)],
    starter,
    backup,
    sogAgainst: round(27 + r() * 6, 1),
  };
}

function nhlBaseReasoning(game: Game, h: TeamFacts, a: TeamFacts): Reasoning {
  const restLine = (f: TeamFacts) =>
    `${f.team.abbr}: ${f.b2b ? "second game of a back-to-back" : `${f.restDays} day${f.restDays === 1 ? "" : "s"} of rest`}${
      f.threeInFour ? "; 3rd game in 4 nights" : ""
    }`;
  const edge =
    a.b2b && !h.b2b
      ? `Rest advantage: ${h.team.abbr} (${a.team.abbr} on the second night of a back-to-back)`
      : h.b2b && !a.b2b
        ? `Rest advantage: ${a.team.abbr} (${h.team.abbr} on the second night of a back-to-back)`
        : "Rest is roughly even for both teams";
  const goalieNote = (f: TeamFacts) =>
    f.starter.isBackup ? `${f.team.abbr}: backup projected to start (sv% ${f.starter.svPct!.toFixed(3)})` : `${f.team.abbr}: starter projected (sv% ${f.starter.svPct!.toFixed(3)})`;
  return {
    injuries: [
      `${a.team.abbr}: ${a.injuries.join("; ")}`,
      `${h.team.abbr}: ${h.injuries.join("; ")}`,
      goalieNote(a),
      goalieNote(h),
    ],
    trades: [`${a.team.abbr}: ${a.moves[0]}`, `${h.team.abbr}: ${h.moves[0]}`],
    schedule: [
      restLine(a),
      restLine(h),
      edge,
      `${a.team.abbr} travelled about ${a.travelMi.toLocaleString("en-US")} mi to get here`,
    ],
    matchup: [
      `Last 10: ${a.team.abbr} ${a.l10} vs ${h.team.abbr} ${h.l10}`,
      `Splits: ${h.team.abbr} ${h.homeRec} at home; ${a.team.abbr} ${a.awayRec} on the road`,
      `Special teams: ${h.team.abbr} PP ${h.pp}% vs ${a.team.abbr} PK ${a.pk}%; ${a.team.abbr} PP ${a.pp}% vs ${h.team.abbr} PK ${h.pk}%`,
      `5v5 xGF%: ${h.team.abbr} ${h.xgf} vs ${a.team.abbr} ${a.xgf}`,
    ],
  };
}

function withLead(base: Reasoning, lead: string, ...extra: string[]): Reasoning {
  return { ...base, matchup: [lead, ...extra, ...base.matchup] };
}

function mkLeg(args: {
  game: Game;
  market: MarketType;
  key: string;
  label: string;
  pModel: number;
  pMarket: number;
  teams: string[];
  reasoning: Reasoning;
  line?: number;
}): Leg {
  const odds = roundAmerican(probToAmerican(clamp(args.pMarket * 1.04, 0.05, 0.95)));
  const p = clamp(args.pModel, 0.03, 0.97);
  const lead = `Model: ${pct(p)} chance vs ${pct(impliedProb(odds))} implied by ${formatOdds(odds)}`;
  return {
    id: `${args.game.id}:${args.market}:${args.key}`,
    sport: args.game.sport,
    gameId: args.game.id,
    gameLabel: `${args.game.away.abbr} @ ${args.game.home.abbr}`,
    startTime: args.game.startTime,
    market: args.market,
    label: args.label,
    odds,
    confidence: confidenceOf(p),
    modelProb: p,
    teams: args.teams,
    line: args.line,
    reasoning: { ...args.reasoning, matchup: [lead, ...args.reasoning.matchup] },
  };
}

const START_SLOTS = ["18:00", "18:30", "19:00", "19:00", "19:30", "20:00", "20:30", "21:00"];

function buildNhl(date: string, tz: string): RawSlate {
  const rng = rngFor(date, "NHL-slate");
  const gameCount = 4 + Math.floor(rng() * 4); // 4-7 games
  const teams = shuffle(rng, NHL_TEAMS).slice(0, gameCount * 2);
  const games: Game[] = [];
  const candidates: Leg[] = [];

  for (let i = 0; i < gameCount; i++) {
    const awayT = teams[i * 2];
    const homeT = teams[i * 2 + 1];
    const slot = pick(rng, START_SLOTS);
    const game: Game = {
      id: `${date}-NHL-${awayT.abbr}-${homeT.abbr}`,
      sport: "NHL",
      startTime: zonedTimeToUtc(date, slot, tz).toISOString(),
      away: { abbr: awayT.abbr, name: awayT.name },
      home: { abbr: homeT.abbr, name: homeT.name },
    };
    const a = nhlFacts(date, awayT);
    const h = nhlFacts(date, homeT);
    game.awayGoalie = a.starter;
    game.homeGoalie = h.starter;
    games.push(game);

    const base = nhlBaseReasoning(game, h, a);
    const gr = rngFor(date, game.id);

    // --- Moneyline / puck line -------------------------------------
    const z = 2.2 * (h.rating - a.rating) + 0.12 - (h.b2b ? 0.12 : 0) + (a.b2b ? 0.12 : 0);
    const pHome = clamp(logistic(z), 0.3, 0.74);
    const favHome = pHome >= 0.5;
    const fav = favHome ? h : a;
    const dog = favHome ? a : h;
    const pFav = favHome ? pHome : 1 - pHome;
    const pDog = 1 - pFav;
    const noise = () => (gr() - 0.5) * 0.07;

    candidates.push(
      mkLeg({
        game,
        market: "moneyline",
        key: fav.team.abbr,
        label: `${fav.team.name} ML`,
        pModel: pFav,
        pMarket: pFav + noise(),
        teams: [fav.team.abbr],
        reasoning: withLead(
          base,
          `${fav.team.abbr} rates better on form, special teams and goaltending${dog.b2b || fav.restDays > dog.restDays ? " and holds the rest edge" : ""}`,
        ),
      }),
      mkLeg({
        game,
        market: "moneyline",
        key: dog.team.abbr,
        label: `${dog.team.name} ML`,
        pModel: pDog,
        pMarket: pDog + noise(),
        teams: [dog.team.abbr],
        reasoning: withLead(base, `${dog.team.abbr} is the underdog; value depends on the goalie and rest situation holding`),
      }),
    );

    const favCover = clamp(pFav * 0.62 + (gr() - 0.5) * 0.05, 0.28, 0.5);
    candidates.push(
      mkLeg({
        game,
        market: "spread",
        key: `${fav.team.abbr}-1.5`,
        label: `${fav.team.name} -1.5`,
        pModel: favCover,
        pMarket: favCover + noise(),
        teams: [fav.team.abbr],
        line: -1.5,
        reasoning: withLead(base, `${fav.team.abbr} needs a 2+ goal win; model likes their 5v5 xGF% edge`),
      }),
      mkLeg({
        game,
        market: "spread",
        key: `${dog.team.abbr}+1.5`,
        label: `${dog.team.name} +1.5`,
        pModel: 1 - favCover,
        pMarket: 1 - favCover + noise(),
        teams: [dog.team.abbr],
        line: 1.5,
        reasoning: withLead(base, `${dog.team.abbr} only needs to lose by one goal or win; ~${pct(1 - favCover)} per model`),
      }),
    );

    // --- Total ------------------------------------------------------
    const mu =
      5.9 +
      ((h.pp - 21) + (a.pp - 21)) * 0.02 -
      ((h.starter.svPct! - 0.905) + (a.starter.svPct! - 0.905)) * 8 +
      (h.starter.isBackup ? 0.2 : 0) +
      (a.starter.isBackup ? 0.2 : 0) +
      (gr() - 0.5) * 0.5;
    const line = mu < 5.75 ? 5.5 : mu > 6.25 ? 6.5 : 6.0;
    const pOver = clamp(0.5 + (mu - line) * 0.2, 0.38, 0.66);
    const over = pOver >= 0.5;
    const pTot = over ? pOver : 1 - pOver;
    candidates.push(
      mkLeg({
        game,
        market: "total",
        key: `${over ? "O" : "U"}${line}`,
        label: `${over ? "Over" : "Under"} ${line.toFixed(1)} Total Goals`,
        pModel: pTot,
        pMarket: 0.5 + (pTot - 0.5) * 0.4 + 0.03,
        teams: [h.team.abbr, a.team.abbr],
        line,
        reasoning: withLead(
          base,
          `Projected total ${mu.toFixed(2)} goals vs a line of ${line.toFixed(1)}`,
          over
            ? `Combined PP% (${round((h.pp + a.pp) / 2, 1)} avg) and shaky goaltending push the pace up`
            : `Strong projected goaltending and a lower-event matchup lean Under`,
        ),
      }),
    );

    // --- Star props (one per team) ---------------------------------
    for (const [f, opp] of [
      [h, a],
      [a, h],
    ] as const) {
      const star = f.team.star;
      const pr = rngFor(date, game.id, star);
      const avgSog = round(2.6 + pr() * 1.8, 1);
      const t = clamp(Math.round(avgSog - 0.6), 2, 4);
      const pSog = poissonAtLeast(avgSog, t);
      candidates.push(
        mkLeg({
          game,
          market: "shots_on_goal",
          key: `${star}-${t}`,
          label: `${star} ${t}+ Shots on Goal`,
          pModel: pSog,
          pMarket: pSog + (pr() - 0.5) * 0.07,
          teams: [f.team.abbr],
          line: t - 0.5,
          reasoning: withLead(
            base,
            `${star} averages ${avgSog} SOG over his last 10; ${opp.team.abbr} allows ${opp.sogAgainst} SOG per game`,
          ),
        }),
      );
      const lamP = 0.85 + pr() * 0.55;
      const pPts = poissonAtLeast(lamP, 1);
      candidates.push(
        mkLeg({
          game,
          market: "points",
          key: `${star}-1`,
          label: `${star} 1+ Points`,
          pModel: pPts,
          pMarket: pPts + (pr() - 0.5) * 0.07,
          teams: [f.team.abbr],
          line: 0.5,
          reasoning: withLead(
            base,
            `${star} has a point in ${Math.round(lamP * 6)} of his last 10 and plays on PP1 (${f.pp}% PP vs ${opp.team.abbr} PK ${opp.pk}%)`,
          ),
        }),
      );
      const lamG = 0.3 + pr() * 0.22;
      const pAtg = poissonAtLeast(lamG, 1);
      candidates.push(
        mkLeg({
          game,
          market: "anytime_goalscorer",
          key: star,
          label: `${star} Anytime Goalscorer`,
          pModel: pAtg,
          pMarket: pAtg + (pr() - 0.5) * 0.05,
          teams: [f.team.abbr],
          reasoning: withLead(
            base,
            `${star} has scored in ${Math.round(lamG * 10)} of his last 10; ${opp.starter.isBackup ? "faces a projected backup goalie" : `faces a ${opp.starter.svPct!.toFixed(3)} sv% goalie`}`,
          ),
        }),
      );
    }
  }

  return { games, candidates, notes: ["Sample data: stats, injuries and odds are simulated."] };
}

/* ------------------------------------------------------------------ */
/* NBA / NFL (game lines only)                                        */
/* ------------------------------------------------------------------ */

function buildSimple(sport: "NBA" | "NFL", date: string, tz: string): RawSlate {
  const pool = sport === "NBA" ? NBA_TEAMS : NFL_TEAMS;
  const rng = rngFor(date, `${sport}-slate`);
  const gameCount = sport === "NBA" ? 3 + Math.floor(rng() * 4) : 3 + Math.floor(rng() * 3);
  const teams = shuffle(rng, pool).slice(0, gameCount * 2);
  const slots = sport === "NBA" ? ["18:00", "19:00", "19:30", "20:00", "21:30"] : ["12:00", "15:25", "19:20"];
  const scale = sport === "NBA" ? 28 : 30;
  const hfa = sport === "NBA" ? 2.5 : 2.0;
  const games: Game[] = [];
  const candidates: Leg[] = [];

  for (let i = 0; i < gameCount; i++) {
    const awayT = teams[i * 2];
    const homeT = teams[i * 2 + 1];
    const gr = rngFor(date, sport, awayT.abbr, homeT.abbr);
    const game: Game = {
      id: `${date}-${sport}-${awayT.abbr}-${homeT.abbr}`,
      sport,
      startTime: zonedTimeToUtc(date, pick(gr, slots), tz).toISOString(),
      away: { abbr: awayT.abbr, name: awayT.name },
      home: { abbr: homeT.abbr, name: homeT.name },
    };
    games.push(game);

    const aForm = round(2 + gr() * 6, 0);
    const hForm = round(2 + gr() * 6, 0);
    const aRest = Math.floor(gr() * 4);
    const hRest = Math.floor(gr() * 4);
    const margin = (homeT.strength - awayT.strength) * scale + hfa + (hRest - aRest) * 0.4;
    const favHome = margin >= 0;
    const fav = favHome ? homeT : awayT;
    const dog = favHome ? awayT : homeT;
    const spreadAbs = Math.max(1, Math.round(Math.abs(margin) * 2) / 2);
    const pFav = clamp(logistic(Math.abs(margin) / (sport === "NBA" ? 6.5 : 6)), 0.52, 0.86);
    const noise = () => (gr() - 0.5) * 0.06;

    const base: Reasoning = {
      injuries: [
        `${awayT.abbr}: ${pick(gr, ["No key absences reported", "Starter questionable (ankle)", "Rotation player out (illness)"])}`,
        `${homeT.abbr}: ${pick(gr, ["No key absences reported", "Starter questionable (hamstring)", "Bench contributor out (knee)"])}`,
      ],
      trades: [
        `${awayT.abbr}: ${pick(gr, ["No recent roster moves", "Signed a depth piece this week"])}`,
        `${homeT.abbr}: ${pick(gr, ["No recent roster moves", "Lineup tweak: new starter in the rotation"])}`,
      ],
      schedule: [
        `${awayT.abbr}: ${aRest} day${aRest === 1 ? "" : "s"} of rest${aRest === 0 ? " (back-to-back)" : ""}`,
        `${homeT.abbr}: ${hRest} day${hRest === 1 ? "" : "s"} of rest${hRest === 0 ? " (back-to-back)" : ""}`,
      ],
      matchup: [
        `Recent form: ${awayT.abbr} ${aForm}-${10 - aForm} vs ${homeT.abbr} ${hForm}-${10 - hForm} in the last 10`,
        `Home field/court: ${homeT.abbr} is ${pct(0.5 + hfa / 25)} at home in our model`,
      ],
    };
    const mk = (market: MarketType, key: string, label: string, pModel: number, pMarket: number, teamsArr: string[], lead: string, line?: number) =>
      candidates.push(
        mkLeg({
          game,
          market,
          key,
          label,
          pModel,
          pMarket,
          teams: teamsArr,
          line,
          reasoning: withLead(base, lead),
        }),
      );

    mk("moneyline", fav.abbr, `${fav.name} ML`, pFav, pFav + noise(), [fav.abbr], `${fav.abbr} projected ${spreadAbs} point favorite`);
    mk("moneyline", dog.abbr, `${dog.name} ML`, 1 - pFav, 1 - pFav + noise(), [dog.abbr], `${dog.abbr} is the underdog; needs rest and health to hold`);
    const pCover = clamp(0.5 + (gr() - 0.45) * 0.1, 0.44, 0.58);
    mk("spread", `${fav.abbr}-${spreadAbs}`, `${fav.name} -${spreadAbs.toFixed(1)}`, pCover, 0.5 + noise(), [fav.abbr], `Model margin ${Math.abs(margin).toFixed(1)} vs line ${spreadAbs.toFixed(1)}`, -spreadAbs);
    mk("spread", `${dog.abbr}+${spreadAbs}`, `${dog.name} +${spreadAbs.toFixed(1)}`, 1 - pCover, 0.5 + noise(), [dog.abbr], `Getting ${spreadAbs.toFixed(1)} points is worth a look`, spreadAbs);
    const totalLine = sport === "NBA" ? 214.5 + Math.floor(gr() * 19) : 38.5 + Math.floor(gr() * 15);
    const pOver = clamp(0.5 + (gr() - 0.5) * 0.14, 0.42, 0.6);
    const over = pOver >= 0.5;
    mk(
      "total",
      `${over ? "O" : "U"}${totalLine}`,
      `${over ? "Over" : "Under"} ${totalLine.toFixed(1)} Total ${sport === "NBA" ? "Points" : "Points"}`,
      over ? pOver : 1 - pOver,
      0.5 + noise(),
      [homeT.abbr, awayT.abbr],
      `Pace and efficiency projections lean ${over ? "Over" : "Under"} ${totalLine.toFixed(1)}`,
      totalLine,
    );
  }
  return { games, candidates, notes: ["Sample data: stats, injuries and odds are simulated."] };
}

/* ------------------------------------------------------------------ */
/* Provider                                                           */
/* ------------------------------------------------------------------ */

export const mockProvider: Provider = {
  name: "mock",

  async getSlate(date, tz) {
    const parts: RawSlate[] = [];
    if (inSeason("NHL", date)) parts.push(buildNhl(date, tz));
    if (inSeason("NBA", date)) parts.push(buildSimple("NBA", date, tz));
    if (inSeason("NFL", date)) parts.push(buildSimple("NFL", date, tz));
    // MLB is intentionally empty when out of season.
    return {
      games: parts.flatMap((p) => p.games),
      candidates: parts.flatMap((p) => p.candidates),
      notes: ["Sample data: stats, injuries and odds are simulated until live API keys are connected."],
    };
  },

  async getGoalies(games, now) {
    const out: Record<string, GoalieUpdate> = {};
    for (const g of games) {
      if (g.sport !== "NHL" || !g.awayGoalie || !g.homeGoalie) continue;
      // Starters are typically confirmed after morning skate (~5 hours before puck drop).
      const confirmAt = new Date(g.startTime).getTime() - 5 * 3600_000;
      if (now.getTime() < confirmAt) continue;
      const r = rngFor(g.id, "goalie-confirm");
      const flip = (gl: Goalie, name: string, other: string): Goalie => {
        if (gl.status === "confirmed") return gl;
        const changes = r() < 0.12;
        return changes
          ? { ...gl, name: gl.name === name ? other : name, status: "confirmed", changed: true, isBackup: !gl.isBackup }
          : { ...gl, status: "confirmed" };
      };
      const aTeam = NHL_TEAMS.find((t) => t.abbr === g.away.abbr);
      const hTeam = NHL_TEAMS.find((t) => t.abbr === g.home.abbr);
      out[g.id] = {
        away: aTeam ? flip(g.awayGoalie, aTeam.goalies[0], aTeam.goalies[1]) : g.awayGoalie,
        home: hTeam ? flip(g.homeGoalie, hTeam.goalies[0], hTeam.goalies[1]) : g.homeGoalie,
      };
    }
    return out;
  },

  async getResults(slate: Slate) {
    const out: Record<string, LegResult> = {};
    for (const leg of slate.singles) out[leg.id] = mockResult(leg);
    for (const parlay of slate.parlays) for (const leg of parlay.legs) out[leg.id] = mockResult(leg);
    return out;
  },
};

function mockResult(leg: Leg): LegResult {
  const r: Rng = rngFor(leg.id, "result");
  const integerTotal = leg.market === "total" && leg.line !== undefined && Number.isInteger(leg.line);
  if (integerTotal && r() < 0.12) return "push";
  return r() < leg.modelProb ? "won" : "lost";
}

export { fmtTime as _fmtTime };
