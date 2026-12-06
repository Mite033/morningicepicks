"use client";

import { useId, useState, type ReactNode } from "react";
import type { Leg } from "@/lib/types";
import { combineOdds, formatMoney, formatOdds, payoutFor, pct } from "@/lib/odds";
import { buildSummary, copyText } from "@/lib/format";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { InfoTip } from "./InfoTip";
import { LegItem } from "./LegItem";

/** Stake field + live payout. Uses the shared stake from preferences. */
export function BetCalculator({ odds, quick = false }: { odds: number[]; quick?: boolean }) {
  const { prefs, updatePrefs } = useApp();
  const id = useId();
  const stake = parseFloat(prefs.betAmount);
  const valid = Number.isFinite(stake) && stake > 0;
  const { total, profit } = payoutFor(valid ? stake : 0, odds);

  return (
    <div>
      <div className="flex items-end gap-3">
        <div className="w-32 shrink-0">
          <label htmlFor={id} className="mb-1 block text-xs font-semibold text-muted">
            Stake (preview)
          </label>
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg font-semibold text-muted">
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
              className="field nums pl-7"
            />
          </div>
        </div>
        <p className="min-w-0 flex-1 pb-1" aria-live="polite">
          {valid && odds.length > 0 ? (
            <>
              <span className="block text-xs font-semibold text-muted">Total payout</span>
              <span className="nums block font-display text-2xl leading-none text-ink">{formatMoney(total)}</span>
              <span className="nums block text-xs text-muted">{formatMoney(profit)} profit</span>
            </>
          ) : (
            <span className="text-sm text-muted">Enter a stake to preview the payout.</span>
          )}
        </p>
      </div>
      {quick && (
        <div className="mt-2 flex gap-2" role="group" aria-label="Quick stakes">
          {[5, 10, 25, 50].map((n) => (
            <button key={n} type="button" className="btn nums flex-1 px-2" aria-pressed={stake === n} onClick={() => updatePrefs({ betAmount: String(n) })}>
              ${n}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CopyButton({ title, sport, date, legs, primary = false }: { title: string; sport?: string; date: string; legs: Leg[]; primary?: boolean }) {
  const { prefs, announce } = useApp();
  const [copied, setCopied] = useState(false);
  const stake = parseFloat(prefs.betAmount);
  async function onCopy() {
    const ok = await copyText(buildSummary({ title, sport, date, legs, stake: Number.isFinite(stake) ? stake : 0 }));
    setCopied(ok);
    announce(ok ? "Picks copied." : "Couldn't copy. Select the picks and copy them manually.");
    window.setTimeout(() => setCopied(false), 2200);
  }
  return (
    <button type="button" className={`btn ${primary ? "btn-primary" : ""}`} onClick={onCopy}>
      <Icon name={copied ? "check" : "copy"} className="h-5 w-5" />
      {copied ? "Copied" : "Copy picks"}
    </button>
  );
}

interface BodyProps {
  id: string;
  title: string;
  sport?: string;
  date: string;
  legs: Leg[];
  emptyText?: ReactNode;
  /** Per-leg trailing control (e.g. remove from slip). */
  legAction?: (leg: Leg) => ReactNode;
  /** Builder slip: quick stake chips, no per-leg reasoning. */
  variant?: "ticket" | "slip";
}

/**
 * Legs + FanDuel entry checklist + tear line + stub (combined odds, model chance, payout, copy).
 * Shared by the daily tickets and the builder slip so both behave identically.
 */
export function ParlayBody({ id, title, sport, date, legs, emptyText, legAction, variant = "ticket" }: BodyProps) {
  const { prefs, toggleEntered, resetEntered } = useApp();
  const [entry, setEntry] = useState(false);
  const checked = prefs.entered[id] ?? [];
  const done = legs.filter((l) => checked.includes(l.id)).length;
  const odds = legs.map((l) => l.odds);
  const prob = legs.reduce((acc, l) => acc * l.modelProb, 1);

  if (legs.length === 0) {
    return <div className="px-5 py-8 text-center text-sm text-muted">{emptyText ?? "No legs yet."}</div>;
  }

  return (
    <>
      <div className="px-4 sm:px-5">
        <div className="flex min-h-tap flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
          <button type="button" className="btn btn-quiet -ml-3 px-3" aria-pressed={entry} onClick={() => setEntry((e) => !e)}>
            <Icon name="list" className="h-5 w-5" />
            FanDuel entry mode
          </button>
          {entry && (
            <span className="flex items-center gap-2">
              <span className="nums text-sm font-semibold text-ink" aria-live="polite">
                {done} of {legs.length} entered
              </span>
              {done > 0 && (
                <button type="button" className="btn btn-quiet min-w-0 px-3 text-muted" onClick={() => resetEntered(id)}>
                  Reset
                </button>
              )}
            </span>
          )}
        </div>
        {entry && (
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-raised" aria-hidden="true">
            <div className="h-full rounded-full bg-goal transition-[width] duration-300" style={{ width: `${(done / legs.length) * 100}%` }} />
          </div>
        )}
        {entry && done === legs.length && (
          <p role="status" className="mt-2 flex items-center gap-2 rounded bg-goal/10 px-3 py-2 text-sm font-semibold text-goal">
            <Icon name="check" className="h-5 w-5" />
            All {legs.length} legs entered. Check the odds in your FanDuel bet slip.
          </p>
        )}
        <ul className="divide-y divide-line" aria-label={`${title} legs`}>
          {legs.map((leg, i) => (
            <LegItem
              key={leg.id}
              leg={leg}
              index={i}
              entryMode={entry}
              checked={checked.includes(leg.id)}
              onToggleChecked={() => toggleEntered(id, leg.id)}
              hideWhy={variant === "slip"}
              action={legAction?.(leg)}
            />
          ))}
        </ul>
      </div>

      <div className="ticket-tear" aria-hidden="true" />

      <div className="px-4 pb-4 sm:px-5 sm:pb-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-muted">Combined odds</p>
            <p className="nums font-display text-4xl leading-none text-ink">{formatOdds(combineOdds(odds))}</p>
          </div>
          {legs.length > 1 && (
            <div className="text-right">
              <p className="flex items-center justify-end gap-1 text-xs font-semibold text-muted">
                Model hit chance
                <InfoTip label="Model hit chance" align="right">
                  Every leg must win. This multiplies each leg&apos;s model probability, so it drops fast as you add legs.
                </InfoTip>
              </p>
              <p className="nums font-display text-2xl leading-none text-ink">{pct(prob)}</p>
            </div>
          )}
        </div>
        <div className="mt-4">
          <BetCalculator odds={odds} quick={variant === "slip"} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <CopyButton title={title} sport={sport} date={date} legs={legs} primary />
        </div>
      </div>
    </>
  );
}
