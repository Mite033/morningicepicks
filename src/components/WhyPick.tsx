"use client";

import { useId, useState } from "react";
import type { Game, Leg } from "@/lib/types";
import { impliedProb, pct } from "@/lib/odds";
import { Icon, type IconName } from "./Icon";
import { GoalieLine } from "./Badges";
import { InfoTip } from "./InfoTip";

const SECTIONS: { key: "injuries" | "trades" | "schedule" | "matchup"; title: string; icon: IconName }[] = [
  { key: "injuries", title: "Injuries and lineup", icon: "warning" },
  { key: "trades", title: "Trades and roster moves", icon: "swap" },
  { key: "schedule", title: "Schedule and fatigue", icon: "clock" },
  { key: "matchup", title: "Matchup and form", icon: "trend" },
];

function NumberCell({ label, value, tip }: { label: string; value: string; tip?: { label: string; body: string } }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-xs text-muted">
        {label}
        {tip && <InfoTip label={tip.label}>{tip.body}</InfoTip>}
      </dt>
      <dd className="nums font-display text-xl leading-tight text-ink">{value}</dd>
    </div>
  );
}

/** "Why we picked this": the model's numbers first, then the four reasoning areas. */
export function WhyPick({ leg, game }: { leg: Leg; game?: Game }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const implied = impliedProb(leg.odds);
  const edge = (leg.modelProb - implied) * 100;
  const live =
    game && game.sport === "NHL" && game.awayGoalie && game.homeGoalie
      ? [<GoalieLine key="a" abbr={game.away.abbr} goalie={game.awayGoalie} />, <GoalieLine key="h" abbr={game.home.abbr} goalie={game.homeGoalie} />]
      : [];

  return (
    <div className="min-w-0 flex-1">
      <button
        type="button"
        className="-ml-2 inline-flex min-h-tap items-center gap-1 rounded px-2 text-sm font-semibold text-muted hover:text-ink"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        Why we picked this
        <Icon name="chevron" className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={id} hidden={!open} className="settle mt-1 rounded border border-line bg-raised/60 p-3 sm:p-4">
        <dl className="grid grid-cols-3 gap-3 border-b border-line pb-3">
          <NumberCell
            label="Model"
            value={pct(leg.modelProb)}
            tip={{ label: "Model probability", body: "How often our model expects this leg to win. It is an estimate, not a promise." }}
          />
          <NumberCell
            label="Implied"
            value={pct(implied)}
            tip={{ label: "Implied probability", body: "The win chance baked into the odds. -150 implies 60%; +150 implies 40%." }}
          />
          <NumberCell
            label="Edge"
            value={`${edge >= 0 ? "+" : ""}${edge.toFixed(1)}`}
            tip={{ label: "Edge", body: "Model minus implied, in percentage points. Positive means the price looks better than the model's estimate." }}
          />
        </dl>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {SECTIONS.map((s) => {
            const items = leg.reasoning[s.key];
            const extra = s.key === "injuries" ? live : [];
            if (items.length === 0 && extra.length === 0) return null;
            return (
              <section key={s.key} aria-labelledby={`${id}-${s.key}`}>
                <h4 id={`${id}-${s.key}`} className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Icon name={s.icon} className="h-4 w-4 text-muted" />
                  {s.title}
                </h4>
                <ul className="mt-1.5 space-y-1 text-sm text-ink/90">
                  {extra.map((node, i) => (
                    <li key={`g-${i}`} className="flex gap-2">
                      <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" />
                      <span>{node}</span>
                    </li>
                  ))}
                  {items.map((t, i) => (
                    <li key={i} className="flex gap-2">
                      <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted">Odds move. Confirm the current line on FanDuel before you bet.</p>
      </div>
    </div>
  );
}
