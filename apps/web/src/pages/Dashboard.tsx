import { useCallback, useEffect, useState } from "react";
import type { DashboardResponse } from "@pft/shared";
import { useAuth } from "../auth/AuthContext.js";
import { useApiClient } from "../api/useApiClient.js";
import { ApiClientError } from "../api/client.js";
import { formatCentavos } from "../format/currency.js";
import { AppHeader } from "../components/AppHeader.js";
import { SummaryCard } from "../components/SummaryCard.js";
import { CategoryBreakdown } from "../components/CategoryBreakdown.js";
import { ProjectionTimeline } from "../components/ProjectionTimeline.js";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "no-settings" }
  | { status: "ready"; data: DashboardResponse };

/**
 * Combined dashboard (PRD core): current-month summary on top, month-by-month
 * projection with traffic lights below. Pure presentation — the API computes the
 * projection (ADR-003); this screen only renders the response.
 */
export function Dashboard() {
  const { session } = useAuth();
  const api = useApiClient();
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const data = await api.get<DashboardResponse>("/api/dashboard");
      setState({ status: "ready", data });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        setState({ status: "no-settings" });
        return;
      }
      setState({ status: "error", message: "Não foi possível carregar o painel." });
    }
  }, [api]);

  useEffect(() => {
    // Only fetch once an authenticated token exists (ProtectedRoute guarantees
    // this in the app); avoids a wasted no-token request and a reload race.
    if (session) void load();
  }, [session, load]);

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main dashboard">
        {state.status === "loading" && <p className="centered">Carregando painel…</p>}

        {state.status === "error" && (
          <div className="card">
            <p role="alert" className="error">{state.message}</p>
            <button type="button" onClick={() => void load()}>
              Tentar novamente
            </button>
          </div>
        )}

        {state.status === "no-settings" && (
          <div className="card">
            <h2>Bem-vindo!</h2>
            <p className="muted">
              Configure suas metas (saldo inicial, reserva mínima e meta de
              investimento) para ver sua projeção.
            </p>
          </div>
        )}

        {state.status === "ready" && (
          <>
            <SummaryCard summary={state.data.currentMonth} />
            <section className="card net-worth" aria-label="Patrimônio">
              <h3>Patrimônio investido</h3>
              <strong data-testid="net-worth">
                {formatCentavos(state.data.netWorth)}
              </strong>
            </section>
            <CategoryBreakdown items={state.data.currentMonth.byCategory} />
            <ProjectionTimeline months={state.data.projection} />
          </>
        )}
      </main>
    </div>
  );
}
