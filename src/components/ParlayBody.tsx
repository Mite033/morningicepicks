"use client";

import { useId, useState } from "react";
import type { Leg } from "@/lib/types";
import { combineOdds, formatMoney, formatOdds, payoutFor } from "@/lib/odds";
import { buildSummary, copyText } from "@/lib/format";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { LegItem } from "./LegItem";

export function BetCalculator({ odds }: { odds: number[] }) {
  const { prefs, updatePrefs } = useApp();
  const id = useId();
  const stake = parseFloat(prefs.betAmount);
  const valid = Number.isFinite(stake) && stake > 0;
  const { total, profit } = payoutFor(valid ? stake : 0, odds);

  return (
    <div className="rounded-xl bg-surface2 p-3">
      <label htmlFor={id} className="block text-base font-bold">
        Bet amount (preview only)
      </label>
      <div className="mt-1 flex items-center gap-2">
        <span aria-hidden="true" className="text-2xl font-black">
          $
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={prefs.betAmount}
          onChange={(e) => {
            const v = e.target.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 8);
            updatePrefs({ betAmount: v });
          }}
          className="min-h-tap w-full rounded-xl border-2 border-line bg-surface px-3 text-xl font-bold text-ink"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
        {[5, 10, 25, 50].map((n) => (
          <button key={n} type="button" className="btn" aria-pressed={stake === n} onClick={() => updatePrefs({ betAmount: String(n) })}>
            ${n}
          </button>
        ))}
      </div>
      <p className="mt-3 text-lg" aria-live="polite">
        {valid ? (
          <>
            To win <strong className="font-black">{formatMoney(profit)}</strong> · Total payout{" "}
            <strong className="font-black">{formatMoney(total)}</strong>
          </>
        ) : (
          <span className="text-muted">Enter an amount to preview your payout.</span>
        )}
      </p>
    </div>
  );
}

interface BodyProps {
  id: string;
  title: string;
  sport?: string;
  date: string;
  legs: Leg[];
  emptyText?: string;
}

/** Legs + FanDuel Entry Mode + bet calculator + copy. Shared by the daily cards and the Builder. */
export function ParlayBody({ id, title, sport, date, legs, emptyText }: BodyProps) {
  const { prefs, toggleEntered, resetEntered, announce } = useApp();
  const [entry, setEntry] = useState(false);
  const [copied, setCopied] = useState(false);
  const checked = prefs.entered[id] ?? [];
  const done = legs.filter((l) => checked.includes(l.id)).length;
  const odds = legs.map((l) => l.odds);
  const stake = parseFloat(prefs.betAmount);

  async function onCopy() {
    const ok = await copyText(buildSummary({ title, sport, date, legs, stake: Number.isFinite(stake) ? stake : 0 }));
    setCopied(ok);
    announce(ok ? "Parlay summary copied to the clipboard." : "Could not copy. Select the legs and copy them manually.");
    window.setTimeout(() => setCopied(false), 2500);
  }

  if (legs.length === 0) {
    return <p className="rounded-xl bg-surface2 p-4 text-base">{emptyText ?? "No legs yet."}</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn" aria-pressed={entry} onClick={() => setEntry((e) => !e)}>
          <Icon name="list" className="h-5 w-5" />
          FanDuel Entry Mode
        </button>
        {entry && (
          <>
            <span className="text-base font-bold" aria-live="polite">
              {done} of {legs.length} entered
            </span>
            {done > 0 && (
              <button type="button" className="btn" onClick={() => resetEntered(id)}>
                Reset
              </button>
            )}
          </>
        )}
      </div>

      {entry && done === legs.length && (
        <p role="status" className="chip chip-good !rounded-xl !text-base">
          <Icon name="check" className="h-5 w-5" />
          All {legs.length} legs entered. Double-check the odds in your FanDuel bet slip.
        </p>
      )}

      <ul className="space-y-3" aria-label={`${title} legs`}>
        {legs.map((leg, i) => (
          <LegItem
            key={leg.id}
            leg={leg}
            index={i}
            entryMode={entry}
            checked={checked.includes(leg.id)}
            onToggleChecked={() => toggleEntered(id, leg.id)}
          />
        ))}
      </ul>

      <BetCalculator odds={odds} />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={onCopy}>
          <Icon name={copied ? "check" : "copy"} className="h-5 w-5" />
          {copied ? "Copied!" : "Copy Parlay Summary"}
        </button>
        <span className="text-base text-muted">
          {legs.length} legs · {formatOdds(combineOdds(odds))}
        </span>
      </div>
    </div>
  );
}
