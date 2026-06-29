/**
 * Data access for recurring rules. Supports pausing (active=false) without
 * deletion. Money is read back as integer centavos.
 */

import type {
  CreateRecurringRuleInput,
  RecurringRule,
  UpdateRecurringRuleInput,
} from "@pft/shared";
import type { Db } from "./index.js";

interface RecurringRow {
  id: string;
  user_id: string;
  type: string;
  amount: string;
  category_id: string | null;
  day_of_month: number;
  start_month: string;
  end_month: string | null;
  active: boolean;
  note: string | null;
}

const COLUMNS = `
  id, user_id, type, amount::text as amount, category_id,
  day_of_month, start_month, end_month, active, note
`;

function mapRow(row: RecurringRow): RecurringRule {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type as RecurringRule["type"],
    amount: Number(row.amount),
    categoryId: row.category_id,
    dayOfMonth: Number(row.day_of_month),
    startMonth: row.start_month,
    endMonth: row.end_month,
    active: row.active,
    note: row.note,
  };
}

export async function listRecurringRules(
  db: Db,
  userId: string,
): Promise<RecurringRule[]> {
  const { rows } = await db.query<RecurringRow>(
    `select ${COLUMNS} from public.recurring_rules
     where user_id = $1 order by start_month asc`,
    [userId],
  );
  return rows.map(mapRow);
}

export async function createRecurringRule(
  db: Db,
  userId: string,
  input: CreateRecurringRuleInput,
): Promise<RecurringRule> {
  const { rows } = await db.query<RecurringRow>(
    `insert into public.recurring_rules
       (user_id, type, amount, category_id, day_of_month, start_month, end_month, active, note)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     returning ${COLUMNS}`,
    [
      userId,
      input.type,
      input.amount,
      input.categoryId,
      input.dayOfMonth,
      input.startMonth,
      input.endMonth,
      input.active,
      input.note,
    ],
  );
  return mapRow(rows[0]!);
}

export async function updateRecurringRule(
  db: Db,
  userId: string,
  id: string,
  patch: UpdateRecurringRuleInput,
): Promise<RecurringRule | null> {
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
  if (patch.dayOfMonth !== undefined) set("day_of_month", patch.dayOfMonth);
  if (patch.startMonth !== undefined) set("start_month", patch.startMonth);
  if ("endMonth" in patch) set("end_month", patch.endMonth ?? null);
  if (patch.active !== undefined) set("active", patch.active);
  if ("note" in patch) set("note", patch.note ?? null);

  if (sets.length === 0) {
    const { rows } = await db.query<RecurringRow>(
      `select ${COLUMNS} from public.recurring_rules where user_id = $1 and id = $2`,
      [userId, id],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  const { rows } = await db.query<RecurringRow>(
    `update public.recurring_rules set ${sets.join(", ")}
     where user_id = $1 and id = $2
     returning ${COLUMNS}`,
    values,
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function deleteRecurringRule(
  db: Db,
  userId: string,
  id: string,
): Promise<boolean> {
  const { rows } = await db.query<{ id: string }>(
    `delete from public.recurring_rules where user_id = $1 and id = $2 returning id`,
    [userId, id],
  );
  return rows.length > 0;
}
