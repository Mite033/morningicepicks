/** Time-zone helpers built on Intl (no dependencies). */

export const DEFAULT_TZ = process.env.APP_TIMEZONE || "America/Chicago";
export const PUBLISH_HOUR = 7;
export const PUBLISH_MINUTE = 30;

const pad = (n: number) => String(n).padStart(2, "0");

export function zonedParts(d: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(d)) p[x.type] = x.value;
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour) % 24,
    minute: Number(p.minute),
    second: Number(p.second),
  };
}

/** YYYY-MM-DD for the instant `d` as seen in `tz`. */
export function localDateString(d: Date, tz: string): string {
  const p = zonedParts(d, tz);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function minutesSinceMidnight(d: Date, tz: string): number {
  const p = zonedParts(d, tz);
  return p.hour * 60 + p.minute;
}

export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday */
export function weekdayOf(dateStr: string): number {
  return new Date(`${dateStr}T12:00:00Z`).getUTCDay();
}

/** Convert a wall-clock time in `tz` to the matching UTC instant. */
export function zonedTimeToUtc(dateStr: string, hhmm: string, tz: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offsetAt = (t: number) => {
    const p = zonedParts(new Date(t), tz);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
  };
  let result = guess - offsetAt(guess);
  const second = offsetAt(result);
  if (guess - second !== result) result = guess - second; // DST edge
  return new Date(result);
}

/** The next 7:30 AM (local to `tz`) strictly after `now`. */
export function nextPublishTime(now: Date, tz: string): Date {
  const today = localDateString(now, tz);
  const hhmm = `${pad(PUBLISH_HOUR)}:${pad(PUBLISH_MINUTE)}`;
  const todays = zonedTimeToUtc(today, hhmm, tz);
  if (todays.getTime() > now.getTime()) return todays;
  return zonedTimeToUtc(addDays(today, 1), hhmm, tz);
}

/** True when `now` is within `windowMin` minutes after 7:30 AM local. */
export function inPublishWindow(now: Date, tz: string, windowMin = 20): boolean {
  const mins = minutesSinceMidnight(now, tz);
  const start = PUBLISH_HOUR * 60 + PUBLISH_MINUTE;
  return mins >= start && mins < start + windowMin;
}

export function pastPublishTime(now: Date, tz: string): boolean {
  return minutesSinceMidnight(now, tz) >= PUBLISH_HOUR * 60 + PUBLISH_MINUTE;
}
