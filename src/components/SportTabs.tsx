"use client";

import { useRef, type KeyboardEvent } from "react";
import { SPORTS, type Sport } from "@/lib/types";
import { useApp } from "./AppProvider";

export const PANEL_ID = "sport-panel";
export const tabId = (s: Sport) => `sport-tab-${s}`;

export function SportTabs() {
  const { sport, setSport, slate } = useApp();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = SPORTS.indexOf(sport);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % SPORTS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + SPORTS.length) % SPORTS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = SPORTS.length - 1;
    else return;
    e.preventDefault();
    setSport(SPORTS[next]);
    refs.current[SPORTS[next]]?.focus();
  }

  return (
    <div role="tablist" aria-label="Sport" onKeyDown={onKeyDown} className="grid grid-cols-4 gap-2">
      {SPORTS.map((s) => {
        const selected = s === sport;
        const games = slate?.games.filter((g) => g.sport === s).length;
        return (
          <button
            key={s}
            ref={(el) => {
              refs.current[s] = el;
            }}
            id={tabId(s)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={PANEL_ID}
            tabIndex={selected ? 0 : -1}
            aria-label={games === undefined ? s : `${s}, ${games} ${games === 1 ? "game" : "games"}`}
            onClick={() => setSport(s)}
            className={`flex min-h-tap flex-col items-center justify-center rounded-xl border-2 px-1 py-1.5 text-lg font-black leading-tight ${
              selected ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface text-ink"
            }`}
          >
            <span>{s}</span>
            {games !== undefined && <span className="text-xs font-bold opacity-90">{games} {games === 1 ? "game" : "games"}</span>}
          </button>
        );
      })}
    </div>
  );
}
