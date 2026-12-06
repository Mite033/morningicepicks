"use client";

import type { Parlay, Tier } from "@/lib/types";
import { formatOdds, pct } from "@/lib/odds";
import { ConfidenceBadge } from "./Badges";
import { Icon, type IconName } from "./Icon";
import { ParlayBody } from "./ParlayBody";

const TIER_ICON: Record<Tier, IconName> = { anchor: "shield", balanced: "scale", longshot: "target" };

export function ParlayCard({ parlay, date }: { parlay: Parlay; date: string }) {
  const headingId = `h-${parlay.id}`;
  return (
    <section aria-labelledby={headingId} className="card">
      <header className="mb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id={headingId} className="flex items-center gap-2 text-xl font-extrabold leading-tight">
              <Icon name={TIER_ICON[parlay.tier]} className="h-6 w-6" />
              {parlay.title}
            </h3>
            <p className="mt-0.5 text-base text-muted">
              {parlay.blurb} · {parlay.legs.length} legs
            </p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-black tabular-nums leading-none">{formatOdds(parlay.combinedOdds)}</p>
            <p className="mt-1 text-sm text-muted">combined odds</p>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ConfidenceBadge level={parlay.confidence} />
          <span className="chip chip-muted">Model hit chance {pct(parlay.modelProb)}</span>
        </div>
      </header>
      <ParlayBody id={parlay.id} title={parlay.title} sport={parlay.sport} date={date} legs={parlay.legs} />
    </section>
  );
}
