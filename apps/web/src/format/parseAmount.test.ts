import { describe, expect, it } from "vitest";
import { monthOfIso, parseAmountToCentavos, todayIso } from "./parseAmount.js";

describe("parseAmountToCentavos", () => {
  it("parses pt-BR formatted amounts", () => {
    expect(parseAmountToCentavos("1.234,56")).toBe(123456);
    expect(parseAmountToCentavos("10,5")).toBe(1050);
    expect(parseAmountToCentavos("0,99")).toBe(99);
  });

  it("parses plain and dot-decimal amounts", () => {
    expect(parseAmountToCentavos("10")).toBe(1000);
    expect(parseAmountToCentavos("1234.56")).toBe(123456);
  });

  it("rejects invalid, empty, negative, and over-precise inputs", () => {
    expect(parseAmountToCentavos("")).toBeNull();
    expect(parseAmountToCentavos("abc")).toBeNull();
    expect(parseAmountToCentavos("-5")).toBeNull();
    expect(parseAmountToCentavos("1,234")).toBeNull(); // 3 decimals
  });
});

describe("todayIso / monthOfIso", () => {
  it("produces an ISO date and its month", () => {
    const today = todayIso();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(monthOfIso(today)).toBe(today.slice(0, 7));
  });
});
