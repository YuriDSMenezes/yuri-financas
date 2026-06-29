/**
 * Test-only harness: an in-process PGlite database with a schema mirroring the
 * production migration (supabase/migrations/0001_init.sql), minus the Supabase
 * `auth` foreign keys and RLS (which require the Supabase auth schema). Plus
 * helpers to build an app wired to it and to mint test JWTs.
 *
 * Excluded from coverage.
 */

import { PGlite } from "@electric-sql/pglite";
import jwt from "jsonwebtoken";
import { createApp } from "../app.js";
import type { Config } from "../config.js";
import type { Db } from "./index.js";

export const TEST_JWT_SECRET = "test-secret";

const TEST_SCHEMA = `
create table public.settings (
  user_id uuid primary key,
  starting_balance bigint not null default 0 check (starting_balance >= 0),
  starting_month text not null,
  horizon_month text not null,
  monthly_investment_goal bigint not null default 0 check (monthly_investment_goal >= 0),
  minimum_reserve bigint not null default 0 check (minimum_reserve >= 0),
  currency text not null default 'BRL'
);
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null check (length(trim(name)) > 0),
  archived boolean not null default false
);
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  type text not null check (type in ('income', 'expense', 'investment')),
  amount bigint not null check (amount >= 0),
  category_id uuid references public.categories (id) on delete set null,
  date date not null,
  note text,
  created_at timestamptz not null default now()
);
create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  type text not null check (type in ('income', 'expense', 'investment')),
  amount bigint not null check (amount >= 0),
  category_id uuid references public.categories (id) on delete set null,
  day_of_month int not null check (day_of_month between 1 and 31),
  start_month text not null,
  end_month text,
  active boolean not null default true,
  note text
);
create table public.investment_balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null check (length(trim(name)) > 0),
  balance bigint not null check (balance >= 0),
  as_of_date date not null
);
`;

export interface TestContext {
  db: Db;
  close: () => Promise<void>;
}

export async function createTestDb(): Promise<TestContext> {
  const pg = new PGlite();
  await pg.exec(TEST_SCHEMA);
  const db: Db = {
    query: (text, params) =>
      pg.query(text, params as unknown[]) as Promise<{ rows: never[] }>,
  };
  return { db, close: () => pg.close() };
}

export function createTestApp(db: Db) {
  const config: Config = {
    port: 0,
    supabaseJwtSecret: TEST_JWT_SECRET,
    allowedOrigins: [],
  };
  return createApp(config, { db });
}

export function testToken(userId: string): string {
  return jwt.sign({ sub: userId }, TEST_JWT_SECRET, { algorithm: "HS256" });
}
