/** American-odds math. Isomorphic: used on both server and client. */

export function americanToDecimal(a: number): number {
  return a > 0 ? 1 + a / 100 : 1 + 100 / Math.abs(a);
}

export function decimalToAmerican(d: number): number {
  if (d <= 1.0001) return -10000;
  if (d >= 2) return Math.round((d - 1) * 100);
  return Math.round(-100 / (d - 1));
}

export function impliedProb(a: number): number {
  return a > 0 ? 100 / (a + 100) : Math.abs(a) / (Math.abs(a) + 100);
}

export function probToAmerican(p: number): number {
  const q = Math.min(0.97, Math.max(0.03, p));
  if (q > 0.5) return Math.round(-(q / (1 - q)) * 100);
  return Math.round(((1 - q) / q) * 100);
}

/** Round to the nearest 5 and keep the value legal (never between -100 and +100). */
export function roundAmerican(a: number): number {
  let r = Math.round(a / 5) * 5;
  if (r > -100 && r < 100) r = a < 0 ? -105 : 100;
  return r;
}

export function combinedDecimal(odds: number[]): number {
  return odds.reduce((acc, o) => acc * americanToDecimal(o), 1);
}

export function combineOdds(odds: number[]): number {
  if (odds.length === 0) return 0;
  return decimalToAmerican(combinedDecimal(odds));
}

export function formatOdds(a: number): string {
  if (!a) return "—";
  return a > 0 ? `+${a}` : `${a}`;
}

export function formatMoney(n: number): string {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function pct(p: number, digits = 0): string {
  return `${(p * 100).toFixed(digits)}%`;
}

export function payoutFor(stake: number, odds: number[]): { total: number; profit: number } {
  if (!stake || stake <= 0 || odds.length === 0) return { total: 0, profit: 0 };
  const total = stake * combinedDecimal(odds);
  return { total, profit: total - stake };
}
