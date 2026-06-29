/**
 * Data access for owner settings — exactly one row per user (upsert on PUT).
 */

import type { Settings, UpsertSettingsInput } from "@pft/shared";
import type { Db } from "./index.js";

interface SettingsRow {
  user_id: string;
  starting_balance: string;
  starting_month: string;
  horizon_month: string;
  monthly_investment_goal: string;
  minimum_reserve: string;
  currency: string;
}

const COLUMNS = `
  user_id, starting_balance::text as starting_balance, starting_month,
  horizon_month, monthly_investment_goal::text as monthly_investment_goal,
  minimum_reserve::text as minimum_reserve, currency
`;

function mapRow(row: SettingsRow): Settings {
  return {
    userId: row.user_id,
    startingBalance: Number(row.starting_balance),
    startingMonth: row.starting_month,
    horizonMonth: row.horizon_month,
    monthlyInvestmentGoal: Number(row.monthly_investment_goal),
    minimumReserve: Number(row.minimum_reserve),
    currency: row.currency as Settings["currency"],
  };
}

export async function getSettings(
  db: Db,
  userId: string,
): Promise<Settings | null> {
  const { rows } = await db.query<SettingsRow>(
    `select ${COLUMNS} from public.settings where user_id = $1`,
    [userId],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

/** Insert or update the single settings row for the user. */
export async function upsertSettings(
  db: Db,
  userId: string,
  input: UpsertSettingsInput,
): Promise<Settings> {
  const { rows } = await db.query<SettingsRow>(
    `insert into public.settings
       (user_id, starting_balance, starting_month, horizon_month,
        monthly_investment_goal, minimum_reserve, currency)
     values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (user_id) do update set
       starting_balance = excluded.starting_balance,
       starting_month = excluded.starting_month,
       horizon_month = excluded.horizon_month,
       monthly_investment_goal = excluded.monthly_investment_goal,
       minimum_reserve = excluded.minimum_reserve,
       currency = excluded.currency
     returning ${COLUMNS}`,
    [
      userId,
      input.startingBalance,
      input.startingMonth,
      input.horizonMonth,
      input.monthlyInvestmentGoal,
      input.minimumReserve,
      input.currency,
    ],
  );
  return mapRow(rows[0]!);
}
