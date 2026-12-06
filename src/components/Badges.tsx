import type { Confidence, Game, Goalie } from "@/lib/types";
import { Icon } from "./Icon";

/** Confidence is always shown as icon + text, never color alone. */
export function ConfidenceBadge({ level, short = false }: { level: Confidence; short?: boolean }) {
  const cfg = {
    high: { cls: "chip-good", icon: "shield" as const, text: "High Confidence" },
    medium: { cls: "chip-brand", icon: "scale" as const, text: "Medium Confidence" },
    low: { cls: "chip-warn", icon: "warning" as const, text: "Longshot" },
  }[level];
  return (
    <span className={`chip ${cfg.cls}`}>
      <Icon name={cfg.icon} className="h-4 w-4" />
      {short ? cfg.text.replace(" Confidence", "") : cfg.text}
    </span>
  );
}

export function goalieSummary(game?: Game): { label: string; kind: "confirmed" | "projected" | "mixed" | "changed" } | null {
  if (!game || game.sport !== "NHL" || !game.awayGoalie || !game.homeGoalie) return null;
  const gs = [game.awayGoalie, game.homeGoalie];
  if (gs.some((g) => g.changed)) return { label: "Goalie Changed", kind: "changed" };
  const confirmed = gs.filter((g) => g.status === "confirmed").length;
  if (confirmed === 2) return { label: "Goalies Confirmed", kind: "confirmed" };
  if (confirmed === 0) return { label: "Goalies Projected", kind: "projected" };
  return { label: "1 Goalie Confirmed", kind: "mixed" };
}

export function GoalieBadge({ game }: { game?: Game }) {
  const s = goalieSummary(game);
  if (!s) return null;
  const cfg = {
    confirmed: { cls: "chip-good", icon: "check" as const },
    projected: { cls: "chip-warn", icon: "clock" as const },
    mixed: { cls: "chip-warn", icon: "clock" as const },
    changed: { cls: "chip-bad", icon: "warning" as const },
  }[s.kind];
  return (
    <span className={`chip ${cfg.cls}`}>
      <Icon name={cfg.icon} className="h-4 w-4" />
      {s.label}
    </span>
  );
}

export function GoalieLine({ abbr, goalie }: { abbr: string; goalie: Goalie }) {
  return (
    <>
      {abbr}: {goalie.name}
      {goalie.isBackup ? " (backup)" : ""} — {goalie.status === "confirmed" ? "Confirmed starter" : "Projected starter"}
      {goalie.changed ? ". Changed from the 7:30 AM projection, so recheck this pick" : ""}
    </>
  );
}

export function FavoriteTag() {
  return (
    <span className="chip chip-brand">
      <Icon name="star" className="h-4 w-4" filled />
      Your team
    </span>
  );
}
