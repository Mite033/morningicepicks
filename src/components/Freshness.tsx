"use client";

import { fmtDay, fmtTime } from "@/lib/format";

import { useApp } from "./AppProvider";
import { Icon } from "./Icon";

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

/** How fresh are the picks on screen? Always text + icon, never a lone colored dot. */
export function useFreshness() {
  const { slate, meta, offline, status } = useApp();
  if (!slate || !meta) return status === "loading" ? { tone: "muted" as const, title: "Loading picks", detail: "" } : null;
  if (offline) return { tone: "caution" as const, title: "Offline", detail: "Showing your saved copy" };
  if (slate.date < meta.today) {
    const title = daysBetween(slate.date, meta.today) === 1 ? "Yesterday's slate" : `Slate from ${fmtDay(slate.date)}`;
    return { tone: "caution" as const, title, detail: `Today's posts at ${fmtTime(meta.nextPublishAt)}` };
  }
  return { tone: "goal" as const, title: "Today's slate", detail: `Updated ${fmtTime(slate.updatedAt)}` };
}

export function Freshness({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const f = useFreshness();
  if (!f) return null;
  const tone = { goal: "text-goal", caution: "text-caution", muted: "text-muted" }[f.tone];
  const icon = f.tone === "goal" ? "check" : f.title === "Offline" ? "offline" : "clock";
  return (
    <p className={`flex items-center gap-x-2 text-sm ${compact ? "whitespace-nowrap" : "flex-wrap"} ${className}`}>
      <span className={`inline-flex items-center gap-1 font-semibold ${tone}`}>
        <Icon name={icon} className="h-4 w-4" />
        {f.title}
      </span>
      {f.detail && <span className={`text-muted ${compact ? "hidden lg:inline" : ""}`}>{f.detail}</span>}
    </p>
  );
}
