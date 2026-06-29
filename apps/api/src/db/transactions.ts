/**
 * Data access for transactions (ADR-002/003: raw inputs only, no projection).
 * Money is read back as text and converted to integer centavos; dates are
 * returned as `YYYY-MM-DD` strings for engine-agnostic behavior.
 */

import type {
  CreateTransactionInput,
  Transaction,
  UpdateTransactionInput,
} from "@pft/shared";
import type { Db } from "./index.js";

interface TransactionRow {
  id: string;
  user_id: string;
  type: string;
  amount: string;
  category_id: string | null;
  date: string;
  note: string | null;
  created_at: string;
}

const COLUMNS = `
  id, user_id, type, amount::text as amount, category_id,
  date::text as date, note, created_at::text as created_at
`;

function mapRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type as Transaction["type"],
    amount: Number(row.amount),
    categoryId: row.category_id,
    date: row.date,
    note: row.note,
    createdAt: row.created_at,
  };
}

export async function listTransactions(
  db: Db,
  userId: string,
  from?: string,
  to?: string,
): Promise<Transaction[]> {
  const { rows } = await db.query<TransactionRow>(
    `select ${COLUMNS} from public.transactions
     where user_id = $1
       and ($2::date is null or date >= $2::date)
       and ($3::date is null or date <= $3::date)
     order by date asc, created_at asc`,
    [userId, from ?? null, to ?? null],
  );
  return rows.map(mapRow);
}

export async function getTransaction(
  db: Db,
  userId: string,
  id: string,
): Promise<Transaction | null> {
  const { rows } = await db.query<TransactionRow>(
    `select ${COLUMNS} from public.transactions where user_id = $1 and id = $2`,
    [userId, id],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function createTransaction(
  db: Db,
  userId: string,
  input: CreateTransactionInput,
): Promise<Transaction> {
  const { rows } = await db.query<TransactionRow>(
    `insert into public.transactions (user_id, type, amount, category_id, date, note)
     values ($1, $2, $3, $4, $5, $6)
     returning ${COLUMNS}`,
    [userId, input.type, input.amount, input.categoryId, input.date, input.note],
  );
  return mapRow(rows[0]!);
}

export async function updateTransaction(
  db: Db,
  userId: string,
  id: string,
  patch: UpdateTransactionInput,
): Promise<Transaction | null> {
  const sets: string[] = [];
  const values: unknown[] = [userId, id];
  let i = 3;
  const set = (col: string, val: unknown): void => {
    sets.push(`${col} = $${i++}`);
    values.push(val);
  };
  if (patch.type !== undefined) set("type", patch.type);
  if (patch.amount !== undefined) set("amount", patch.amount);
  if ("categoryId" in patch) set("category_id", patch.categoryId ?? null);
  if (patch.date !== undefined) set("date", patch.date);
  if ("note" in patch) set("note", patch.note ?? null);

  if (sets.length === 0) return getTransaction(db, userId, id);

  const { rows } = await db.query<TransactionRow>(
    `update public.transactions set ${sets.join(", ")}
     where user_id = $1 and id = $2
     returning ${COLUMNS}`,
    values,
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function deleteTransaction(
  db: Db,
  userId: string,
  id: string,
): Promise<boolean> {
  const { rows } = await db.query<{ id: string }>(
    `delete from public.transactions where user_id = $1 and id = $2 returning id`,
    [userId, id],
  );
  return rows.length > 0;
}
