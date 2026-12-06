"use client";

import type { Parlay, Tier } from "@/lib/types";
import { ConfidenceMeter } from "./Badges";
import { Icon, type IconName } from "./Icon";
import { ParlayBody } from "./ParlayBody";

const TIER_ICON: Record<Tier, IconName> = { anchor: "shield", balanced: "scale", longshot: "target" };

/** A daily parlay, presented as a bet ticket. */
export function ParlayCard({ parlay, date, featured = false }: { parlay: Parlay; date: string; featured?: boolean }) {
  const headingId = `h-${parlay.id}`;
  return (
    <article aria-labelledby={headingId} className={`ticket ${featured ? "border-goal/50" : ""}`}>
      <header className="flex items-start justify-between gap-3 px-4 pb-1 pt-4 sm:px-5 sm:pt-5">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${featured ? "bg-goal text-goal-ink" : "bg-raised text-ink"}`}
          >
            <Icon name={TIER_ICON[parlay.tier]} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h3 id={headingId} className="font-display text-xl leading-tight text-ink">
              {parlay.title}
            </h3>
            <p className="text-sm text-muted">{parlay.blurb}</p>
          </div>
        </div>
        <ConfidenceMeter level={parlay.confidence} />
      </header>
      <ParlayBody id={parlay.id} title={parlay.title} sport={parlay.sport} date={date} legs={parlay.legs} />
    </article>
  );
}
