import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { RecurringRule, TransactionType } from "@pft/shared";
import { useApiClient } from "../api/useApiClient.js";
import { AppHeader } from "../components/AppHeader.js";
import { formatCentavos } from "../format/currency.js";
import { parseAmountToCentavos, todayIso } from "../format/parseAmount.js";

const TYPE_LABELS: Record<TransactionType, string> = {
  expense: "Saída",
  income: "Entrada",
  investment: "Investimento",
};

function currentMonth(): string {
  return todayIso().slice(0, 7);
}

/** Manage recurring rules: list, add, pause/resume, and delete. */
export function Recurring() {
  const api = useApiClient();
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [type, setType] = useState<TransactionType>("income");
  const [amount, setAmount] = useState("");
  const [dayOfMonth, setDayOfMonth] = useState("1");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setRules(await api.get<RecurringRule[]>("/api/recurring"));
  }, [api]);

  useEffect(() => {
    void reload().catch(() => setError("Não foi possível carregar."));
  }, [reload]);

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const centavos = parseAmountToCentavos(amount);
    const day = Number(dayOfMonth);
    if (centavos === null) {
      setError("Informe um valor válido.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/api/recurring", {
        type,
        amount: centavos,
        categoryId: null,
        dayOfMonth: day,
        startMonth: currentMonth(),
        endMonth: null,
        active: true,
        note: note.trim() || null,
      });
      setAmount("");
      setNote("");
      await reload();
    } catch {
      setError("Falha ao adicionar.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePause(rule: RecurringRule) {
    await api.patch(`/api/recurring/${rule.id}`, { active: !rule.active });
    await reload();
  }

  async function remove(rule: RecurringRule) {
    await api.del(`/api/recurring/${rule.id}`);
    await reload();
  }

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main dashboard">
        <form className="card form" onSubmit={handleAdd}>
          <h2>Nova recorrência</h2>
          <label>
            Tipo
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TransactionType)}
            >
              {(Object.keys(TYPE_LABELS) as TransactionType[]).map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Valor (R$)
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
            />
          </label>
          <label>
            Dia do mês
            <input
              type="number"
              min={1}
              max={31}
              value={dayOfMonth}
              onChange={(e) => setDayOfMonth(e.target.value)}
            />
          </label>
          <label>
            Nota (opcional)
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {error && <p role="alert" className="error">{error}</p>}
          <button type="submit" disabled={busy}>
            {busy ? "Adicionando…" : "Adicionar"}
          </button>
        </form>

        <section className="card" aria-label="Recorrências">
          <h3>Suas recorrências</h3>
          {rules.length === 0 ? (
            <p className="muted">Nenhuma recorrência ainda.</p>
          ) : (
            <ul className="rule-list">
              {rules.map((rule) => (
                <li key={rule.id} className={rule.active ? "" : "paused"}>
                  <div>
                    <strong>{TYPE_LABELS[rule.type]}</strong>{" "}
                    {formatCentavos(rule.amount)} · dia {rule.dayOfMonth}
                    {rule.note ? ` · ${rule.note}` : ""}
                    {!rule.active && <em className="muted"> (pausada)</em>}
                  </div>
                  <div className="rule-actions">
                    <button type="button" onClick={() => void togglePause(rule)}>
                      {rule.active ? "Pausar" : "Retomar"}
                    </button>
                    <button type="button" onClick={() => void remove(rule)}>
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
