import type { TrafficColor } from "@pft/shared";

const META: Record<TrafficColor, { label: string; icon: string }> = {
  green: { label: "Tranquilo", icon: "●" },
  yellow: { label: "Atenção", icon: "▲" },
  red: { label: "Risco", icon: "■" },
};

/**
 * Accessible traffic-light badge. Never relies on color alone — pairs the color
 * with a distinct icon and text label (PRD "User Experience" / accessibility).
 */
export function TrafficLight({ color }: { color: TrafficColor }) {
  const meta = META[color];
  return (
    <span
      className={`light light-${color}`}
      role="status"
      aria-label={meta.label}
    >
      <span aria-hidden="true">{meta.icon}</span> {meta.label}
    </span>
  );
}
