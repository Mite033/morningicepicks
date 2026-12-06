import type { Confidence, Game, Goalie, LegResult } from "@/lib/types";
import { Icon, type IconName } from "./Icon";

/**
 * Confidence is a 3-step meter plus a word, never color alone.
 */
const CONF: Record<Confidence, { bars: number; text: string; cls: string }> = {
  high: { bars: 3, text: "High", cls: "text-goal" },
  medium: { bars: 2, text: "Medium", cls: "text-ink" },
  low: { bars: 1, text: "Longshot", cls: "text-caution" },
};

export function ConfidenceMeter({ level, showWord = true }: { level: Confidence; showWord?: boolean }) {
  const c = CONF[level];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${c.cls}`} aria-label={`${c.text} confidence`} role="img">
      <span aria-hidden="true" className="flex items-end gap-[2px]">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-[4px] rounded-[1px] ${i <= c.bars ? "bg-current" : "bg-line"}`}
            style={{ height: `${4 + i * 3}px` }}
          />
        ))}
      </span>
      {showWord && <span aria-hidden="true">{c.text}</span>}
    </span>
  );
}

export function goalieSummary(game?: Game): { label: string; kind: "confirmed" | "projected" | "mixed" | "changed" } | null {
  if (!game || game.sport !== "NHL" || !game.awayGoalie || !game.homeGoalie) return null;
  const gs = [game.awayGoalie, game.homeGoalie];
  if (gs.some((g) => g.changed)) return { label: "Goalie changed", kind: "changed" };
  const confirmed = gs.filter((g) => g.status === "confirmed").length;
  if (confirmed === 2) return { label: "Goalies confirmed", kind: "confirmed" };
  if (confirmed === 0) return { label: "Goalies projected", kind: "projected" };
  return { label: "1 goalie confirmed", kind: "mixed" };
}

export function GoalieBadge({ game }: { game?: Game }) {
  const s = goalieSummary(game);
  if (!s) return null;
  const cfg: Record<typeof s.kind, { cls: string; icon: IconName }> = {
    confirmed: { cls: "chip-goal", icon: "check" },
    projected: { cls: "chip-caution", icon: "clock" },
    mixed: { cls: "chip-caution", icon: "clock" },
    changed: { cls: "chip-loss", icon: "warning" },
  };
  return (
    <span className={`chip ${cfg[s.kind].cls}`}>
      <Icon name={cfg[s.kind].icon} className="h-3.5 w-3.5" />
      {s.label}
    </span>
  );
}

/** Per-goalie status, for scoreboards and the "Why" panel. */
export function GoalieStatus({ goalie }: { goalie: Goalie }) {
  const confirmed = goalie.status === "confirmed";
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${goalie.changed ? "text-loss" : confirmed ? "text-goal" : "text-caution"}`}>
      <Icon name={goalie.changed ? "warning" : confirmed ? "check" : "clock"} className="h-3.5 w-3.5" />
      {goalie.changed ? "Changed" : confirmed ? "Confirmed" : "Projected"}
    </span>
  );
}

export function GoalieLine({ abbr, goalie }: { abbr: string; goalie: Goalie }) {
  return (
    <>
      <span className="font-semibold">{abbr}</span> {goalie.name}
      {goalie.isBackup ? " (backup)" : ""}: {goalie.status === "confirmed" ? "confirmed starter" : "projected starter"}
      {goalie.changed ? ". Changed since 7:30 AM, so recheck this pick." : ""}
    </>
  );
}

export function FavoriteTag() {
  return (
    <span className="chip chip-ice">
      <Icon name="star" className="h-3.5 w-3.5" filled />
      Your team
    </span>
  );
}

const RESULT: Record<LegResult | "pending", { text: string; icon: IconName; cls: string }> = {
  won: { text: "Won", icon: "check", cls: "chip-goal" },
  lost: { text: "Lost", icon: "x", cls: "chip-loss" },
  push: { text: "Push", icon: "minus", cls: "chip-muted" },
  pending: { text: "Pending", icon: "clock", cls: "chip-caution" },
};

export function ResultBadge({ result }: { result: LegResult | "pending" }) {
  const r = RESULT[result];
  return (
    <span className={`chip ${r.cls}`}>
      <Icon name={r.icon} className="h-3.5 w-3.5" />
      {r.text}
    </span>
  );
}
