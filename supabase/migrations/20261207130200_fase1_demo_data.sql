-- AXIS | Dados de exemplo opcionais. Tudo com source = 'demo', removível por clear_demo().
create or replace function public.seed_demo() returns void
language plpgsql security invoker set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  acc uuid;
  m int;
  d date;
  cat_sal uuid; cat_com uuid; cat_mor uuid; cat_ali uuid; cat_tra uuid; cat_laz uuid; cat_ass uuid;
  g_res uuid;
begin
  if uid is null then raise exception 'Não autenticado'; end if;
  if exists (select 1 from public.accounts where owner_id = uid and source = 'demo') then
    raise exception 'Os dados de exemplo já estão carregados';
  end if;

  select id into cat_sal from public.categories where owner_id = uid and kind = 'income' and name = 'Salário';
  select id into cat_com from public.categories where owner_id = uid and kind = 'income' and name = 'Comissões';
  select id into cat_mor from public.categories where owner_id = uid and kind = 'expense' and name = 'Moradia';
  select id into cat_ali from public.categories where owner_id = uid and kind = 'expense' and name = 'Alimentação';
  select id into cat_tra from public.categories where owner_id = uid and kind = 'expense' and name = 'Transporte';
  select id into cat_laz from public.categories where owner_id = uid and kind = 'expense' and name = 'Lazer e viagens';
  select id into cat_ass from public.categories where owner_id = uid and kind = 'expense' and name = 'Assinaturas';

  insert into public.accounts (owner_id, name, institution, type, opening_balance_cents, source)
  values (uid, 'Conta corrente (exemplo)', 'Banco Exemplo', 'checking', 3500000, 'demo')
  returning id into acc;

  for m in 0..11 loop
    d := (date_trunc('month', current_date) - make_interval(months => 11 - m))::date;
    insert into public.transactions (owner_id, account_id, category_id, kind, amount_cents, occurred_on, description, nature, scope, source) values
      (uid, acc, cat_sal, 'income', 3200000, d + 4, 'Salário (exemplo)', 'fixed', 'professional', 'demo'),
      (uid, acc, cat_com, 'income', 600000 + ((m * 7919) % 9) * 150000, d + 14, 'Comissão (exemplo)', 'variable', 'professional', 'demo'),
      (uid, acc, cat_mor, 'expense', 1450000 + (case when m = 11 then 280000 else 0 end), least(d + 9, current_date), 'Moradia (exemplo)', 'fixed', 'personal', 'demo'),
      (uid, acc, cat_ali, 'expense', 520000 + ((m * 31) % 5) * 40000, least(d + 15, current_date), 'Mercado e restaurantes (exemplo)', 'variable', 'family', 'demo'),
      (uid, acc, cat_tra, 'expense', 180000 + ((m * 13) % 4) * 25000, least(d + 18, current_date), 'Transporte (exemplo)', 'variable', 'personal', 'demo'),
      (uid, acc, cat_laz, 'expense', 250000 + ((m * 17) % 6) * 90000, least(d + 21, current_date), 'Lazer (exemplo)', 'variable', 'family', 'demo'),
      (uid, acc, cat_ass, 'expense', 32000, least(d + 2, current_date), 'Assinaturas (exemplo)', 'fixed', 'personal', 'demo');
  end loop;

  insert into public.investments (owner_id, name, asset_class, institution, invested_cents, current_value_cents, applied_on, indexer, rate, maturity_on, liquidity, source) values
    (uid, 'CDB (exemplo)', 'CDB', 'Banco Exemplo', 15000000, 16620000, current_date - 400, 'CDI', '105% do CDI', current_date + 700, 'No vencimento', 'demo'),
    (uid, 'Tesouro IPCA+ (exemplo)', 'Tesouro Direto', 'Tesouro Nacional', 12000000, 12880000, current_date - 300, 'IPCA', 'IPCA + 6,5%', current_date + 3000, 'D+1', 'demo'),
    (uid, 'Fundo imobiliário (exemplo)', 'Fundos imobiliários', 'Corretora Exemplo', 8000000, 8350000, current_date - 200, null, null, null, 'D+2', 'demo');

  insert into public.assets (owner_id, name, type, acquired_on, acquisition_cents, current_value_cents, source) values
    (uid, 'Apartamento (exemplo)', 'Imóvel', current_date - 900, 72000000, 85000000, 'demo'),
    (uid, 'Carro (exemplo)', 'Veículo', current_date - 700, 14000000, 11000000, 'demo');

  insert into public.liabilities (owner_id, name, type, balance_cents, monthly_payment_cents, rate, ends_on, source) values
    (uid, 'Financiamento imobiliário (exemplo)', 'Financiamento', 26370000, 420000, '9,8% a.a.', current_date + 5000, 'demo');

  insert into public.events (owner_id, title, kind, starts_at, ends_at, location, important, source) values
    (uid, 'Revisão do pipeline (exemplo)', 'professional', ((current_date + time '08:30') at time zone 'America/Sao_Paulo'), ((current_date + time '09:15') at time zone 'America/Sao_Paulo'), null, true, 'demo'),
    (uid, 'Almoço com cliente (exemplo)', 'meeting', ((current_date + time '12:30') at time zone 'America/Sao_Paulo'), ((current_date + time '14:00') at time zone 'America/Sao_Paulo'), 'Pinheiros', false, 'demo'),
    (uid, 'Treino (exemplo)', 'personal', ((current_date + time '18:30') at time zone 'America/Sao_Paulo'), ((current_date + time '19:30') at time zone 'America/Sao_Paulo'), null, false, 'demo'),
    (uid, 'Consulta de rotina (exemplo)', 'appointment', ((current_date + 2 + time '10:00') at time zone 'America/Sao_Paulo'), ((current_date + 2 + time '11:00') at time zone 'America/Sao_Paulo'), null, true, 'demo'),
    (uid, 'Jantar em família (exemplo)', 'family', ((current_date + 4 + time '20:00') at time zone 'America/Sao_Paulo'), ((current_date + 4 + time '22:00') at time zone 'America/Sao_Paulo'), null, true, 'demo');

  insert into public.goals (owner_id, name, horizon, category, starts_on, deadline, metric, target_cents, current_cents, priority, status, source)
  values (uid, 'Reserva de emergência (exemplo)', 'annual', 'financial', current_date - 240, current_date + 180, 'amount', 12000000, 5200000, 'high', 'active', 'demo')
  returning id into g_res;
  insert into public.goals (owner_id, name, horizon, category, starts_on, deadline, metric, progress_pct, priority, status, source) values
    (uid, 'Viagem de fim de ano (exemplo)', '90d', 'family', current_date - 60, current_date + 20, 'manual', 82, 'medium', 'active', 'demo'),
    (uid, 'Concluir curso de inglês (exemplo)', 'annual', 'professional', current_date - 300, current_date + 60, 'manual', 70, 'medium', 'active', 'demo');
  insert into public.goals (owner_id, name, horizon, category, starts_on, deadline, metric, target_cents, priority, status, source) values
    (uid, 'Patrimônio de R$ 2 milhões (exemplo)', '5y', 'financial', current_date - 30, current_date + 1800, 'net_worth', 200000000, 'high', 'active', 'demo');

  insert into public.tasks (owner_id, title, due_on, priority, status, goal_id, source) values
    (uid, 'Enviar proposta revisada (exemplo)', current_date - 2, 'high', 'todo', null, 'demo'),
    (uid, 'Atualizar planilha de KPIs (exemplo)', current_date, 'medium', 'todo', null, 'demo'),
    (uid, 'Transferir aporte para a reserva (exemplo)', current_date + 5, 'high', 'todo', g_res, 'demo'),
    (uid, 'Renovar seguro do carro (exemplo)', current_date + 11, 'low', 'todo', null, 'demo');

  insert into public.net_worth_snapshots (owner_id, month, net_worth_cents, source)
  select uid, (date_trunc('month', current_date) - make_interval(months => 11 - gs.k))::date,
         98000000 + gs.k * 1500000 + ((gs.k * 37) % 5) * 300000, 'demo'
  from generate_series(0, 10) as gs(k)
  on conflict (owner_id, month) do nothing;
end $$;

create or replace function public.clear_demo() returns void
language plpgsql security invoker set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Não autenticado'; end if;
  delete from public.tasks where owner_id = uid and source = 'demo';
  delete from public.goals where owner_id = uid and source = 'demo';
  delete from public.events where owner_id = uid and source = 'demo';
  delete from public.transactions where owner_id = uid and source = 'demo';
  delete from public.accounts where owner_id = uid and source = 'demo';
  delete from public.investments where owner_id = uid and source = 'demo';
  delete from public.assets where owner_id = uid and source = 'demo';
  delete from public.liabilities where owner_id = uid and source = 'demo';
  delete from public.net_worth_snapshots where owner_id = uid and source = 'demo';
end $$;

revoke execute on function public.seed_demo(), public.clear_demo() from anon, public;
grant execute on function public.seed_demo(), public.clear_demo() to authenticated;
