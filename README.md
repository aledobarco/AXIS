# AXIS

**One life. One system. Total clarity.**

Sistema pessoal de gestão integrada da vida: finanças, investimentos, patrimônio, agenda, objetivos, saúde, documentos e uma camada de inteligência artificial.

## Estado atual: Fase 1 (Fundação)

| Funciona hoje | Depende de implementação |
| --- | --- |
| Cadastro, login, recuperação e troca de senha (Supabase Auth) | Autenticação em dois fatores (Fase 5) |
| Command Center com patrimônio líquido, receitas, despesas, saldo, total investido, AXIS Insights, My Day, metas, tarefas e gráficos de 12 meses, tudo calculado do banco | Personalização arrastando cards (Fase 2) |
| Lançamento rápido de receita, despesa, compromisso, tarefa e meta em qualquer tela | Importação de CSV, orçamento, parcelas, recorrências (Fase 2) |
| Financial: lançamentos por mês, categorias, contas e cartões com saldo | Comparativos CDI/IPCA e simuladores (Fase 2) |
| Investments e Assets: carteira, bens, passivos e demonstrativo do patrimônio | Health, Family, Documents (Fase 3) |
| Calendar: próximos 30 dias, conflitos de horário, tarefas, calendários conectados (Google, Outlook, iCloud) por link iCal, somente leitura, atualizados a cada 15 min | AXIS AI generativa (Fase 4) |
| Notificações: sino na barra superior com lembrete por compromisso, tarefas do dia e alertas do navegador | Push com o app fechado (Fase 5) |
| Goals: objetivos por horizonte, progresso manual, por valor ou pelo patrimônio, com ritmo esperado | Exclusão total da conta (Fase 5) |
| Settings: perfil, dados de exemplo (carregar e remover), exportação LGPD em JSON, auditoria | |

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha com a URL e a chave publicável do Supabase
npm run dev                   # http://localhost:3000
npm test                      # testes dos cálculos
```

## Banco de dados

Projeto Supabase `axis` (sa-east-1). As migrations ficam em `supabase/migrations/` e já estão aplicadas no projeto.

## Deploy na Vercel

1. Importe este repositório na Vercel.
2. Configure as variáveis `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_SITE_URL` (a URL final do app).
3. No Supabase, em Authentication > URL Configuration, defina o **Site URL** com a URL do app e adicione `https://SEU-DOMINIO/auth/confirm` em **Redirect URLs**.

## Estrutura

```
src/app/(auth)       login, cadastro, recuperação de senha
src/app/(app)        módulos autenticados (layout com sidebar e barra superior)
src/modules/<m>      ações (escrita validada com Zod) e consultas de cada módulo
src/components       design system: cards, selos de origem, gráficos, formulários
src/lib              Supabase, autenticação, formatação de dinheiro e datas
supabase/migrations  SQL versionado
docs/decisoes.md     decisões técnicas
```
