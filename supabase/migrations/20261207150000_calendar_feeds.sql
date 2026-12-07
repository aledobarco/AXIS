-- AXIS | Integração de calendários por link privado iCal (somente leitura)
create table public.calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  provider text not null check (provider in ('google','outlook','icloud')),
  url text not null check (url like 'https://%'),
  active boolean not null default true,
  last_synced_at timestamptz,
  last_error text,
  events_count int not null default 0,
  source public.value_source not null default 'integration',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.calendar_feeds for each row execute function public.set_updated_at();
create trigger audit after insert or update or delete on public.calendar_feeds for each row execute function public.audit_row();
alter table public.calendar_feeds enable row level security;
create policy owner_select on public.calendar_feeds for select to authenticated using (owner_id = (select auth.uid()));
create policy owner_insert on public.calendar_feeds for insert to authenticated with check (owner_id = (select auth.uid()));
create policy owner_update on public.calendar_feeds for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy owner_delete on public.calendar_feeds for delete to authenticated using (owner_id = (select auth.uid()));
revoke all on public.calendar_feeds from anon;
create index on public.calendar_feeds (owner_id);

alter table public.events add column feed_id uuid references public.calendar_feeds(id) on delete cascade;
create index events_feed_id_idx on public.events (feed_id);

-- Eventos importados não poluem a auditoria a cada sincronização (a origem é o calendário externo).
create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_id uuid;
  v_diff jsonb;
begin
  if tg_table_name = 'events' and coalesce(to_jsonb(new)->>'source', to_jsonb(old)->>'source') = 'integration' then
    return null;
  end if;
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
  if tg_table_name = 'calendar_feeds' then
    v_diff := v_diff - 'url';
  end if;
  insert into public.audit_log (owner_id, actor_id, table_name, record_id, action, diff)
  values (v_owner, auth.uid(), tg_table_name, v_id, lower(tg_op), v_diff);
  return null;
end $$;
revoke execute on function public.audit_row() from anon, authenticated, public;

-- Substitui, numa única transação, os eventos de um calendário conectado.
create or replace function public.replace_feed_events(p_feed_id uuid, p_events jsonb, p_error text default null)
returns int
language plpgsql security invoker set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  n int := 0;
begin
  if uid is null then raise exception 'Não autenticado'; end if;
  if not exists (select 1 from public.calendar_feeds f where f.id = p_feed_id and f.owner_id = uid) then
    raise exception 'Calendário inválido';
  end if;
  if p_error is null then
    delete from public.events where feed_id = p_feed_id and owner_id = uid;
    insert into public.events (owner_id, feed_id, external_id, title, kind, starts_at, ends_at, all_day, location, important, source)
    select uid, p_feed_id, e->>'uid', left(coalesce(nullif(e->>'title',''), 'Sem título'), 160), 'personal',
           (e->>'starts_at')::timestamptz,
           case when (e->>'ends_at')::timestamptz >= (e->>'starts_at')::timestamptz then (e->>'ends_at')::timestamptz end,
           coalesce((e->>'all_day')::boolean, false), nullif(left(e->>'location', 160), ''), false, 'integration'
    from jsonb_array_elements(p_events) e;
    get diagnostics n = row_count;
  end if;
  update public.calendar_feeds
     set last_synced_at = now(),
         last_error = p_error,
         events_count = case when p_error is null then n else events_count end
   where id = p_feed_id;
  return n;
end $$;
revoke execute on function public.replace_feed_events(uuid, jsonb, text) from anon, public;
grant execute on function public.replace_feed_events(uuid, jsonb, text) to authenticated;

-- Lembrete por compromisso (minutos de antecedência). Padrão: 60 min; eventos importados usam o padrão.
alter table public.events add column reminder_minutes int not null default 60 check (reminder_minutes between 0 and 10080);
