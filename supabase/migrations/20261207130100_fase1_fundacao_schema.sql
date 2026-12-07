-- AXIS | Fase 1: Fundação
-- Tabelas privadas com RLS por dono, auditoria append-only, views de indicadores.
-- Valores monetários em centavos (bigint). Toda linha de valor declara sua origem (source).

create extension if not exists pgcrypto;

-- ============ Tipos ============
create type public.value_source as enum ('manual','import','integration','computed','demo');
create type public.priority_level as enum ('low','medium','high','critical');
create type public.tx_kind as enum ('income','expense');
create type public.tx_nature as enum ('fixed','variable');
create type public.tx_scope as enum ('personal','family','professional');
create type public.account_type as enum ('checking','savings','credit_card','wallet','investment','other');
create type public.event_kind as enum ('personal','professional','meeting','appointment','travel','family','reminder');
create type public.task_status as enum ('todo','doing','done','cancelled');
create type public.goal_horizon as enum ('90d','annual','5y','life');
create type public.goal_category as enum ('financial','professional','family','personal','health');
create type public.goal_status as enum ('planned','active','paused','done','cancelled');
create type public.goal_metric as enum ('manual','net_worth','amount');

-- ============ Funções utilitárias ============
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ============ Perfil ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  base_currency char(3) not null default 'BRL',
  timezone text not null default 'America/Sao_Paulo',
  dashboard_prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(new.raw_user_meta_data->>'full_name',''));
  insert into public.categories (owner_id, kind, name)
  select new.id, k::public.tx_kind, n from (values
    ('income','Salário'),('income','Comissões'),('income','Pró-labore'),('income','Rendimentos'),
    ('income','Receitas extraordinárias'),('income','Outras receitas'),
    ('expense','Moradia'),('expense','Alimentação'),('expense','Transporte'),('expense','Saúde'),
    ('expense','Educação'),('expense','Lazer e viagens'),('expense','Família'),('expense','Profissional'),
    ('expense','Assinaturas'),('expense','Impostos e taxas'),('expense','Outras despesas')) v(k, n);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ============ Financeiro ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind public.tx_kind not null,
  name text not null check (char_length(name) between 1 and 60),
  color text,
  source public.value_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, kind, name)
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  institution text,
  type public.account_type not null default 'checking',
  opening_balance_cents bigint not null default 0,
  currency char(3) not null default 'BRL',
  source public.value_source not null default 'manual',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  kind public.tx_kind not null,
  amount_cents bigint not null check (amount_cents > 0),
  currency char(3) not null default 'BRL',
  occurred_on date not null default current_date,
  description text not null check (char_length(description) between 1 and 200),
  nature public.tx_nature not null default 'variable',
  scope public.tx_scope not null default 'personal',
  source public.value_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.transactions (owner_id, occurred_on desc);

create table public.investments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  asset_class text not null,
  institution text,
  invested_cents bigint not null check (invested_cents >= 0),
  current_value_cents bigint not null check (current_value_cents >= 0),
  value_updated_on date not null default current_date,
  applied_on date,
  indexer text,
  rate text,
  maturity_on date,
  liquidity text,
  source public.value_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  type text not null,
  acquired_on date,
  acquisition_cents bigint,
  current_value_cents bigint not null check (current_value_cents >= 0),
  value_updated_on date not null default current_date,
  source public.value_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.liabilities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'loan',
  balance_cents bigint not null check (balance_cents >= 0),
  monthly_payment_cents bigint,
  rate text,
  ends_on date,
  source public.value_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.net_worth_snapshots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month date not null,
  net_worth_cents bigint not null,
  source public.value_source not null default 'computed',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, month)
);

-- ============ Agenda, tarefas, metas ============
create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  kind public.event_kind not null default 'personal',
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  location text,
  notes text,
  important boolean not null default false,
  external_id text,
  source public.value_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index on public.events (owner_id, starts_at);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  horizon public.goal_horizon not null default 'annual',
  category public.goal_category not null default 'personal',
  starts_on date not null default current_date,
  deadline date,
  metric public.goal_metric not null default 'manual',
  target_cents bigint,
  current_cents bigint not null default 0,
  progress_pct numeric(5,2) not null default 0 check (progress_pct between 0 and 100),
  priority public.priority_level not null default 'medium',
  status public.goal_status not null default 'active',
  source public.value_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  due_on date,
  priority public.priority_level not null default 'medium',
  status public.task_status not null default 'todo',
  goal_id uuid references public.goals(id) on delete set null,
  completed_at timestamptz,
  source public.value_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.tasks (owner_id, status, due_on);

-- ============ Auditoria (append-only) ============
create table public.audit_log (
  id bigint generated always as identity primary key,
  owner_id uuid not null,
  actor_id uuid,
  table_name text not null,
  record_id uuid,
  action text not null,
  diff jsonb,
  at timestamptz not null default now()
);
create index on public.audit_log (owner_id, at desc);

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_id uuid;
  v_diff jsonb;
begin
  if tg_op = 'DELETE' then
    v_owner := old.owner_id; v_id := old.id; v_diff := to_jsonb(old);
  elsif tg_op = 'UPDATE' then
    v_owner := new.owner_id; v_id := new.id;
    select jsonb_object_agg(n.key, jsonb_build_object('de', o.value, 'para', n.value))
      into v_diff
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o using (key)
     where n.value is distinct from o.value and n.key <> 'updated_at';
  else
    v_owner := new.owner_id; v_id := new.id; v_diff := to_jsonb(new);
  end if;
  insert into public.audit_log (owner_id, actor_id, table_name, record_id, action, diff)
  values (v_owner, auth.uid(), tg_table_name, v_id, lower(tg_op), v_diff);
  return null;
end $$;

-- ============ Triggers, RLS e permissões ============
do $$
declare t text;
begin
  foreach t in array array['categories','accounts','transactions','investments','assets','liabilities',
                           'net_worth_snapshots','events','goals','tasks'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_row()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy owner_select on public.%I for select to authenticated using (owner_id = (select auth.uid()))', t);
    execute format('create policy owner_insert on public.%I for insert to authenticated with check (owner_id = (select auth.uid()))', t);
    execute format('create policy owner_update on public.%I for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
    execute format('create policy owner_delete on public.%I for delete to authenticated using (owner_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('create index on public.%I (owner_id)', t);
  end loop;
end $$;

create trigger set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
alter table public.profiles enable row level security;
create policy profile_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profile_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke all on public.profiles from anon;

alter table public.audit_log enable row level security;
create policy audit_select on public.audit_log for select to authenticated using (owner_id = (select auth.uid()));
revoke all on public.audit_log from anon;
revoke insert, update, delete, truncate on public.audit_log from authenticated;

-- Garante que nenhum registro aponte para conta, categoria ou meta de outro usuário
create or replace function public.check_owned_refs() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'transactions' then
    if new.account_id is not null and not exists (select 1 from public.accounts a where a.id = new.account_id and a.owner_id = new.owner_id) then
      raise exception 'Conta inválida';
    end if;
    if new.category_id is not null and not exists (select 1 from public.categories c where c.id = new.category_id and c.owner_id = new.owner_id and c.kind = new.kind) then
      raise exception 'Categoria inválida';
    end if;
  elsif tg_table_name = 'tasks' then
    if new.goal_id is not null and not exists (select 1 from public.goals g where g.id = new.goal_id and g.owner_id = new.owner_id) then
      raise exception 'Meta inválida';
    end if;
  end if;
  return new;
end $$;
create trigger check_refs before insert or update on public.transactions for each row execute function public.check_owned_refs();
create trigger check_refs before insert or update on public.tasks for each row execute function public.check_owned_refs();

-- ============ Views de indicadores (respeitam RLS do chamador) ============
create view public.v_account_balances with (security_invoker = on) as
select a.id, a.owner_id, a.name, a.type, a.institution,
       a.opening_balance_cents
       + coalesce(sum(case when t.kind = 'income' then t.amount_cents else -t.amount_cents end), 0) as balance_cents,
       coalesce(bool_or(t.source = 'demo'), false) or a.source = 'demo' as has_demo
from public.accounts a
left join public.transactions t on t.account_id = a.id
where not a.archived
group by a.id;

create view public.v_net_worth with (security_invoker = on) as
with c as (select owner_id, sum(balance_cents) v from public.v_account_balances group by owner_id),
     i as (select owner_id, sum(current_value_cents) v, sum(invested_cents) inv from public.investments group by owner_id),
     s as (select owner_id, sum(current_value_cents) v from public.assets group by owner_id),
     l as (select owner_id, sum(balance_cents) v from public.liabilities group by owner_id),
     o as (select (select auth.uid()) as owner_id)
select o.owner_id,
       coalesce(c.v,0)::bigint as cash_cents,
       coalesce(i.v,0)::bigint as investments_cents,
       coalesce(i.inv,0)::bigint as invested_cents,
       coalesce(s.v,0)::bigint as assets_cents,
       coalesce(l.v,0)::bigint as liabilities_cents,
       (coalesce(c.v,0) + coalesce(i.v,0) + coalesce(s.v,0) - coalesce(l.v,0))::bigint as net_worth_cents
from o
left join c on c.owner_id = o.owner_id
left join i on i.owner_id = o.owner_id
left join s on s.owner_id = o.owner_id
left join l on l.owner_id = o.owner_id;

create view public.v_monthly_cashflow with (security_invoker = on) as
select owner_id,
       date_trunc('month', occurred_on)::date as month,
       coalesce(sum(amount_cents) filter (where kind = 'income'),0)::bigint as income_cents,
       coalesce(sum(amount_cents) filter (where kind = 'expense'),0)::bigint as expense_cents,
       count(*) as tx_count
from public.transactions
group by owner_id, date_trunc('month', occurred_on);

grant select on public.v_account_balances, public.v_net_worth, public.v_monthly_cashflow to authenticated;
revoke all on public.v_account_balances, public.v_net_worth, public.v_monthly_cashflow from anon;

-- ============ Snapshot mensal do patrimônio ============
create or replace function public.snapshot_net_worth() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.net_worth_snapshots (owner_id, month, net_worth_cents, source)
  select (select auth.uid()), date_trunc('month', current_date)::date, n.net_worth_cents, 'computed'
  from public.v_net_worth n
  on conflict (owner_id, month) do update set net_worth_cents = excluded.net_worth_cents;
end $$;
revoke execute on function public.snapshot_net_worth() from anon, public;
grant execute on function public.snapshot_net_worth() to authenticated;

revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.audit_row() from anon, authenticated, public;
