"use client";

import { useId, useState } from "react";
import type { Game, Leg } from "@/lib/types";
import { Icon, type IconName } from "./Icon";
import { GoalieLine } from "./Badges";

const SECTIONS: { key: "injuries" | "trades" | "schedule" | "matchup"; title: string; icon: IconName }[] = [
  { key: "injuries", title: "Injuries & Lineup Impact", icon: "warning" },
  { key: "trades", title: "Trades & Roster Moves", icon: "swap" },
  { key: "schedule", title: "Schedule & Fatigue", icon: "clock" },
  { key: "matchup", title: "Matchup & Form Stats", icon: "list" },
];

export function WhyPick({ leg, game }: { leg: Leg; game?: Game }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const live =
    game && game.sport === "NHL" && game.awayGoalie && game.homeGoalie
      ? [
          <GoalieLine key="a" abbr={game.away.abbr} goalie={game.awayGoalie} />,
          <GoalieLine key="h" abbr={game.home.abbr} goalie={game.homeGoalie} />,
        ]
      : [];

  return (
    <div className="mt-2">
      <button
        type="button"
        className="btn w-full justify-between"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span>Why we picked this</span>
        <Icon name="chevron" className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={id} className="mt-2 space-y-4 rounded-xl bg-surface2 p-4">
          {SECTIONS.map((s) => {
            const items = leg.reasoning[s.key];
            const extra = s.key === "injuries" ? live : [];
            if (items.length === 0 && extra.length === 0) return null;
            return (
              <section key={s.key} aria-labelledby={`${id}-${s.key}`}>
                <h4 id={`${id}-${s.key}`} className="flex items-center gap-2 text-base font-extrabold">
                  <Icon name={s.icon} className="h-5 w-5" />
                  {s.title}
                </h4>
                <ul className="mt-1 list-disc space-y-1 pl-6 text-base">
                  {extra.map((node, i) => (
                    <li key={`live-${i}`} className="font-semibold">
                      {node}
                    </li>
                  ))}
                  {items.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </section>
            );
          })}
          <p className="text-sm text-muted">Model view only. Stats and odds change; verify the current line on FanDuel.</p>
        </div>
      )}
    </div>
  );
}
