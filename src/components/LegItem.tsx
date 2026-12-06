"use client";

import type { ReactNode } from "react";
import type { Leg } from "@/lib/types";
import { formatOdds } from "@/lib/odds";
import { fmtTime } from "@/lib/format";
import { useApp } from "./AppProvider";
import { ConfidenceMeter, FavoriteTag, GoalieBadge, goalieSummary } from "./Badges";
import { Icon } from "./Icon";
import { TeamTile } from "./Team";
import { WhyPick } from "./WhyPick";

interface Props {
  leg: Leg;
  index?: number;
  entryMode?: boolean;
  checked?: boolean;
  onToggleChecked?: () => void;
  /** Rendered on the right, under the odds (e.g. remove button). */
  action?: ReactNode;
  hideWhy?: boolean;
  /** Hide the matchup line when the surrounding card already shows the game. */
  hideGame?: boolean;
  /** Render as a plain block instead of an <li>. */
  as?: "li" | "div";
}

/** The pick row: who, what, when, how confident, at what price. One scan, left to right. */
export function LegItem({ leg, index, entryMode = false, checked = false, onToggleChecked, action, hideWhy = false, hideGame = false, as = "li" }: Props) {
  const { gameById, prefs } = useApp();
  const game = gameById(leg.gameId);
  const isFav = leg.sport === "NHL" && leg.teams.some((t) => prefs.favorites.includes(t));
  const single = leg.teams.length === 1;
  // Goalie news only: "projected" is the morning default and lives on the scoreboard + Why panel.
  const goalie = prefs.showGoalies && leg.sport === "NHL" ? goalieSummary(game) : null;
  const goalieNews = goalie && (goalie.kind === "confirmed" || goalie.kind === "changed");

  const lead = entryMode ? (
    <span
      aria-hidden="true"
      className={`flex h-10 w-12 shrink-0 items-center justify-center rounded-sm border-2 transition-colors ${
        checked ? "border-goal bg-goal text-goal-ink" : "border-line bg-surface text-transparent"
      }`}
    >
      {checked && <Icon name="check" className="pop h-6 w-6" />}
    </span>
  ) : single ? (
    <TeamTile abbr={leg.teams[0]} sport={leg.sport} />
  ) : (
    <span aria-hidden="true" className="inline-flex h-10 w-12 shrink-0 items-center justify-center rounded-sm border border-line bg-raised font-display text-sm text-muted">
      {leg.market === "total" ? "O/U" : "GM"}
    </span>
  );

  const body = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className={`block text-base font-semibold leading-snug ${checked ? "text-muted line-through decoration-2" : "text-ink"}`}>
          {index !== undefined && <span className="sr-only">Leg {index + 1}: </span>}
          {leg.label}
        </span>
        {!hideGame && (
          <span className="mt-0.5 flex flex-wrap gap-x-2 text-sm text-muted">
            <span>{leg.gameLabel}</span>
            <span aria-hidden="true">/</span>
            <span className="nums">{fmtTime(leg.startTime)}</span>
          </span>
        )}
        {(isFav || goalieNews || checked) && (
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            {checked && (
              <span className="chip chip-goal">
                <Icon name="check" className="h-3.5 w-3.5" />
                Entered
              </span>
            )}
            {goalieNews && <GoalieBadge game={game} />}
            {isFav && <FavoriteTag />}
          </span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1 pl-1 text-right">
        <span className="nums font-display text-2xl leading-none text-ink">{formatOdds(leg.odds)}</span>
        <ConfidenceMeter level={leg.confidence} />
      </span>
    </>
  );

  const Tag = as;
  return (
    <Tag className="py-3">
      {entryMode ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={checked}
          onClick={onToggleChecked}
          aria-label={`${leg.label}, ${formatOdds(leg.odds)}. ${checked ? "Entered in FanDuel" : "Not entered yet"}.`}
          className="-mx-2 flex min-h-tap w-[calc(100%+1rem)] items-start gap-3 rounded px-2 py-1 text-left hover:bg-raised"
        >
          {body}
        </button>
      ) : (
        <div className="flex items-start gap-3">{body}</div>
      )}
      {(action || !hideWhy) && (
        <div className="mt-1 flex items-start gap-2 pl-[3.75rem]">
          {!hideWhy && <WhyPick leg={leg} game={game} />}
          {action && <div className="ml-auto shrink-0">{action}</div>}
        </div>
      )}
    </Tag>
  );
}
