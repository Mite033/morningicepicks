import type { Leg } from "./types";
import { combineOdds, formatMoney, formatOdds, payoutFor } from "./odds";

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export const fmtDay = (yyyyMmDd: string) =>
  new Date(`${yyyyMmDd}T12:00:00`).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

export function buildSummary(args: { title: string; sport?: string; date: string; legs: Leg[]; stake: number }): string {
  const odds = args.legs.map((l) => l.odds);
  const combined = combineOdds(odds);
  const lines = args.legs.map((l, i) => `${i + 1}. ${l.label} (${formatOdds(l.odds)}) - ${l.gameLabel}`);
  const out = [
    `Morning Ice Picks - ${args.title}${args.sport ? ` (${args.sport})` : ""} - ${fmtDay(args.date)}`,
    ...lines,
    `Combined odds: ${formatOdds(combined)}`,
  ];
  if (args.stake > 0) {
    const p = payoutFor(args.stake, odds);
    out.push(`${formatMoney(args.stake)} to win ${formatMoney(p.profit)} (total payout ${formatMoney(p.total)})`);
  }
  out.push("Informational only. Odds change - confirm every leg on FanDuel before betting.");
  return out.join("\n");
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
