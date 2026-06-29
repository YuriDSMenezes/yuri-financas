import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { InvestmentBalance } from "@pft/shared";
import { useApiClient } from "../api/useApiClient.js";
import { AppHeader } from "../components/AppHeader.js";
import { formatCentavos } from "../format/currency.js";
import { parseAmountToCentavos, todayIso } from "../format/parseAmount.js";

/**
 * Investments screen: manual portfolio balances with a net-worth total, plus a
 * shortcut to record a monthly contribution as an `investment` transaction
 * (reuses the transactions endpoint — PRD).
 */
export function Investments() {
  const api = useApiClient();
  const [balances, setBalances] = useState<InvestmentBalance[]>([]);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [contribution, setContribution] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setBalances(await api.get<InvestmentBalance[]>("/api/investments"));
  }, [api]);

  useEffect(() => {
    void reload().catch(() => setError("Não foi possível carregar."));
  }, [reload]);

  const netWorth = balances.reduce((sum, b) => sum + b.balance, 0);

  async function addBalance(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const centavos = parseAmountToCentavos(amount);
    if (centavos === null || name.trim() === "") {
      setError("Informe nome e saldo válidos.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/api/investments", {
        name: name.trim(),
        balance: centavos,
        asOfDate: todayIso(),
      });
      setName("");
      setAmount("");
      await reload();
    } catch {
      setError("Falha ao salvar saldo.");
    } finally {
      setBusy(false);
    }
  }

  async function removeBalance(id: string) {
    await api.del(`/api/investments/${id}`);
    await reload();
  }

  async function recordContribution(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const centavos = parseAmountToCentavos(contribution);
    if (centavos === null) {
      setError("Informe um valor de aporte válido.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/api/transactions", {
        type: "investment",
        amount: centavos,
        categoryId: null,
        date: todayIso(),
        note: "Aporte",
      });
      setContribution("");
    } catch {
      setError("Falha ao registrar aporte.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main dashboard">
        <section className="card net-worth" aria-label="Patrimônio">
          <h3>Patrimônio total</h3>
          <strong data-testid="net-worth">{formatCentavos(netWorth)}</strong>
        </section>

        <form className="card form" onSubmit={addBalance}>
          <h3>Adicionar / atualizar saldo</h3>
          <label>
            Nome
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Tesouro Selic"
            />
          </label>
          <label>
            Saldo atual (R$)
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
            />
          </label>
          {error && <p role="alert" className="error">{error}</p>}
          <button type="submit" disabled={busy}>
            Salvar saldo
          </button>
        </form>

        <form className="card form" onSubmit={recordContribution}>
          <h3>Registrar aporte do mês</h3>
          <label>
            Valor do aporte (R$)
            <input
              inputMode="decimal"
              value={contribution}
              onChange={(e) => setContribution(e.target.value)}
              placeholder="0,00"
            />
          </label>
          <button type="submit" disabled={busy}>
            Registrar aporte
          </button>
        </form>

        <section className="card" aria-label="Carteira">
          <h3>Sua carteira</h3>
          {balances.length === 0 ? (
            <p className="muted">Nenhum investimento ainda.</p>
          ) : (
            <ul className="rule-list">
              {balances.map((b) => (
                <li key={b.id}>
                  <span>
                    <strong>{b.name}</strong> {formatCentavos(b.balance)}
                  </span>
                  <button type="button" onClick={() => void removeBalance(b.id)}>
                    Excluir
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
