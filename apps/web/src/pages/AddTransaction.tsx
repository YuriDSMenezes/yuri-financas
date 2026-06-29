import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { Category, TransactionType } from "@pft/shared";
import { useApiClient } from "../api/useApiClient.js";
import { ApiClientError } from "../api/client.js";
import { AppHeader } from "../components/AppHeader.js";
import { parseAmountToCentavos, todayIso } from "../format/parseAmount.js";

const LAST_CATEGORY_KEY = "pft.lastCategory";

const TYPE_LABELS: Record<TransactionType, string> = {
  expense: "Saída",
  income: "Entrada",
  investment: "Investimento",
};

/**
 * Mobile-first quick-add form. Amount + category in a couple of taps, date
 * defaults to today, and a future date makes the entry a real what-if that the
 * projection picks up (PRD). Categories are resolved/created by name.
 */
export function AddTransaction() {
  const api = useApiClient();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryName, setCategoryName] = useState(
    () => localStorage.getItem(LAST_CATEGORY_KEY) ?? "",
  );
  const [date, setDate] = useState(todayIso());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<Category[]>("/api/categories").then(setCategories).catch(() => {});
  }, [api]);

  async function resolveCategoryId(): Promise<string | null> {
    const name = categoryName.trim();
    if (!name) return null;
    const existing = categories.find(
      (c) => c.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) return existing.id;
    const created = await api.post<Category>("/api/categories", { name });
    return created.id;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const centavos = parseAmountToCentavos(amount);
    if (centavos === null) {
      setError("Informe um valor válido (ex: 1234,56).");
      return;
    }
    setBusy(true);
    try {
      const categoryId = await resolveCategoryId();
      await api.post("/api/transactions", {
        type,
        amount: centavos,
        categoryId,
        date,
        note: note.trim() || null,
      });
      if (categoryName.trim()) {
        localStorage.setItem(LAST_CATEGORY_KEY, categoryName.trim());
      }
      navigate("/");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? `Não foi possível salvar: ${err.message}`
          : "Falha ao salvar o lançamento.",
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
          <h2>Novo lançamento</h2>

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
              autoFocus
            />
          </label>

          <label>
            Categoria
            <input
              list="category-options"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="Ex: Mercado"
            />
            <datalist id="category-options">
              {categories.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </label>

          <label>
            Data
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>

          <label>
            Nota (opcional)
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>

          {error && <p role="alert" className="error">{error}</p>}
          <button type="submit" disabled={busy}>
            {busy ? "Salvando…" : "Salvar"}
          </button>
        </form>
      </main>
    </div>
  );
}
