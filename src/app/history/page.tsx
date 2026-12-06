"use client";

import { useEffect, useMemo, useState } from "react";
import { SPORTS, TIER_META, type GradedParlay, type HistoryResponse, type LegResult, type Tier } from "@/lib/types";
import { fmtDay } from "@/lib/format";
import { formatOdds } from "@/lib/odds";
import { Disclaimer } from "@/components/Banners";
import { Icon, type IconName } from "@/components/Icon";

const RESULT: Record<LegResult, { text: string; icon: IconName; cls: string }> = {
  won: { text: "Won", icon: "check", cls: "chip-good" },
  lost: { text: "Lost", icon: "x", cls: "chip-bad" },
  push: { text: "Push", icon: "scale", cls: "chip-muted" },
};

function ResultChip({ r }: { r: LegResult }) {
  const c = RESULT[r];
  return (
    <span className={`chip ${c.cls}`}>
      <Icon name={c.icon} className="h-4 w-4" />
      {c.text}
    </span>
  );
}

function summarize(items: GradedParlay[]) {
  const won = items.filter((i) => i.result === "won").length;
  const lost = items.filter((i) => i.result === "lost").length;
  const push = items.filter((i) => i.result === "push").length;
  const units = items.reduce((s, i) => s + i.units, 0);
  const decided = won + lost;
  return { won, lost, push, units, rate: decided ? won / decided : null, total: items.length };
}

const fmtUnits = (u: number) => `${u > 0 ? "+" : ""}${u.toFixed(2)}u`;

function StatRow({ label, items }: { label: string; items: GradedParlay[] }) {
  const s = summarize(items);
  return (
    <tr className="border-t-2 border-line">
      <th scope="row" className="py-3 pr-2 text-left text-base font-extrabold">
        {label}
      </th>
      <td className="py-3 text-right text-base tabular-nums">
        {s.won}-{s.lost}
        {s.push ? `-${s.push}` : ""}
      </td>
      <td className="py-3 text-right text-base tabular-nums">{s.rate === null ? "—" : `${Math.round(s.rate * 100)}%`}</td>
      <td className="py-3 text-right text-base font-black tabular-nums">{fmtUnits(s.units)}</td>
    </tr>
  );
}

function StatsTable({ caption, rows }: { caption: string; rows: { label: string; items: GradedParlay[] }[] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full">
        <caption className="pb-2 text-left text-lg font-extrabold">{caption}</caption>
        <thead>
          <tr className="text-sm text-muted">
            <th scope="col" className="text-left font-bold">
              Group
            </th>
            <th scope="col" className="text-right font-bold">
              W-L
            </th>
            <th scope="col" className="text-right font-bold">
              Win rate
            </th>
            <th scope="col" className="text-right font-bold">
              Profit
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <StatRow key={r.label} {...r} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function HistoryPage() {
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/history", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<HistoryResponse>) : Promise.reject(new Error(`Server responded ${r.status}`))))
      .then((d) => alive && setData(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "Could not load history."));
    return () => {
      alive = false;
    };
  }, []);

  const items = data?.items ?? [];
  const overall = useMemo(() => summarize(items), [items]);
  const byDate = useMemo(() => {
    const m = new Map<string, GradedParlay[]>();
    for (const i of items) m.set(i.date, [...(m.get(i.date) ?? []), i]);
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [items]);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-black">History &amp; Results</h1>
        <p className="mt-1 text-base text-muted">Yesterday&apos;s parlays are graded automatically. Profit assumes a flat 1 unit per parlay.</p>
      </header>

      {!data && !error && (
        <p role="status" className="card text-lg font-bold">
          Loading results…
        </p>
      )}
      {error && (
        <p role="alert" className="card border-bad text-base font-bold">
          {error}
        </p>
      )}

      {data?.sample && (
        <div className="flex items-start gap-3 rounded-xl border-2 border-line bg-surface p-3 text-base">
          <Icon name="info" className="mt-0.5 h-6 w-6" />
          <p>
            <strong>Sample results.</strong> These are simulated until live scores are connected, so they don&apos;t reflect real performance.
          </p>
        </div>
      )}

      {data && items.length === 0 && <p className="card text-base">No graded parlays yet. Check back after tomorrow morning.</p>}

      {items.length > 0 && (
        <>
          <section aria-labelledby="overall" className="card">
            <h2 id="overall" className="text-xl font-extrabold">
              Overall
            </h2>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-center [&>div]:min-w-0">
              <div className="rounded-xl bg-surface2 p-3">
                <dt className="text-sm font-bold text-muted">Record</dt>
                <dd className="text-lg font-black tabular-nums">
                  {overall.won}-{overall.lost}
                  {overall.push ? `-${overall.push}` : ""}
                </dd>
              </div>
              <div className="rounded-xl bg-surface2 p-3">
                <dt className="text-sm font-bold text-muted">Win rate</dt>
                <dd className="text-lg font-black tabular-nums">{overall.rate === null ? "—" : `${Math.round(overall.rate * 100)}%`}</dd>
              </div>
              <div className="rounded-xl bg-surface2 p-3">
                <dt className="text-sm font-bold text-muted">Profit</dt>
                <dd className="text-lg font-black tabular-nums">{fmtUnits(overall.units)}</dd>
              </div>
            </dl>
          </section>

          <StatsTable
            caption="By parlay tier"
            rows={(Object.keys(TIER_META) as Tier[]).map((t) => ({ label: TIER_META[t].title, items: items.filter((i) => i.tier === t) }))}
          />
          <StatsTable
            caption="By sport"
            rows={SPORTS.map((s) => ({ label: s, items: items.filter((i) => i.sport === s) })).filter((r) => r.items.length > 0)}
          />

          <h2 className="h-section">Graded parlays</h2>
          {byDate.map(([date, list]) => (
            <section key={date} aria-labelledby={`d-${date}`} className="space-y-2">
              <h3 id={`d-${date}`} className="text-lg font-extrabold">
                {fmtDay(date)}
              </h3>
              {list.map((p) => (
                <details key={p.id} className="card">
                  <summary className="flex min-h-tap cursor-pointer items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block text-lg font-extrabold leading-snug">{p.title}</span>
                      <span className="block text-base text-muted">
                        {p.sport} · {p.legs.length} legs · {formatOdds(p.combinedOdds)} · {fmtUnits(p.units)}
                      </span>
                    </span>
                    <ResultChip r={p.result} />
                  </summary>
                  <ul className="mt-3 space-y-2">
                    {p.legs.map((l) => (
                      <li key={l.id} className="flex items-start justify-between gap-3 rounded-xl bg-surface2 p-3">
                        <span className="min-w-0">
                          <span className="block text-base font-bold">
                            {l.label} <span className="tabular-nums">({formatOdds(l.odds)})</span>
                          </span>
                          <span className="block text-sm text-muted">{l.gameLabel}</span>
                        </span>
                        <ResultChip r={l.result} />
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </section>
          ))}
        </>
      )}
      <Disclaimer />
    </div>
  );
}
