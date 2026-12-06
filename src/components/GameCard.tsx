"use client";

import { useId, useState } from "react";
import type { Game, Goalie, Leg } from "@/lib/types";
import { fmtTime } from "@/lib/format";
import { useApp } from "./AppProvider";
import { GoalieStatus } from "./Badges";
import { Icon } from "./Icon";
import { LegItem } from "./LegItem";
import { TeamTile } from "./Team";

function TeamRow({ abbr, name, goalie, sport, fav, showGoalie }: { abbr: string; name: string; goalie?: Goalie; sport: Game["sport"]; fav: boolean; showGoalie: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <TeamTile abbr={abbr} sport={sport} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate font-semibold leading-tight text-ink">
          {name}
          {fav && (
            <>
              <Icon name="star" filled className="h-4 w-4 text-ice" />
              <span className="sr-only">(your team)</span>
            </>
          )}
        </p>
        {showGoalie && goalie && (
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span>
              {goalie.name}
              {goalie.isBackup ? " (backup)" : ""}
            </span>
            <GoalieStatus goalie={goalie} />
          </p>
        )}
      </div>
    </div>
  );
}

/** Scoreboard-style matchup with its picks tucked underneath. */
export function GameCard({ game, picks, fav }: { game: Game; picks: Leg[]; fav: boolean }) {
  const { prefs } = useApp();
  const [open, setOpen] = useState(false);
  const id = useId();
  const started = Date.now() >= new Date(game.startTime).getTime();
  const showGoalie = prefs.showGoalies && game.sport === "NHL";
  const favs = (a: string) => game.sport === "NHL" && prefs.favorites.includes(a);

  return (
    <article className={`panel overflow-hidden ${fav ? "border-ice/60" : ""}`} aria-label={`${game.away.name} at ${game.home.name}`}>
      <div className="flex items-stretch">
        <div className="min-w-0 flex-1 space-y-2.5 p-3 sm:p-4">
          <TeamRow abbr={game.away.abbr} name={game.away.name} goalie={game.awayGoalie} sport={game.sport} fav={favs(game.away.abbr)} showGoalie={showGoalie} />
          <TeamRow abbr={game.home.abbr} name={game.home.name} goalie={game.homeGoalie} sport={game.sport} fav={favs(game.home.abbr)} showGoalie={showGoalie} />
        </div>
        <div className="flex w-24 shrink-0 flex-col items-center justify-center border-l border-line bg-raised/50 px-2 text-center">
          {started ? (
            <span className="chip chip-muted">
              <Icon name="clock" className="h-3.5 w-3.5" />
              Started
            </span>
          ) : (
            <>
              <span className="nums font-display text-xl leading-none text-ink">{fmtTime(game.startTime).replace(/\s?(AM|PM)/, "")}</span>
              <span className="text-xs font-semibold text-muted">{/PM/.test(fmtTime(game.startTime)) ? "PM" : "AM"}</span>
            </>
          )}
        </div>
      </div>
      {picks.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((o) => !o)}
            className="flex min-h-tap w-full items-center justify-between gap-2 border-t border-line px-3 text-sm font-semibold text-ink hover:bg-raised/60 sm:px-4"
          >
            <span>
              {picks.length} {picks.length === 1 ? "pick" : "picks"} in this game
            </span>
            <Icon name="chevron" className={`h-5 w-5 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </button>
          <ul id={id} hidden={!open} className="divide-y divide-line border-t border-line px-3 sm:px-4">
            {picks.map((p) => (
              <LegItem key={p.id} leg={p} hideGame />
            ))}
          </ul>
        </>
      )}
    </article>
  );
}
