/**
 * Month arithmetic over ISO `YYYY-MM` strings. Pure helpers used by the
 * projection engine so it never reads the system clock (ADR-003).
 */

/** Absolute month index (year*12 + month-1) for ordering/arithmetic. */
export function monthIndex(month: string): number {
  const parts = month.split("-");
  const year = Number(parts[0]);
  const mon = Number(parts[1]);
  return year * 12 + (mon - 1);
}

/** Render an absolute month index back to `YYYY-MM`. */
export function formatMonth(index: number): string {
  const year = Math.floor(index / 12);
  const mon = (index % 12) + 1;
  return `${year}-${String(mon).padStart(2, "0")}`;
}

/** The `YYYY-MM` month containing an ISO `YYYY-MM-DD` date. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** Inclusive list of months from `start` to `end`; empty if `end` precedes `start`. */
export function monthRange(start: string, end: string): string[] {
  const s = monthIndex(start);
  const e = monthIndex(end);
  const out: string[] = [];
  for (let i = s; i <= e; i++) out.push(formatMonth(i));
  return out;
}
