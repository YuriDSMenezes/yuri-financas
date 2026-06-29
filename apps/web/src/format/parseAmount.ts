/**
 * Parse a user-typed BRL amount (e.g. "1.234,56", "1234.56", "10") into integer
 * centavos. Returns null when the input is not a valid non-negative amount.
 */
export function parseAmountToCentavos(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === "") return null;

  // Normalize pt-BR ("1.234,56") and plain ("1234.56") to a dot decimal.
  let normalized = trimmed;
  if (trimmed.includes(",")) {
    normalized = trimmed.replace(/\./g, "").replace(",", ".");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

  const reais = Number(normalized);
  if (!Number.isFinite(reais) || reais < 0) return null;

  return Math.round(reais * 100);
}

/** Today's date as an ISO `YYYY-MM-DD` string in local time. */
export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** The `YYYY-MM` month of an ISO date string. */
export function monthOfIso(date: string): string {
  return date.slice(0, 7);
}
