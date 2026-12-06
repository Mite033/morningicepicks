"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Game, Leg } from "@/lib/types";
import { combineOdds, formatMoney, formatOdds, payoutFor } from "@/lib/odds";
import { fmtTime } from "@/lib/format";
import { useApp } from "@/components/AppProvider";
import { ConfidenceMeter } from "@/components/Badges";
import { Disclaimer, StatusBanners } from "@/components/Banners";
import { Icon } from "@/components/Icon";
import { ParlayBody } from "@/components/ParlayBody";
import { RowSkeleton } from "@/components/Skeleton";
import { PANEL_ID, SportTabs, tabId } from "@/components/SportTabs";
import { TeamTile } from "@/components/Team";
import { WhyPick } from "@/components/WhyPick";

/* ------------------------------------------------------------------ */
/* Available picks                                                     */
/* ------------------------------------------------------------------ */

function PickOption({ leg, game, selected, replaces, onToggle }: { leg: Leg; game?: Game; selected: boolean; replaces?: Leg; onToggle: () => void }) {
  return (
    <li className="py-0.5">
      <button
        type="button"
        aria-pressed={selected}
        onClick={onToggle}
        aria-label={`${leg.label}, ${formatOdds(leg.odds)}. ${selected ? "In your parlay. Tap to remove." : replaces ? `Tap to swap in for ${replaces.label}.` : "Tap to add."}`}
        className={`group flex min-h-tap w-full items-center gap-3 rounded border px-3 py-2.5 text-left transition-colors ${
          selected ? "border-goal bg-goal/10" : "border-transparent hover:border-line hover:bg-raised/60"
        }`}
      >
        <span
          aria-hidden="true"
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            selected ? "border-goal bg-goal text-goal-ink" : "border-line text-muted group-hover:border-muted"
          }`}
        >
          <Icon name={selected ? "check" : replaces ? "swap" : "plus"} className={`h-4 w-4 ${selected ? "pop" : ""}`} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug text-ink">{leg.label}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <ConfidenceMeter level={leg.confidence} />
            {replaces && !selected && <span className="text-xs text-muted">Swaps out {replaces.label}</span>}
          </span>
        </span>
        <span className="nums shrink-0 font-display text-2xl leading-none text-ink">{formatOdds(leg.odds)}</span>
      </button>
      {selected && (
        <div className="pl-[3.25rem]">
          <WhyPick leg={leg} game={game} />
        </div>
      )}
    </li>
  );
}

function GameGroup({ game, picks }: { game: Game; picks: Leg[] }) {
  const { builderLegs, toggleBuilderLeg, prefs } = useApp();
  const chosen = builderLegs.find((l) => l.gameId === game.id);
  const fav = game.sport === "NHL" && [game.away.abbr, game.home.abbr].some((a) => prefs.favorites.includes(a));
  return (
    <section aria-label={`${game.away.name} at ${game.home.name}`} className={`panel px-2 pb-1 pt-3 sm:px-3 ${fav ? "border-ice/60" : ""}`}>
      <header className="flex items-center justify-between gap-3 px-1 pb-1">
        <div className="flex min-w-0 items-center gap-2">
          <TeamTile abbr={game.away.abbr} sport={game.sport} size="sm" />
          <span className="text-sm font-semibold text-muted">at</span>
          <TeamTile abbr={game.home.abbr} sport={game.sport} size="sm" />
          {fav && <Icon name="star" filled className="h-4 w-4 text-ice" />}
        </div>
        <div className="text-right">
          <p className="nums font-display text-lg leading-none text-ink">{fmtTime(game.startTime)}</p>
          <p className="text-xs text-muted">{chosen ? "1 pick used" : "Pick one"}</p>
        </div>
      </header>
      <ul>
        {picks.map((leg) => (
          <PickOption
            key={leg.id}
            leg={leg}
            game={game}
            selected={chosen?.id === leg.id}
            replaces={chosen && chosen.id !== leg.id ? chosen : undefined}
            onToggle={() => toggleBuilderLeg(leg)}
          />
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The slip                                                            */
/* ------------------------------------------------------------------ */

function Slip({ headingId, onClose }: { headingId: string; onClose?: () => void }) {
  const { builderLegs, toggleBuilderLeg, clearBuilder, slate } = useApp();
  return (
    <div className="ticket overflow-visible">
      <header className="flex items-center justify-between gap-3 px-4 pb-1 pt-4 sm:px-5">
        <div>
          <h2 id={headingId} className="font-display text-xl leading-tight text-ink">
            Your parlay
          </h2>
          <p className="nums text-sm text-muted" aria-live="polite">
            {builderLegs.length === 0 ? "No legs yet" : `${builderLegs.length} ${builderLegs.length === 1 ? "leg" : "legs"}${builderLegs.length === 1 ? ", add one more for a parlay" : ""}`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {builderLegs.length > 0 && (
            <button type="button" className="btn btn-quiet px-3 text-muted" onClick={clearBuilder}>
              Clear
            </button>
          )}
          {onClose && (
            <button type="button" className="btn btn-quiet px-0" onClick={onClose} aria-label="Close your parlay">
              <Icon name="x" className="h-6 w-6" />
            </button>
          )}
        </div>
      </header>
      <ParlayBody
        id="custom"
        title="My Custom Parlay"
        date={slate?.date ?? ""}
        legs={builderLegs}
        variant="slip"
        emptyText={
          <>
            <Icon name="ticket" className="mx-auto mb-2 h-8 w-8" />
            Tap any pick to add it. One pick per game; tapping another pick from the same game swaps it in.
          </>
        }
        legAction={(leg) => (
          <button type="button" className="btn btn-quiet min-w-0 px-2 text-muted" onClick={() => toggleBuilderLeg(leg)} aria-label={`Remove ${leg.label}`}>
            <Icon name="x" className="h-4 w-4" />
            Remove
          </button>
        )}
      />
    </div>
  );
}

/** Mobile: a slim summary bar above the tab bar that opens the full slip as a bottom sheet. */
function MobileSlip() {
  const { builderLegs, prefs } = useApp();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const odds = builderLegs.map((l) => l.odds);
  const stake = parseFloat(prefs.betAmount);
  const { total } = payoutFor(Number.isFinite(stake) && stake > 0 ? stake : 0, odds);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sheet.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      trigger.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (builderLegs.length === 0) setOpen(false);
  }, [builderLegs.length]);

  if (builderLegs.length === 0) return null;

  return (
    <div className="lg:hidden">
      <div aria-hidden="true" className="h-20" />
      <div className="fixed inset-x-0 z-30 px-3" style={{ bottom: "calc(4.25rem + env(safe-area-inset-bottom))" }}>
        <button
          ref={trigger}
          type="button"
          aria-expanded={open}
          aria-controls="slip-sheet"
          onClick={() => setOpen(true)}
          className="mx-auto flex min-h-[3.5rem] w-full max-w-lg items-center gap-3 rounded-lg bg-ink px-4 text-left text-bg shadow-sheet"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-goal font-display text-goal-ink">{builderLegs.length}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold opacity-75">Your parlay</span>
            <span key={combineOdds(odds)} className="pop nums block font-display text-xl leading-none">
              {formatOdds(combineOdds(odds))}
            </span>
          </span>
          {total > 0 && (
            <span className="text-right">
              <span className="nums block text-xs opacity-75">${prefs.betAmount} pays</span>
              <span className="nums block font-semibold">{formatMoney(total)}</span>
            </span>
          )}
          <Icon name="chevron" className="h-5 w-5 rotate-180" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50" id="slip-sheet">
          <button type="button" aria-label="Close your parlay" tabIndex={-1} className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div
            ref={sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby="slip-sheet-title"
            className="sheet-up absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-xl bg-bg px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2"
          >
            <div aria-hidden="true" className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-line" />
            <Slip headingId="slip-sheet-title" onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function BuilderPage() {
  const { slate, sport, prefs, status } = useApp();

  const groups = useMemo(() => {
    if (!slate) return [];
    const fav = (g: Game) => g.sport === "NHL" && [g.away.abbr, g.home.abbr].some((a) => prefs.favorites.includes(a));
    const byGame = new Map<string, Leg[]>();
    for (const l of slate.singles) if (l.sport === sport) byGame.set(l.gameId, [...(byGame.get(l.gameId) ?? []), l]);
    return slate.games
      .filter((g) => g.sport === sport && byGame.has(g.id))
      .sort((a, b) => Number(fav(b)) - Number(fav(a)) || a.startTime.localeCompare(b.startTime))
      .map((g) => ({ game: g, picks: byGame.get(g.id)! }));
  }, [slate, sport, prefs.favorites]);

  return (
    <div>
      <header>
        <h1 className="font-display text-[2.25rem] leading-[0.95] text-ink sm:text-4xl">Build a parlay</h1>
        <p className="mt-1.5 max-w-xl text-sm text-muted">Tap picks to add them. One pick per game keeps the odds honest; tapping another pick from the same game swaps it in.</p>
      </header>

      <div className="mt-4">
        <StatusBanners />
      </div>

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div>
          <div className="sticky top-0 z-20 -mx-4 bg-bg/90 px-4 py-2 backdrop-blur md:top-16 md:-mx-6 md:px-6 lg:mx-0 lg:px-0">
            <SportTabs />
          </div>
          <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(sport)} tabIndex={-1} className="mt-3 space-y-3 focus:outline-none">
            {!slate && status === "loading" && <RowSkeleton rows={4} />}
            {slate && groups.length === 0 && (
              <div className="panel px-6 py-10 text-center">
                <Icon name="clock" className="mx-auto h-8 w-8 text-muted" />
                <h2 className="mt-3 font-display text-2xl">No {sport} picks today</h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Try another sport above. Picks you&apos;ve already added stay in your parlay.</p>
              </div>
            )}
            {groups.map(({ game, picks }) => (
              <GameGroup key={game.id} game={game} picks={picks} />
            ))}
          </div>
        </div>

        <aside aria-label="Your parlay" className="hidden lg:sticky lg:top-24 lg:block">
          <Slip headingId="slip-title" />
        </aside>
      </div>

      <MobileSlip />
      <Disclaimer />
    </div>
  );
}
