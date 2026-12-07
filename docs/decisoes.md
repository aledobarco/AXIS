# AXIS | Decisões técnicas (ADRs)

Documento vivo. A arquitetura completa está no documento "AXIS | Primeira Entrega: Arquitetura e Plano".

| # | Decisão | Motivo |
| --- | --- | --- |
| ADR-01 | Monólito modular Next.js + Supabase | Um usuário por conta e carga baixa; cada módulo vive em `src/modules/<módulo>` e pode ser extraído depois. |
| ADR-02 | Server Components para leitura, Server Actions para escrita | Tipagem ponta a ponta e nenhuma chave sensível no navegador. |
| ADR-04 | RLS em 100% das tabelas privadas (`owner_id = auth.uid()`) | Defesa em profundidade: um erro na aplicação não vaza dados. Testado com dois usuários simulados. |
| ADR-05 | Valores em centavos (`bigint`) | Somas exatas, sem erro de ponto flutuante. |
| ADR-06 | Indicadores calculados por views (`v_net_worth`, `v_monthly_cashflow`, `v_account_balances`) com `security_invoker` | Uma fonte de verdade para o Command Center e, na Fase 4, para a IA. |
| ADR-07 | Coluna `source` em todo valor (`manual`, `import`, `integration`, `computed`, `demo`) | O sistema nunca mistura dado real com exemplo; dados de exemplo saem com `clear_demo()`. |
| ADR-10 | IA nunca grava sem confirmação explícita | Requisito do briefing. Entra na Fase 4. |
| ADR-11 | `cacheComponents` desligado | Toda tela depende do usuário logado; renderização dinâmica é mais simples e elimina o risco de cache cruzar dados entre sessões. |
| ADR-12 | Fase 1 usa o schema `public` (não `core`/`finance`) | A API do Supabase expõe só `public` por padrão. O schema separado `health`, com criptografia de coluna, entra na Fase 3 junto com o módulo. |
| ADR-13 | Fontes servidas pelo próprio app (`next/font/local`) | Sem chamadas a terceiros a cada acesso; build funciona offline. Geist e Instrument Serif, licença OFL. |
| ADR-14 | Auditoria append-only por gatilho (`audit_log`) | Todo insert/update/delete gravado com diff; o usuário lê, mas não altera nem apaga. |
| ADR-15 | Insights da Fase 1 por regras determinísticas | Verificáveis e sem custo. A IA generativa complementa na Fase 4. |
| ADR-16 | Calendários externos por link privado iCal, somente leitura | Funciona com Google, Outlook e iCloud sem registrar apps OAuth. Só domínios desses provedores são buscados (proteção contra SSRF). Eventos importados não entram na auditoria e o link não aparece nela. Sincronização bidirecional exigirá OAuth (futuro). |
| ADR-17 | Lembretes calculados a partir de `events.reminder_minutes` | Sem tabela de fila: a central é montada a cada página e o alerta do navegador dispara com o AXIS aberto. Push com o app fechado exigirá service worker e Web Push. |
