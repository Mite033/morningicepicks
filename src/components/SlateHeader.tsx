"use client";

import { Freshness } from "./Freshness";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";

function dateParts(yyyyMmDd: string) {
  const d = new Date(`${yyyyMmDd}T12:00:00`);
  return { weekday: d.toLocaleDateString([], { weekday: "long" }), day: d.toLocaleDateString([], { month: "long", day: "numeric" }) };
}

/** The morning's masthead: what day's slate this is, how fresh it is, and a manual refresh. */
export function SlateHeader() {
  const { slate, meta, refresh, refreshing } = useApp();
  const date = slate?.date ?? meta?.today;
  return (
    <header className="flex items-start justify-between gap-4 md:items-end">
      <div className="min-w-0">
        <h1 className="font-display text-[2.25rem] leading-[0.95] text-ink sm:text-4xl">{date ? (
            <>
              <span className="block sm:inline">
                {dateParts(date).weekday}
                <span className="hidden sm:inline">, </span>
              </span>
              <span className="block text-muted sm:inline sm:text-ink">{dateParts(date).day}</span>
            </>
          ) : (
            "Today's picks"
          )}</h1>
        <Freshness className="mt-1.5 md:hidden" />
        <p className="mt-1.5 hidden text-sm text-muted md:block">The morning slate publishes at 7:30 AM. Goalie status updates when you refresh.</p>
      </div>
      <button
        type="button"
        className="btn shrink-0 px-3"
        onClick={() => void refresh(true)}
        disabled={refreshing}
        aria-label={refreshing ? "Refreshing picks" : "Refresh picks"}
      >
        <Icon name="refresh" className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`} />
        <span className="hidden sm:inline">{refreshing ? "Refreshing" : "Refresh"}</span>
      </button>
    </header>
  );
}
