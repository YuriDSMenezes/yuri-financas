-- Personal Finance Tracker — initial schema (task_01)
-- All money is stored as INTEGER minor units (centavos), never floating point.
-- One owner account; every owned row carries user_id referencing auth.users.
-- Safe to run from scratch on an empty Supabase Postgres database.

-- Settings: one row per user (the two targets + projection window).
create table if not exists public.settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  starting_balance bigint not null default 0 check (starting_balance >= 0),
  starting_month text not null,             -- 'YYYY-MM'
  horizon_month text not null,              -- 'YYYY-MM'
  monthly_investment_goal bigint not null default 0 check (monthly_investment_goal >= 0),
  minimum_reserve bigint not null default 0 check (minimum_reserve >= 0),
  currency text not null default 'BRL'
);

-- Categories of spending.
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  archived boolean not null default false
);

-- Transactions (income / expense / investment). date may be in the future.
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'investment')),
  amount bigint not null check (amount >= 0),
  category_id uuid references public.categories (id) on delete set null,
  date date not null,
  note text,
  created_at timestamptz not null default now()
);

-- Recurring rules: fixed items that post automatically each month.
create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'investment')),
  amount bigint not null check (amount >= 0),
  category_id uuid references public.categories (id) on delete set null,
  day_of_month int not null check (day_of_month between 1 and 31),
  start_month text not null,                -- 'YYYY-MM'
  end_month text,                           -- 'YYYY-MM' or null
  active boolean not null default true,
  note text
);

-- Manually-tracked investment portfolio balances (net worth).
create table if not exists public.investment_balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  balance bigint not null check (balance >= 0),
  as_of_date date not null
);

-- Indexes for the dashboard's per-user, date-range, and recurring lookups.
create index if not exists transactions_user_date_idx
  on public.transactions (user_id, date);
create index if not exists recurring_rules_user_idx
  on public.recurring_rules (user_id);
create index if not exists categories_user_idx
  on public.categories (user_id);
create index if not exists investment_balances_user_idx
  on public.investment_balances (user_id);

-- Row Level Security: defense in depth so a row is only visible to its owner.
-- The API verifies the JWT itself and connects via the direct database URL, but
-- enabling RLS keeps data safe if ever accessed through the Supabase client.
alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.investment_balances enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'settings', 'categories', 'transactions', 'recurring_rules', 'investment_balances'
  ]
  loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());',
      t || '_owner_policy', t
    );
  end loop;
end $$;
