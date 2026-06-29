import { describe, expect, it } from "vitest";
import { formatCentavos, formatMonth } from "./currency.js";

describe("formatCentavos", () => {
  it("formats integer centavos as BRL", () => {
    expect(formatCentavos(1234567)).toContain("12.345,67");
    expect(formatCentavos(1234567)).toContain("R$");
  });

  it("formats zero", () => {
    expect(formatCentavos(0)).toContain("0,00");
  });
});

describe("formatMonth", () => {
  it("renders a short pt-BR month label", () => {
    expect(formatMonth("2026-07")).toBe("jul/2026");
    expect(formatMonth("2026-01")).toBe("jan/2026");
    expect(formatMonth("2026-12")).toBe("dez/2026");
  });
});
