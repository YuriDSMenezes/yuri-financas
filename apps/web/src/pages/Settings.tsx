import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { Settings as SettingsType } from "@pft/shared";
import { useApiClient } from "../api/useApiClient.js";
import { ApiClientError } from "../api/client.js";
import { AppHeader } from "../components/AppHeader.js";
import { parseAmountToCentavos, todayIso } from "../format/parseAmount.js";
import { formatCentavos } from "../format/currency.js";

function centavosToInput(value: number): string {
  return (value / 100).toFixed(2).replace(".", ",");
}

function endOfYear(): string {
  return `${todayIso().slice(0, 4)}-12`;
}

/**
 * Targets + window configuration that drives the traffic light: monthly
 * investment goal, minimum reserve, starting balance/month, and horizon (PRD).
 */
export function Settings() {
  const api = useApiClient();
  const navigate = useNavigate();
  const [startingBalance, setStartingBalance] = useState("");
  const [startingMonth, setStartingMonth] = useState(() => todayIso().slice(0, 7));
  const [horizonMonth, setHorizonMonth] = useState(endOfYear);
  const [investmentGoal, setInvestmentGoal] = useState("");
  const [minimumReserve, setMinimumReserve] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get<SettingsType>("/api/settings")
      .then((s) => {
        setStartingBalance(centavosToInput(s.startingBalance));
        setStartingMonth(s.startingMonth);
        setHorizonMonth(s.horizonMonth);
        setInvestmentGoal(centavosToInput(s.monthlyInvestmentGoal));
        setMinimumReserve(centavosToInput(s.minimumReserve));
      })
      .catch(() => {
        /* no settings yet — keep defaults */
      });
  }, [api]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const balance = parseAmountToCentavos(startingBalance);
    const goal = parseAmountToCentavos(investmentGoal);
    const reserve = parseAmountToCentavos(minimumReserve);
    if (balance === null || goal === null || reserve === null) {
      setError("Preencha saldo, meta e reserva com valores válidos.");
      return;
    }
    setBusy(true);
    try {
      await api.put("/api/settings", {
        startingBalance: balance,
        startingMonth,
        horizonMonth,
        monthlyInvestmentGoal: goal,
        minimumReserve: reserve,
        currency: "BRL",
      });
      navigate("/");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? `Não foi possível salvar: ${err.message}`
          : "Falha ao salvar.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main">
        <form className="card form" onSubmit={handleSubmit}>
          <h2>Metas e configurações</h2>
          <label>
            Saldo inicial (R$)
            <input
              inputMode="decimal"
              value={startingBalance}
              onChange={(e) => setStartingBalance(e.target.value)}
              placeholder="0,00"
            />
          </label>
          <label>
            Mês inicial
            <input
              type="month"
              value={startingMonth}
              onChange={(e) => setStartingMonth(e.target.value)}
            />
          </label>
          <label>
            Projetar até (horizonte)
            <input
              type="month"
              value={horizonMonth}
              onChange={(e) => setHorizonMonth(e.target.value)}
            />
          </label>
          <label>
            Meta de investimento mensal (R$)
            <input
              inputMode="decimal"
              value={investmentGoal}
              onChange={(e) => setInvestmentGoal(e.target.value)}
              placeholder="0,00"
            />
          </label>
          <label>
            Reserva mínima (R$)
            <input
              inputMode="decimal"
              value={minimumReserve}
              onChange={(e) => setMinimumReserve(e.target.value)}
              placeholder="0,00"
            />
          </label>
          {error && <p role="alert" className="error">{error}</p>}
          <p className="muted">
            Verde = sobra para investir; amarelo = positivo mas a meta/reserva é
            ameaçada; vermelho = negativo ou abaixo da reserva.
          </p>
          <button type="submit" disabled={busy}>
            {busy ? "Salvando…" : "Salvar metas"}
          </button>
        </form>
        <p className="muted centered">
          Exemplo de reserva: {formatCentavos(500000)} = R$ 5.000,00
        </p>
      </main>
    </div>
  );
}
