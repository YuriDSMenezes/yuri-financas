import type { MonthProjection } from "@pft/shared";
import { formatCentavos, formatMonth } from "../format/currency.js";
import { TrafficLight } from "./TrafficLight.js";

/**
 * Month-by-month projection to the horizon. Each month shows its ending balance,
 * traffic light, and the human-readable reason (PRD combined dashboard).
 */
export function ProjectionTimeline({ months }: { months: MonthProjection[] }) {
  return (
    <section className="card" aria-label="Projeção até o fim do período">
      <h3>Projeção mês a mês</h3>
      <ul className="timeline">
        {months.map((month) => (
          <li key={month.month} className={`timeline-row light-border-${month.light}`}>
            <div className="timeline-top">
              <strong>{formatMonth(month.month)}</strong>
              <TrafficLight color={month.light} />
            </div>
            <div className="timeline-bottom">
              <span data-testid={`balance-${month.month}`}>
                {formatCentavos(month.endingBalance)}
              </span>
              <span className="muted reason">{month.reason}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
