import type { Centavos } from "@pft/shared";

/** Format integer centavos as BRL currency (e.g. 1234567 → "R$ 12.345,67"). */
export function formatCentavos(value: Centavos): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value / 100);
}

/** Format a `YYYY-MM` month as a short pt-BR label (e.g. "2026-07" → "jul/2026"). */
export function formatMonth(month: string): string {
  const [year, mon] = month.split("-");
  const names = [
    "jan", "fev", "mar", "abr", "mai", "jun",
    "jul", "ago", "set", "out", "nov", "dez",
  ];
  const index = Number(mon) - 1;
  const label = names[index] ?? mon;
  return `${label}/${year}`;
}
