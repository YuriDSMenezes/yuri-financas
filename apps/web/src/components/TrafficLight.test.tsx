import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TrafficLight } from "./TrafficLight.js";

describe("TrafficLight", () => {
  it("renders an accessible label and icon, not color alone", () => {
    render(<TrafficLight color="yellow" />);
    const badge = screen.getByRole("status");
    expect(badge).toHaveAttribute("aria-label", "Atenção");
    expect(badge).toHaveTextContent("Atenção");
    expect(badge.className).toContain("light-yellow");
  });

  it("distinguishes red from green with different labels", () => {
    const { rerender } = render(<TrafficLight color="red" />);
    expect(screen.getByRole("status")).toHaveTextContent("Risco");
    rerender(<TrafficLight color="green" />);
    expect(screen.getByRole("status")).toHaveTextContent("Tranquilo");
  });
});
