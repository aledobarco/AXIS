# AXIS: instruções para agentes

- Leia `docs/decisoes.md` antes de mudar arquitetura.
- Valores monetários sempre em centavos (inteiros). Use `src/lib/format.ts`.
- Toda tabela nova com `owner_id`, RLS (`owner_id = (select auth.uid())`), gatilhos `set_updated_at` e `audit`, e coluna `source`.
- Nunca apresente dado fictício como real: use `source = 'demo'`.
- Escritas só por Server Actions com Zod (`src/lib/actions.ts`).
- Respostas e textos da interface em português do Brasil; nunca use travessão (—).
@AGENTS.md
