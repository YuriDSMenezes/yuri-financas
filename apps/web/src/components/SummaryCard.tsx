import type { CurrentMonthSummary } from "@pft/shared";
import { formatCentavos, formatMonth } from "../format/currency.js";
import { TrafficLight } from "./TrafficLight.js";

/** Current-month summary: income, expenses, investable, light, and reason. */
export function SummaryCard({ summary }: { summary: CurrentMonthSummary }) {
  return (
    <section className="card summary" aria-label="Resumo do mês">
      <header className="summary-head">
        <h2>{formatMonth(summary.month)}</h2>
        <TrafficLight color={summary.light} />
      </header>
      <p className="reason muted">{summary.reason}</p>
      <dl className="summary-grid">
        <div>
          <dt>Entradas</dt>
          <dd data-testid="income">{formatCentavos(summary.income)}</dd>
        </div>
        <div>
          <dt>Saídas</dt>
          <dd data-testid="expenses">{formatCentavos(summary.expenses)}</dd>
        </div>
        <div>
          <dt>Saldo no fim do mês</dt>
          <dd data-testid="ending">{formatCentavos(summary.endingBalance)}</dd>
        </div>
        <div>
          <dt>Disponível p/ investir</dt>
          <dd data-testid="investable">{formatCentavos(summary.investable)}</dd>
        </div>
      </dl>
    </section>
  );
}
