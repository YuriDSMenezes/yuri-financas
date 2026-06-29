import type { CategorySpend } from "@pft/shared";
import { formatCentavos } from "../format/currency.js";

/** Current-month spending grouped by category. */
export function CategoryBreakdown({ items }: { items: CategorySpend[] }) {
  if (items.length === 0) {
    return (
      <section className="card" aria-label="Gastos por categoria">
        <h3>Gastos por categoria</h3>
        <p className="muted">Sem gastos neste mês.</p>
      </section>
    );
  }
  const sorted = [...items].sort((a, b) => b.total - a.total);
  return (
    <section className="card" aria-label="Gastos por categoria">
      <h3>Gastos por categoria</h3>
      <ul className="category-list">
        {sorted.map((item) => (
          <li key={item.categoryId ?? "uncategorized"}>
            <span>{item.name}</span>
            <span>{formatCentavos(item.total)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
