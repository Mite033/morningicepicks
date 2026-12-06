"use client";

import { useMemo } from "react";
import type { Leg } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { Disclaimer, PushBanner, StatusBanners } from "@/components/Banners";
import { GameCard } from "@/components/GameCard";
import { Icon } from "@/components/Icon";
import { InfoTip } from "@/components/InfoTip";
import { LegItem } from "@/components/LegItem";
import { ParlayCard } from "@/components/ParlayCard";
import { RowSkeleton, TicketSkeleton } from "@/components/Skeleton";
import { SlateHeader } from "@/components/SlateHeader";
import { PANEL_ID, SportTabs, tabId } from "@/components/SportTabs";

function SectionHead({ id, title, children, aside }: { id: string; title: string; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 id={id} className="section-title flex items-center gap-1">
          {title}
          {aside}
        </h2>
        {children && <p className="text-sm text-muted">{children}</p>}
      </div>
    </div>
  );
}

export default function HomePage() {
  const { slate, status, error, refresh, sport, setSport, prefs } = useApp();

  const view = useMemo(() => {
    if (!slate) return null;
    const isFav = (teams: string[]) => sport === "NHL" && teams.some((t) => prefs.favorites.includes(t));
    const parlays = slate.parlays.filter((p) => p.sport === sport);
    // Singles arrive already ranked by the model (probability + price edge).
    const singles = slate.singles.filter((l) => l.sport === sport);
    const top = singles.slice(0, 3);
    const byGame = new Map<string, Leg[]>();
    for (const l of singles) byGame.set(l.gameId, [...(byGame.get(l.gameId) ?? []), l]);
    const games = slate.games
      .filter((g) => g.sport === sport)
      .map((g) => ({ g, fav: isFav([g.away.abbr, g.home.abbr]), picks: byGame.get(g.id) ?? [] }))
      .sort((a, b) => Number(b.fav) - Number(a.fav) || a.g.startTime.localeCompare(b.g.startTime));
    return { parlays, top, games };
  }, [slate, sport, prefs.favorites]);

  const loading = status === "loading" && !slate;
  const empty = view && view.parlays.length === 0 && view.games.length === 0;

  return (
    <div>
      <SlateHeader />

      <div className="mt-4 space-y-3">
        <StatusBanners />
        <PushBanner />
      </div>

      <div className="sticky top-0 z-30 -mx-4 mt-4 bg-bg/90 px-4 py-2 backdrop-blur md:top-16 md:-mx-6 md:px-6">
        <SportTabs className="md:max-w-xl" />
      </div>

      <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(sport)} tabIndex={-1} className="mt-4 focus:outline-none">
        {status === "error" && !slate && (
          <div role="alert" className="panel p-6 text-center">
            <Icon name="warning" className="mx-auto h-8 w-8 text-loss" />
            <h2 className="mt-2 font-display text-xl">Picks didn&apos;t load</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{error ?? "Check your connection and try again."}</p>
            <button type="button" className="btn btn-primary mt-4" onClick={() => void refresh(true)}>
              <Icon name="refresh" className="h-5 w-5" />
              Try again
            </button>
          </div>
        )}

        {loading && (
          <div className="grid gap-6 lg:grid-cols-12" role="status" aria-label="Loading today's picks">
            <div className="space-y-4 lg:col-span-7">
              <TicketSkeleton />
              <TicketSkeleton />
            </div>
            <div className="lg:col-span-5">
              <RowSkeleton />
            </div>
          </div>
        )}

        {empty && (
          <div className="panel px-6 py-10 text-center">
            <Icon name="clock" className="mx-auto h-8 w-8 text-muted" />
            <h2 className="mt-3 font-display text-2xl">No {sport} games today</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              {sport === "NHL" ? "The NHL is off tonight. New picks post at 7:30 AM on the next game day." : `${sport} picks appear here on days with games. Hockey is our main beat.`}
            </p>
            {sport !== "NHL" && (
              <button type="button" className="btn mt-4" onClick={() => setSport("NHL")}>
                Show NHL picks
              </button>
            )}
          </div>
        )}

        {view && !empty && (
          <div className="settle grid gap-x-8 gap-y-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:items-start">
            {view.top.length > 0 && (
              <section aria-labelledby="top-picks" className="lg:col-span-5 lg:col-start-8 lg:row-start-1">
                <SectionHead
                  id="top-picks"
                  title="Top picks"
                  aside={
                    <InfoTip label="How picks are ranked">
                      Our model ranks every pick by its estimated win probability and how good the price is. Top-ranked doesn&apos;t mean guaranteed.
                    </InfoTip>
                  }
                >
                  The model&apos;s three strongest singles today
                </SectionHead>
                <ul className="panel divide-y divide-line border-goal/40 px-3 sm:px-4">
                  {view.top.map((l) => (
                    <LegItem key={l.id} leg={l} />
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="parlays" className="lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1">
              <SectionHead id="parlays" title="Today's parlays">
                {view.parlays.length > 0 ? "From safest to boldest. Tap a leg to see why it's here." : undefined}
              </SectionHead>
              {view.parlays.length === 0 ? (
                <p className="panel p-5 text-sm text-muted">Not enough {sport} games today to build parlays. The single picks are still worth a look.</p>
              ) : (
                <div className="space-y-5">
                  {view.parlays.map((p) => (
                    <ParlayCard key={p.id} parlay={p} date={slate!.date} featured={p.tier === "anchor"} />
                  ))}
                </div>
              )}
            </section>

            {view.games.length > 0 && (
              <section aria-labelledby="games" className="lg:col-span-5 lg:col-start-8 lg:row-start-2">
                <SectionHead id="games" title={`${sport} games`}>
                  {sport === "NHL" && prefs.favorites.length > 0 ? "Your teams first, then by start time" : "By start time"}
                </SectionHead>
                <div className="space-y-3">
                  {view.games.map(({ g, fav, picks }) => (
                    <GameCard key={g.id} game={g} fav={fav} picks={picks} />
                  ))}
                </div>
                {sport === "NHL" && prefs.favorites.length === 0 && (
                  <p className="mt-3 text-sm text-muted">Star your teams in Settings to pin their games here.</p>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      <Disclaimer />
    </div>
  );
}
