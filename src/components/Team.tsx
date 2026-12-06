import type { Sport } from "@/lib/types";

/**
 * Team identity without trademarked logos: the club abbreviation set in the display face,
 * with a thin stripe of the club's primary color (NHL; other sports use a neutral stripe).
 */
const NHL_COLORS: Record<string, string> = {
  ANA: "#F47A38", BOS: "#FFB81C", BUF: "#2F6BC7", CGY: "#D2001C", CAR: "#CE1126", CHI: "#CF0A2C",
  COL: "#8A2C4E", CBJ: "#2B5BA8", DAL: "#00A35A", DET: "#CE1126", EDM: "#FF4C00", FLA: "#C8102E",
  LAK: "#A2AAAD", MIN: "#2E7D4F", MTL: "#AF1E2D", NSH: "#FFB81C", NJD: "#CE1126", NYI: "#F47D30",
  NYR: "#2F5FD0", OTT: "#DA1A32", PHI: "#F74902", PIT: "#FCB514", SJS: "#00A3B0", SEA: "#99D9D9",
  STL: "#2F5FD0", TBL: "#2F5FD0", TOR: "#3A6FD8", UTA: "#71AFE5", VAN: "#00843D", VGK: "#B4975A",
  WSH: "#C8102E", WPG: "#55A8E5",
};

export function teamColor(sport: Sport, abbr: string): string | undefined {
  return sport === "NHL" ? NHL_COLORS[abbr] : undefined;
}

export function TeamTile({ abbr, sport, size = "md" }: { abbr: string; sport: Sport; size?: "sm" | "md" | "lg" }) {
  const color = teamColor(sport, abbr);
  const dims = { sm: "h-8 w-10 text-sm", md: "h-10 w-12 text-base", lg: "h-12 w-14 text-lg" }[size];
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm border border-line bg-raised font-display text-ink ${dims}`}
    >
      {abbr}
      <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color ?? "rgb(var(--muted) / 0.5)" }} />
    </span>
  );
}
