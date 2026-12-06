"use client";

import { useMemo } from "react";
import { combineOdds, formatOdds, pct } from "@/lib/odds";
import { useApp } from "@/components/AppProvider";
import { Disclaimer, StatusBanners } from "@/components/Banners";
import { Icon } from "@/components/Icon";
import { LegItem } from "@/components/LegItem";
import { ParlayBody } from "@/components/ParlayBody";
import { PANEL_ID, SportTabs, tabId } from "@/components/SportTabs";

export default function BuilderPage() {
  const { slate, sport, prefs, builderLegs, toggleBuilderLeg, clearBuilder } = useApp();

  const singles = useMemo(() => {
    const list = (slate?.singles ?? []).filter((l) => l.sport === sport);
    const fav = (t: string[]) => sport === "NHL" && t.some((x) => prefs.favorites.includes(x));
    return [...list].sort((a, b) => Number(fav(b.teams)) - Number(fav(a.teams)) || b.modelProb - a.modelProb);
  }, [slate, sport, prefs.favorites]);

  const odds = builderLegs.map((l) => l.odds);
  const prob = builderLegs.reduce((acc, l) => acc * l.modelProb, 1);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-black">Custom Builder</h1>
        <p className="mt-1 text-base text-muted">Tap picks to add or swap legs. Your odds update live. One pick per game.</p>
      </header>
      <StatusBanners />

      <section aria-labelledby="slip" className="card border-brand">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="slip" className="text-xl font-extrabold">
              My parlay
            </h2>
            <p className="text-base text-muted" aria-live="polite">
              {builderLegs.length} {builderLegs.length === 1 ? "leg" : "legs"}
              {builderLegs.length > 1 && ` · Model hit chance ${pct(prob)}`}
            </p>
          </div>
          <div className="text-right" aria-live="polite">
            <p className="text-3xl font-black tabular-nums leading-none">{builderLegs.length ? formatOdds(combineOdds(odds)) : "—"}</p>
            <p className="mt-1 text-sm text-muted">combined odds</p>
          </div>
        </div>
        {builderLegs.length === 1 && <p className="mt-2 text-base text-muted">That&apos;s a single bet. Add another leg to make a parlay.</p>}
        <div className="mt-3">
          <ParlayBody
            id="custom"
            title="My Custom Parlay"
            date={slate?.date ?? ""}
            legs={builderLegs}
            emptyText="Your parlay is empty. Add picks from the list below."
          />
        </div>
        {builderLegs.length > 0 && (
          <button type="button" className="btn mt-3" onClick={clearBuilder}>
            <Icon name="x" className="h-5 w-5" />
            Clear parlay
          </button>
        )}
      </section>

      <h2 className="h-section !mt-6">Top single picks</h2>
      <SportTabs />
      <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(sport)} tabIndex={-1}>
        {singles.length === 0 ? (
          <p className="card text-base">{slate ? `No ${sport} picks available right now.` : "Loading picks…"}</p>
        ) : (
          <ul className="space-y-3">
            {singles.map((leg) => {
              const inSlip = builderLegs.some((l) => l.id === leg.id);
              return (
                <LegItem
                  key={leg.id}
                  leg={leg}
                  action={
                    <button
                      type="button"
                      className="btn w-full"
                      aria-pressed={inSlip}
                      aria-label={`${inSlip ? "Remove" : "Add"} ${leg.label} ${inSlip ? "from" : "to"} my parlay`}
                      onClick={() => toggleBuilderLeg(leg)}
                    >
                      <Icon name={inSlip ? "check" : "plus"} className="h-5 w-5" />
                      {inSlip ? "In my parlay (tap to remove)" : "Add to my parlay"}
                    </button>
                  }
                />
              );
            })}
          </ul>
        )}
      </div>
      <Disclaimer />
    </div>
  );
}
