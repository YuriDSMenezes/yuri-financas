/**
 * Data access for manually-tracked investment balances (net worth).
 */

import type {
  CreateInvestmentBalanceInput,
  InvestmentBalance,
  UpdateInvestmentBalanceInput,
} from "@pft/shared";
import type { Db } from "./index.js";

interface InvestmentRow {
  id: string;
  user_id: string;
  name: string;
  balance: string;
  as_of_date: string;
}

const COLUMNS = `id, user_id, name, balance::text as balance, as_of_date::text as as_of_date`;

function mapRow(row: InvestmentRow): InvestmentBalance {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    balance: Number(row.balance),
    asOfDate: row.as_of_date,
  };
}

export async function listInvestmentBalances(
  db: Db,
  userId: string,
): Promise<InvestmentBalance[]> {
  const { rows } = await db.query<InvestmentRow>(
    `select ${COLUMNS} from public.investment_balances
     where user_id = $1 order by name asc`,
    [userId],
  );
  return rows.map(mapRow);
}

export async function createInvestmentBalance(
  db: Db,
  userId: string,
  input: CreateInvestmentBalanceInput,
): Promise<InvestmentBalance> {
  const { rows } = await db.query<InvestmentRow>(
    `insert into public.investment_balances (user_id, name, balance, as_of_date)
     values ($1,$2,$3,$4)
     returning ${COLUMNS}`,
    [userId, input.name, input.balance, input.asOfDate],
  );
  return mapRow(rows[0]!);
}

export async function updateInvestmentBalance(
  db: Db,
  userId: string,
  id: string,
  patch: UpdateInvestmentBalanceInput,
): Promise<InvestmentBalance | null> {
  const sets: string[] = [];
  const values: unknown[] = [userId, id];
  let i = 3;
  const set = (col: string, val: unknown): void => {
    sets.push(`${col} = $${i++}`);
    values.push(val);
  };
  if (patch.name !== undefined) set("name", patch.name);
  if (patch.balance !== undefined) set("balance", patch.balance);
  if (patch.asOfDate !== undefined) set("as_of_date", patch.asOfDate);

  if (sets.length === 0) {
    const { rows } = await db.query<InvestmentRow>(
      `select ${COLUMNS} from public.investment_balances where user_id = $1 and id = $2`,
      [userId, id],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  const { rows } = await db.query<InvestmentRow>(
    `update public.investment_balances set ${sets.join(", ")}
     where user_id = $1 and id = $2
     returning ${COLUMNS}`,
    values,
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function deleteInvestmentBalance(
  db: Db,
  userId: string,
  id: string,
): Promise<boolean> {
  const { rows } = await db.query<{ id: string }>(
    `delete from public.investment_balances where user_id = $1 and id = $2 returning id`,
    [userId, id],
  );
  return rows.length > 0;
}
