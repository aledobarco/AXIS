-- Índices para chaves estrangeiras (recomendação do Supabase Advisor)
create index if not exists tasks_goal_id_idx on public.tasks (goal_id);
create index if not exists transactions_account_id_idx on public.transactions (account_id);
create index if not exists transactions_category_id_idx on public.transactions (category_id);
