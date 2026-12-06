"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fmtDay } from "@/lib/format";

export interface DayPoint {
  date: string;
  units: number; // that day's profit/loss
  cumulative: number;
  count: number;
}

const fmtU = (u: number) => `${u > 0 ? "+" : u < 0 ? "−" : ""}${Math.abs(u).toFixed(2)}u`;

function niceStep(range: number) {
  const raw = range / 3;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

/**
 * Cumulative profit in units, one point per graded day. Single series: the title names it,
 * so there is no legend. Hover, tap or arrow keys move the crosshair; a table view sits below.
 */
export function ProfitChart({ data }: { data: DayPoint[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  const h = 220;
  const pad = { l: 44, r: 12, t: 14, b: 26 };

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    const vals = data.map((d) => d.cumulative);
    let lo = Math.min(0, ...vals);
    let hi = Math.max(0, ...vals);
    if (hi - lo < 1) {
      hi += 0.5;
      lo -= 0.5;
    }
    const step = niceStep(hi - lo);
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    const ticks: number[] = [];
    for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Number(v.toFixed(6)));
    const x = (i: number) => pad.l + (data.length === 1 ? (w - pad.l - pad.r) / 2 : (i / (data.length - 1)) * (w - pad.l - pad.r));
    const y = (v: number) => pad.t + ((hi - v) / (hi - lo)) * (h - pad.t - pad.b);
    const path = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.cumulative).toFixed(1)}`).join("");
    return { ticks, x, y, path };
  }, [data, w, pad.l, pad.r, pad.t, pad.b]);

  function onPointer(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * w;
    let best = 0;
    data.forEach((_, i) => {
      if (Math.abs(geo.x(i) - px) < Math.abs(geo.x(best) - px)) best = i;
    });
    setActive(best);
  }

  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setActive((a) => {
      const cur = a ?? data.length - 1;
      return Math.min(data.length - 1, Math.max(0, cur + (e.key === "ArrowRight" ? 1 : -1)));
    });
  }

  const last = data[data.length - 1];
  const a = active !== null ? data[active] : null;

  return (
    <div>
      <div ref={wrap} className="relative">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          width="100%"
          height={h}
          role="img"
          aria-label={`Cumulative profit by day. ${data.length} days, ending at ${fmtU(last.cumulative)}. Use left and right arrow keys to read each day.`}
          tabIndex={0}
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          className="touch-pan-y select-none overflow-visible rounded focus-visible:outline-offset-4"
        >
          {geo.ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={geo.y(t)} y2={geo.y(t)} className={t === 0 ? "stroke-muted/70" : "stroke-line"} strokeWidth={1} strokeDasharray={t === 0 ? undefined : "2 4"} />
              <text x={pad.l - 8} y={geo.y(t)} dy="0.32em" textAnchor="end" className="nums fill-muted text-[11px]">
                {t > 0 ? "+" : ""}
                {Number.isInteger(t) ? t : t.toFixed(1)}u
              </text>
            </g>
          ))}
          <text x={pad.l} y={h - 6} className="fill-muted text-[11px]">
            {fmtDay(data[0].date)}
          </text>
          <text x={w - pad.r} y={h - 6} textAnchor="end" className="fill-muted text-[11px]">
            {fmtDay(last.date)}
          </text>
          <path d={geo.path} fill="none" className="stroke-ice" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={geo.x(data.length - 1)} cy={geo.y(last.cumulative)} r={4} className="fill-ice stroke-surface" strokeWidth={2} />
          {a && active !== null && (
            <g>
              <line x1={geo.x(active)} x2={geo.x(active)} y1={pad.t} y2={h - pad.b} className="stroke-muted" strokeWidth={1} />
              <circle cx={geo.x(active)} cy={geo.y(a.cumulative)} r={5} className="fill-ice stroke-surface" strokeWidth={2} />
            </g>
          )}
        </svg>
        {a && active !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 w-44 rounded border border-line bg-surface p-2.5 text-sm shadow-lift"
            style={{ left: `clamp(0px, calc(${(geo.x(active) / w) * 100}% - 5.5rem), calc(100% - 11rem))` }}
          >
            <p className="font-semibold text-ink">{fmtDay(a.date)}</p>
            <p className="nums flex justify-between text-muted">
              <span>That day</span>
              <span className="text-ink">{fmtU(a.units)}</span>
            </p>
            <p className="nums flex justify-between text-muted">
              <span>Running total</span>
              <span className="font-semibold text-ink">{fmtU(a.cumulative)}</span>
            </p>
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="inline-flex min-h-tap cursor-pointer items-center font-semibold text-muted hover:text-ink">View as table</summary>
        <div className="max-h-72 overflow-auto rounded border border-line">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-raised text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">Day</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Parlays</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">That day</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Running total</th>
              </tr>
            </thead>
            <tbody className="nums divide-y divide-line">
              {[...data].reverse().map((d) => (
                <tr key={d.date}>
                  <td className="px-3 py-2">{fmtDay(d.date)}</td>
                  <td className="px-3 py-2 text-right">{d.count}</td>
                  <td className="px-3 py-2 text-right">{fmtU(d.units)}</td>
                  <td className="px-3 py-2 text-right font-semibold">{fmtU(d.cumulative)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
