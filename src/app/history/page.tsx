"use client";

import { useEffect, useMemo, useState } from "react";
import { SPORTS, TIER_META, type GradedParlay, type HistoryResponse, type Sport, type Tier } from "@/lib/types";
import { fmtDay } from "@/lib/format";
import { formatOdds } from "@/lib/odds";
import { useApp } from "@/components/AppProvider";
import { ResultBadge } from "@/components/Badges";
import { Disclaimer } from "@/components/Banners";
import { Icon, type IconName } from "@/components/Icon";
import { InfoTip } from "@/components/InfoTip";
import { ProfitChart, type DayPoint } from "@/components/ProfitChart";
import { RowSkeleton } from "@/components/Skeleton";

const TIER_ICON: Record<Tier, IconName> = { anchor: "shield", balanced: "scale", longshot: "target" };
const fmtU = (u: number) => `${u > 0 ? "+" : u < 0 ? "−" : ""}${Math.abs(u).toFixed(2)}u`;

function summarize(items: GradedParlay[]) {
  const won = items.filter((i) => i.result === "won").length;
  const lost = items.filter((i) => i.result === "lost").length;
  const push = items.filter((i) => i.result === "push").length;
  const units = items.reduce((s, i) => s + i.units, 0);
  const decided = won + lost;
  return { won, lost, push, units, rate: decided ? won / decided : null, total: items.length };
}

const record = (s: ReturnType<typeof summarize>) => `${s.won}-${s.lost}${s.push ? `-${s.push}` : ""}`;

function Kpi({ label, value, detail, tip }: { label: string; value: string; detail?: string; tip?: React.ReactNode }) {
  return (
    <div className="panel p-4">
      <dt className="flex items-center gap-1 text-sm text-muted">
        {label}
        {tip}
      </dt>
      <dd className="nums mt-1 font-display text-3xl leading-none text-ink">{value}</dd>
      {detail && <dd className="mt-1 text-xs text-muted">{detail}</dd>}
    </div>
  );
}

function Breakdown({ title, rows }: { title: string; rows: { label: string; icon?: IconName; items: GradedParlay[] }[] }) {
  return (
    <section aria-label={title} className="panel p-4 sm:p-5">
      <h2 className="section-title">{title}</h2>
      <ul className="mt-1 divide-y divide-line">
        {rows.map((r) => {
          const s = summarize(r.items);
          return (
            <li key={r.label} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                  {r.icon && <Icon name={r.icon} className="h-4 w-4 text-muted" />}
                  {r.label}
                </span>
                <span className="nums shrink-0 font-semibold text-ink">{fmtU(s.units)}</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised" aria-hidden="true">
                  <span className="block h-full rounded-full bg-ice" style={{ width: `${(s.rate ?? 0) * 100}%` }} />
                </span>
                <span className="nums shrink-0 text-sm text-muted">
                  <span className="font-semibold text-ink">{s.rate === null ? "—" : `${Math.round(s.rate * 100)}%`}</span> won ({record(s)})
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ParlayResult({ p }: { p: GradedParlay }) {
  return (
    <details className="group">
      <summary className="flex min-h-tap cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-raised text-ink">
          <Icon name={TIER_ICON[p.tier]} className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-ink">{p.title}</span>
          <span className="flex flex-wrap gap-x-3 text-sm text-muted">
            <span>{p.sport}</span>
            <span>{p.legs.length} legs</span>
            <span className="nums">{formatOdds(p.combinedOdds)}</span>
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <ResultBadge result={p.result} />
          <span className="nums text-sm font-semibold text-ink">{fmtU(p.units)}</span>
        </span>
        <Icon name="chevron" className="h-5 w-5 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <ul className="mb-3 ml-12 space-y-1.5">
        {p.legs.map((l) => (
          <li key={l.id} className="flex items-start justify-between gap-3 rounded bg-raised/60 px-3 py-2">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-ink">
                {l.label} <span className="nums font-normal text-muted">{formatOdds(l.odds)}</span>
              </span>
              <span className="block text-xs text-muted">{l.gameLabel}</span>
            </span>
            <ResultBadge result={l.result} />
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function HistoryPage() {
  const { slate, meta } = useApp();
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Sport | "ALL">("ALL");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(null);
    fetch("/api/history", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<HistoryResponse>) : Promise.reject(new Error(`The server responded with ${r.status}.`))))
      .then((d) => alive && setData(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "History didn't load."));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const all = data?.items ?? [];
  const sportsPresent = SPORTS.filter((s) => all.some((i) => i.sport === s));
  const items = useMemo(() => (filter === "ALL" ? all : all.filter((i) => i.sport === filter)), [all, filter]);
  const overall = useMemo(() => summarize(items), [items]);

  const days: DayPoint[] = useMemo(() => {
    const m = new Map<string, { units: number; count: number }>();
    for (const i of items) {
      const d = m.get(i.date) ?? { units: 0, count: 0 };
      m.set(i.date, { units: d.units + i.units, count: d.count + 1 });
    }
    let run = 0;
    return [...m.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, v]) => {
        run += v.units;
        return { date, units: v.units, cumulative: run, count: v.count };
      });
  }, [items]);

  const byDate = useMemo(() => [...days].reverse().map((d) => ({ ...d, list: items.filter((i) => i.date === d.date) })), [days, items]);

  // Today's published tickets that haven't been graded yet.
  const pending = useMemo(() => {
    if (!slate || !meta || slate.date !== meta.today) return [];
    const graded = new Set(all.map((i) => i.id));
    return slate.parlays.filter((p) => !graded.has(p.id) && (filter === "ALL" || p.sport === filter));
  }, [slate, meta, all, filter]);

  return (
    <div>
      <header>
        <h1 className="font-display text-[2.25rem] leading-[0.95] text-ink sm:text-4xl">History</h1>
        <p className="mt-1.5 max-w-xl text-sm text-muted">Every published parlay, graded the morning after. Profit assumes a flat 1 unit on each parlay.</p>
      </header>

      {data?.sample && (
        <div className="mt-4 flex items-start gap-2.5 rounded border border-line bg-surface px-3 py-2.5 text-sm">
          <Icon name="info" className="mt-0.5 h-[1.1rem] w-[1.1rem] text-muted" />
          <p className="text-ink/90">
            <strong className="font-semibold">Sample results.</strong> These were graded against simulated scores, so they say nothing about real performance.
          </p>
        </div>
      )}

      {!data && !error && (
        <div className="mt-6 space-y-4" role="status" aria-label="Loading history">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="panel space-y-2 p-4">
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-8 w-24" />
              </div>
            ))}
          </div>
          <RowSkeleton rows={4} />
        </div>
      )}

      {error && (
        <div role="alert" className="panel mt-6 p-6 text-center">
          <Icon name="warning" className="mx-auto h-8 w-8 text-loss" />
          <h2 className="mt-2 font-display text-xl">History didn&apos;t load</h2>
          <p className="mt-1 text-sm text-muted">{error}</p>
          <button type="button" className="btn btn-primary mt-4" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      )}

      {data && all.length === 0 && (
        <div className="panel mt-6 px-6 py-10 text-center">
          <Icon name="history" className="mx-auto h-8 w-8 text-muted" />
          <h2 className="mt-3 font-display text-2xl">No graded parlays yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Results appear here the morning after each slate&apos;s games finish.</p>
        </div>
      )}

      {all.length > 0 && (
        <div className="settle mt-5 space-y-6">
          {sportsPresent.length > 1 && (
            <div role="radiogroup" aria-label="Filter by sport" className="segmented max-w-md" style={{ gridTemplateColumns: `repeat(${sportsPresent.length + 1}, minmax(0, 1fr))` }}>
              {(["ALL", ...sportsPresent] as const).map((s) => (
                <button key={s} type="button" role="radio" aria-checked={filter === s} onClick={() => setFilter(s)} className="segment">
                  {s === "ALL" ? "All" : s}
                </button>
              ))}
            </div>
          )}

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Record" value={record(overall)} detail={overall.push ? "Won, lost, push" : "Won, lost"} />
            <Kpi
              label="Win rate"
              value={overall.rate === null ? "—" : `${Math.round(overall.rate * 100)}%`}
              detail="Pushes not counted"
              tip={
                <InfoTip label="Win rate">
                  Parlays won divided by parlays won or lost. Longer parlays win less often but pay more, so read this next to profit.
                </InfoTip>
              }
            />
            <Kpi
              label="Profit"
              value={fmtU(overall.units)}
              detail="1 unit per parlay"
              tip={
                <InfoTip label="Units" align="right">
                  A unit is one flat stake. +3.00u means you&apos;d be up three stakes if you&apos;d bet 1 unit on every parlay shown here.
                </InfoTip>
              }
            />
            <Kpi label="Graded" value={String(overall.total)} detail={days.length ? `${fmtDay(days[0].date)} to ${fmtDay(days[days.length - 1].date)}` : undefined} />
          </dl>

          {days.length > 1 && (
            <section aria-labelledby="trend" className="panel p-4 sm:p-5">
              <h2 id="trend" className="section-title">
                Profit over time
              </h2>
              <p className="mb-3 text-sm text-muted">Running total in units, one point per graded day.</p>
              <ProfitChart data={days} />
            </section>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
            <div className="space-y-6">
              <Breakdown
                title="By parlay type"
                rows={(Object.keys(TIER_META) as Tier[]).map((t) => ({ label: TIER_META[t].title, icon: TIER_ICON[t], items: items.filter((i) => i.tier === t) }))}
              />
              {filter === "ALL" && sportsPresent.length > 1 && (
                <Breakdown title="By sport" rows={sportsPresent.map((s) => ({ label: s, items: items.filter((i) => i.sport === s) }))} />
              )}
            </div>

            <section aria-labelledby="results" className="panel p-4 sm:p-5">
              <h2 id="results" className="section-title">
                Results
              </h2>
              {pending.length > 0 && (
                <div className="mt-3">
                  <h3 className="text-sm font-semibold text-muted">Today, waiting on games</h3>
                  <ul className="divide-y divide-line">
                    {pending.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 py-3">
                        <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-raised">
                          <Icon name={TIER_ICON[p.tier]} className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-ink">{p.title}</span>
                          <span className="flex gap-x-3 text-sm text-muted">
                            <span>{p.sport}</span>
                            <span className="nums">{formatOdds(p.combinedOdds)}</span>
                          </span>
                        </span>
                        <ResultBadge result="pending" />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {byDate.map((d) => (
                <div key={d.date} className="mt-4">
                  <h3 className="flex items-baseline justify-between border-b border-line pb-1.5 text-sm">
                    <span className="font-semibold text-ink">{fmtDay(d.date)}</span>
                    <span className="nums text-muted">{fmtU(d.units)}</span>
                  </h3>
                  <div className="divide-y divide-line">
                    {d.list.map((p) => (
                      <ParlayResult key={p.id} p={p} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>
      )}
      <Disclaimer />
    </div>
  );
}
