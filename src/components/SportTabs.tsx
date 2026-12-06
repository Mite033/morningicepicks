"use client";

import { useRef, type KeyboardEvent } from "react";
import { SPORTS, type Sport } from "@/lib/types";
import { useApp } from "./AppProvider";

export const PANEL_ID = "sport-panel";
export const tabId = (s: Sport) => `sport-tab-${s}`;

/** Sport switcher: a segmented control with today's game count under each league. */
export function SportTabs({ className = "" }: { className?: string }) {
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
    <div role="tablist" aria-label="Sport" onKeyDown={onKeyDown} className={`segmented grid-cols-4 ${className}`}>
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
            className="segment flex-col gap-0 py-1.5"
          >
            <span className="font-display text-lg leading-none">{s}</span>
            {games !== undefined && (
              <span className={`nums text-xs font-medium ${games === 0 ? "opacity-70" : ""}`}>
                {games} {games === 1 ? "game" : "games"}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
