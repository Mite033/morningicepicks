"use client";

import type { ReactNode } from "react";
import type { Leg } from "@/lib/types";
import { formatOdds } from "@/lib/odds";
import { fmtTime } from "@/lib/format";
import { useApp } from "./AppProvider";
import { ConfidenceBadge, FavoriteTag, GoalieBadge } from "./Badges";
import { Icon } from "./Icon";
import { WhyPick } from "./WhyPick";

interface Props {
  leg: Leg;
  index?: number;
  entryMode?: boolean;
  checked?: boolean;
  onToggleChecked?: () => void;
  action?: ReactNode;
  hideWhy?: boolean;
}

export function LegItem({ leg, index, entryMode = false, checked = false, onToggleChecked, action, hideWhy = false }: Props) {
  const { gameById, prefs } = useApp();
  const game = gameById(leg.gameId);
  const isFav = leg.sport === "NHL" && leg.teams.some((t) => prefs.favorites.includes(t));

  const content = (
    <>
      {entryMode && (
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 ${
            checked ? "border-good bg-good text-bg" : "border-line bg-surface"
          }`}
        >
          {checked && <Icon name="check" className="h-6 w-6" />}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={`block text-lg font-extrabold leading-snug ${checked ? "line-through decoration-2" : ""}`}>
          {index !== undefined && <span className="mr-1 text-muted">{index + 1}.</span>}
          {leg.label}
        </span>
        <span className="mt-0.5 block text-base text-muted">
          {leg.gameLabel} · {fmtTime(leg.startTime)}
        </span>
        <span className="mt-2 flex flex-wrap gap-2">
          {checked && (
            <span className="chip chip-good">
              <Icon name="check" className="h-4 w-4" />
              Entered
            </span>
          )}
          <ConfidenceBadge level={leg.confidence} short />
          {prefs.showGoalies && leg.sport === "NHL" && <GoalieBadge game={game} />}
          {isFav && <FavoriteTag />}
        </span>
      </span>
      <span className="shrink-0 pl-2 text-right">
        <span className="block text-2xl font-black tabular-nums">{formatOdds(leg.odds)}</span>
      </span>
    </>
  );

  return (
    <li className="rounded-xl border-2 border-line bg-surface p-3">
      <div className="flex items-start gap-3">
        {entryMode ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            onClick={onToggleChecked}
            aria-label={`${leg.label}, ${formatOdds(leg.odds)}. ${checked ? "Entered" : "Not entered yet"}. Tap to ${checked ? "uncheck" : "check off"}.`}
            className="flex min-h-tap w-full items-start gap-3 text-left"
          >
            {content}
          </button>
        ) : (
          <div className="flex w-full items-start gap-3">{content}</div>
        )}
      </div>
      {action && <div className="mt-2">{action}</div>}
      {!hideWhy && <WhyPick leg={leg} game={game} />}
    </li>
  );
}
