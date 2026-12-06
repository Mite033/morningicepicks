"use client";

import { useMemo } from "react";
import type { Game, Leg } from "@/lib/types";
import { fmtTime } from "@/lib/format";
import { useApp } from "@/components/AppProvider";
import { Disclaimer, PushBanner, StatusBanners } from "@/components/Banners";
import { GoalieBadge } from "@/components/Badges";
import { Icon } from "@/components/Icon";
import { LegItem } from "@/components/LegItem";
import { ParlayCard } from "@/components/ParlayCard";
import { SlateHeader } from "@/components/SlateHeader";
import { PANEL_ID, SportTabs, tabId } from "@/components/SportTabs";

function GameRow({ game, fav }: { game: Game; fav: boolean }) {
  return (
    <li className={`flex items-center justify-between gap-3 rounded-xl border-2 p-3 ${fav ? "border-brand" : "border-line"} bg-surface`}>
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-lg font-extrabold">
          {fav && <Icon name="star" filled className="h-5 w-5 shrink-0" />}
          <span>
            {game.away.abbr} @ {game.home.abbr}
          </span>
        </p>
        <p className="text-base text-muted">
          {game.away.name} at {game.home.name}
        </p>
        {fav && <span className="chip chip-brand mt-1">Your team</span>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-lg font-black tabular-nums">{fmtTime(game.startTime)}</span>
        <GoalieBadge game={game} />
      </div>
    </li>
  );
}

export default function HomePage() {
  const { slate, status, error, refresh, sport, prefs } = useApp();

  const view = useMemo(() => {
    if (!slate) return null;
    const isFav = (teams: string[]) => sport === "NHL" && teams.some((t) => prefs.favorites.includes(t));
    const parlays = slate.parlays.filter((p) => p.sport === sport);
    const games = slate.games
      .filter((g) => g.sport === sport)
      .map((g) => ({ g, fav: isFav([g.away.abbr, g.home.abbr]) }))
      .sort((a, b) => Number(b.fav) - Number(a.fav) || a.g.startTime.localeCompare(b.g.startTime));
    const favSingles: Leg[] = slate.singles.filter((l) => l.sport === sport && isFav(l.teams)).slice(0, 5);
    return { parlays, games, favSingles };
  }, [slate, sport, prefs.favorites]);

  return (
    <div className="space-y-4">
      <SlateHeader />
      <StatusBanners />
      <PushBanner />
      <SportTabs />

      <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(sport)} tabIndex={-1} className="space-y-4">
        {status === "loading" && (
          <p role="status" className="card text-lg font-bold">
            Loading today&apos;s picks…
          </p>
        )}

        {status === "error" && (
          <div role="alert" className="card border-bad">
            <p className="flex items-center gap-2 text-lg font-extrabold">
              <Icon name="warning" className="h-6 w-6" />
              Couldn&apos;t load picks
            </p>
            <p className="mt-1 text-base">{error}</p>
            <button type="button" className="btn btn-primary mt-3" onClick={() => void refresh(true)}>
              Try again
            </button>
          </div>
        )}

        {view && view.parlays.length === 0 && (
          <div className="card">
            <h2 className="text-xl font-extrabold">No {sport} parlays right now</h2>
            <p className="mt-1 text-base">
              {sport === "NHL"
                ? "There aren't enough NHL games on today's slate to build parlays."
                : `${sport} picks appear here when games are available. NHL stays our main focus.`}
            </p>
          </div>
        )}

        {view && view.parlays.length > 0 && (
          <>
            <h2 className="h-section !mt-2">Today&apos;s parlays</h2>
            {view.parlays.map((p) => (
              <ParlayCard key={p.id} parlay={p} date={slate!.date} />
            ))}
          </>
        )}

        {view && view.favSingles.length > 0 && (
          <section aria-labelledby="fav-picks">
            <h2 id="fav-picks" className="h-section flex items-center gap-2">
              <Icon name="star" filled className="h-6 w-6" />
              Picks for your teams
            </h2>
            <ul className="space-y-3">
              {view.favSingles.map((l) => (
                <LegItem key={l.id} leg={l} />
              ))}
            </ul>
          </section>
        )}

        {view && view.games.length > 0 && (
          <section aria-labelledby="games">
            <h2 id="games" className="h-section">
              Today&apos;s {sport} games
            </h2>
            <ul className="space-y-2">
              {view.games.map(({ g, fav }) => (
                <GameRow key={g.id} game={g} fav={fav} />
              ))}
            </ul>
            {sport === "NHL" && prefs.favorites.length === 0 && (
              <p className="mt-2 text-base text-muted">Star your favorite teams in Settings to see their games first.</p>
            )}
          </section>
        )}
      </div>

      <Disclaimer />
    </div>
  );
}
