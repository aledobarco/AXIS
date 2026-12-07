import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getCommandCenter } from "@/modules/overview/queries";
import { PACE_LABEL } from "@/modules/goals/progress";
import { formatMoney, formatTime, greeting, formatDate } from "@/lib/format";
import { CashflowChart, NetWorthChart } from "@/components/charts";
import { CardHeader, Delta, EmptyState, ProgressBar, SEVERITY_COLOR, SourceBadge } from "@/components/ui";
import { TaskCheckbox } from "@/app/(app)/calendar/task-checkbox";
import { DemoLoader } from "@/app/(app)/overview/demo-loader";

export const metadata: Metadata = { title: "Command Center" };

const pctChange = (now: number, before: number) => (before > 0 ? ((now - before) / before) * 100 : null);

export default async function OverviewPage() {
  const user = await requireUser();
  const cc = await getCommandCenter();
  const firstName = user.name?.split(" ")[0];
  const isEmpty = !cc.hasPatrimony && !cc.hasCashflow && cc.goals.length === 0 && cc.openTasks.length === 0 && cc.upcomingCount === 0;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label !text-gold">Command Center</div>
          <h1 className="mt-1.5 font-serif text-[40px] md:text-[44px] leading-[1.1]">
            {greeting()}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
        </div>
      </div>

      {isEmpty && (
        <section className="card" aria-labelledby="start">
          <CardHeader id="start" title="Para o AXIS ganhar clareza" />
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            <li><Link className="text-gold-light hover:text-gold" href="/financial">1. Cadastre suas contas</Link><p className="text-ink-3 text-[13px] mt-1">Corrente, poupança e cartões, com saldo inicial.</p></li>
            <li><Link className="text-gold-light hover:text-gold" href="/financial">2. Lance receitas e despesas</Link><p className="text-ink-3 text-[13px] mt-1">Use o botão Lançar no topo de qualquer tela.</p></li>
            <li><Link className="text-gold-light hover:text-gold" href="/investments">3. Registre investimentos e bens</Link><p className="text-ink-3 text-[13px] mt-1">Eles formam seu patrimônio líquido.</p></li>
            <li><Link className="text-gold-light hover:text-gold" href="/goals">4. Defina seus objetivos</Link><p className="text-ink-3 text-[13px] mt-1">Curto, médio e longo prazo.</p></li>
          </ol>
          <div className="mt-5 pt-5 border-t border-line flex flex-wrap items-center gap-3">
            <p className="text-[13px] text-ink-3 flex-1 min-w-[240px]">
              Quer ver o sistema funcionando antes? Carregue dados de exemplo. Eles ficam marcados e saem com um clique.
            </p>
            <DemoLoader />
          </div>
        </section>
      )}

      <div className="grid grid-cols-12 gap-4">
        {/* Patrimônio líquido */}
        <section className="card col-span-12 xl:col-span-6" aria-labelledby="nw">
          <CardHeader id="nw" title="Patrimônio líquido" right={<SourceBadge source={cc.hasDemo ? "demo" : "computed"} />} />
          {cc.hasPatrimony ? (
            <>
              <div className="sensitive mt-3 font-serif text-[44px] md:text-[52px] leading-none text-gold">
                {formatMoney(Number(cc.netWorth.net_worth_cents), { decimals: false })}
              </div>
              <div className="mt-2">
                {cc.nwChangePct !== null ? (
                  <Delta value={cc.nwChangePct} suffix={`desde ${cc.nwSeries[0]?.label}`} />
                ) : (
                  <span className="text-xs text-ink-3">O histórico se forma a cada mês registrado</span>
                )}
              </div>
              {cc.nwSeries.length > 1 && (
                <div className="mt-4">
                  <NetWorthChart data={cc.nwSeries} />
                </div>
              )}
              <div className="sensitive num mt-4 flex flex-wrap justify-between gap-2 text-xs text-ink-2">
                <span>Ativos {formatMoney(Number(cc.netWorth.cash_cents) + Number(cc.netWorth.investments_cents) + Number(cc.netWorth.assets_cents), { decimals: false })}</span>
                <span>Passivos {formatMoney(Number(cc.netWorth.liabilities_cents), { decimals: false })}</span>
              </div>
            </>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="Seu patrimônio ainda não tem dados."
                text="Cadastre contas, investimentos, bens e dívidas. O AXIS soma tudo automaticamente."
                href="/assets"
                cta="Cadastrar patrimônio"
              />
            </div>
          )}
        </section>

        {/* Indicadores do mês */}
        <section aria-label="Indicadores do mês" className="col-span-12 xl:col-span-6 grid grid-cols-2 gap-4">
          <div className="card">
            <div className="label">Receitas do mês</div>
            <div className="sensitive num mt-3 text-[22px] md:text-[26px]">{formatMoney(cc.month.income, { decimals: false })}</div>
            <div className="mt-1.5"><Delta value={pctChange(cc.month.income, cc.month.prevIncome)} suffix="vs mês anterior" /></div>
          </div>
          <div className="card">
            <div className="label">Despesas do mês</div>
            <div className="sensitive num mt-3 text-[22px] md:text-[26px]">{formatMoney(cc.month.expense, { decimals: false })}</div>
            <div className="mt-1.5"><Delta value={pctChange(cc.month.expense, cc.month.prevExpense)} invert suffix="vs mês anterior" /></div>
          </div>
          <div className="card">
            <div className="label">Saldo do mês</div>
            <div className={`sensitive num mt-3 text-[22px] md:text-[26px] ${cc.month.balance >= 0 ? "text-gold" : "text-negative"}`}>
              {formatMoney(cc.month.balance, { decimals: false })}
            </div>
            <div className="mt-1.5 text-xs text-ink-3">Receitas menos despesas</div>
          </div>
          <div className="card">
            <div className="label">Total investido</div>
            <div className="sensitive num mt-3 text-[22px] md:text-[26px]">{formatMoney(Number(cc.netWorth.investments_cents), { decimals: false })}</div>
            <div className="mt-1.5">
              {Number(cc.netWorth.invested_cents) > 0 ? (
                <Delta
                  value={((Number(cc.netWorth.investments_cents) - Number(cc.netWorth.invested_cents)) / Number(cc.netWorth.invested_cents)) * 100}
                  suffix="de rentabilidade acumulada"
                />
              ) : (
                <Link href="/investments" className="text-xs text-gold-light">Cadastrar investimento</Link>
              )}
            </div>
          </div>
        </section>

        {/* AXIS Insights */}
        <section className="card col-span-12 lg:col-span-8 !border-[#3a3326]" aria-labelledby="ins">
          <CardHeader
            id="ins"
            title="AXIS Insights"
            right={<span className="text-xs text-ink-3">Regras automáticas sobre seus dados</span>}
          />
          {cc.insights.length > 0 ? (
            <ul className="mt-3">
              {cc.insights.map((i, idx) => (
                <li key={idx} className="flex items-baseline gap-3.5 py-3.5 border-b border-line last:border-0">
                  <span className={`size-2 shrink-0 rounded-full ${SEVERITY_COLOR[i.severity]}`} aria-hidden="true" />
                  <span className="flex-1 text-sm leading-relaxed">{i.text}</span>
                  <Link href={i.href} className="text-xs text-gold-light hover:text-gold whitespace-nowrap">{i.cta}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ink-3">Nenhum alerta no momento. Os insights aparecem conforme você registra dados.</p>
          )}
        </section>

        {/* MY DAY */}
        <section className="card col-span-12 sm:col-span-6 lg:col-span-4" aria-labelledby="myday">
          <CardHeader id="myday" title="My Day" right={<span className="text-xs text-ink-3">{cc.todayEvents.length + cc.todayTasks.length} itens hoje</span>} />
          {cc.todayEvents.length + cc.todayTasks.length > 0 ? (
            <ol className="mt-4 flex flex-col gap-4">
              {cc.todayEvents.map((e) => (
                <li key={e.id} className="flex gap-3.5">
                  <span className="num w-11 text-[13px] text-gold">{e.all_day ? "Dia" : formatTime(e.starts_at)}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm truncate">{e.title}</span>
                    <span className="text-xs text-ink-3">{e.location ?? (e.important ? "Importante" : "Compromisso")}</span>
                  </span>
                </li>
              ))}
              {cc.todayTasks.map((t) => (
                <li key={t.id} className="flex gap-3.5">
                  <span className={`num w-11 text-[13px] ${t.due_on! < cc.today ? "text-negative" : "text-ink-2"}`}>
                    {t.due_on! < cc.today ? "Atras." : "Hoje"}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm truncate">{t.title}</span>
                    <span className="text-xs text-ink-3">Tarefa</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-ink-3">Nada agendado para hoje.</p>
          )}
          <Link href="/calendar" className="mt-5 inline-block text-xs text-gold-light hover:text-gold">
            {cc.upcomingCount} compromisso{cc.upcomingCount === 1 ? "" : "s"} nos próximos 7 dias
          </Link>
        </section>

        {/* Metas */}
        <section className="card col-span-12 sm:col-span-6 lg:col-span-4" aria-labelledby="goals">
          <CardHeader id="goals" title="Metas em andamento" />
          {cc.goals.length > 0 ? (
            <div className="mt-4 flex flex-col gap-5">
              {cc.goals.map((g) => (
                <div key={g.id}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate">{g.name}</span>
                    <span className={`num ${g.pace === "behind" ? "text-negative" : "text-gold"}`}>{g.pct.toFixed(0)}%</span>
                  </div>
                  <div className="mt-2"><ProgressBar pct={g.pct} tone={g.pace === "behind" ? "negative" : "gold"} /></div>
                  <div className="mt-1.5 text-xs text-ink-3">
                    {PACE_LABEL[g.pace]}
                    {g.deadline ? ` · prazo ${formatDate(g.deadline)}` : ""}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4"><EmptyState title="Nenhuma meta ativa." href="/goals" cta="Criar objetivo" /></div>
          )}
        </section>

        {/* Tarefas */}
        <section className="card col-span-12 sm:col-span-6 lg:col-span-4" aria-labelledby="tasks">
          <CardHeader id="tasks" title="Tarefas pendentes" right={cc.overdueCount > 0 ? <span className="text-xs text-negative">{cc.overdueCount} atrasada{cc.overdueCount > 1 ? "s" : ""}</span> : undefined} />
          {cc.openTasks.length > 0 ? (
            <ul className="mt-4 flex flex-col gap-3">
              {cc.openTasks.map((t) => (
                <li key={t.id}>
                  <TaskCheckbox task={t} today={cc.today} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ink-3">Nenhuma tarefa pendente.</p>
          )}
        </section>

        {/* Saúde */}
        <section className="card col-span-12 sm:col-span-6 lg:col-span-4" aria-labelledby="health">
          <CardHeader id="health" title="Saúde" />
          <div className="mt-4">
            <EmptyState
              title="O módulo Health chega na Fase 3."
              text="Peso, medidas, sono, exames e consultas, com proteção reforçada. O AXIS só organiza registros, não faz diagnósticos."
            />
          </div>
        </section>

        {/* Receitas x despesas */}
        <section className="card col-span-12 lg:col-span-8" aria-labelledby="cf">
          <CardHeader
            id="cf"
            title="Receitas x despesas · 12 meses"
            right={
              <div className="flex gap-4 text-xs text-ink-2">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-gold" />Receitas</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-ink-3" />Despesas</span>
              </div>
            }
          />
          {cc.hasCashflow ? (
            <div className="mt-5"><CashflowChart data={cc.cashflow} /></div>
          ) : (
            <div className="mt-4"><EmptyState title="Sem lançamentos ainda." text="Registre receitas e despesas para ver a evolução mensal." href="/financial" cta="Abrir Financial" /></div>
          )}
        </section>

        {/* Objetivos do ano */}
        <section className="card col-span-12 lg:col-span-4" aria-labelledby="annual">
          <CardHeader id="annual" title="Objetivos de curto prazo" />
          {cc.annual.length > 0 ? (
            <>
              <div className="mt-3 font-serif text-[52px] leading-none text-gold">
                {(cc.annual.reduce((s, g) => s + g.pct, 0) / cc.annual.length).toFixed(0)}%
              </div>
              <div className="mt-1.5 text-[13px] text-ink-2">progresso médio dos objetivos anuais e de 90 dias</div>
              <div className="mt-4 flex flex-col gap-2 text-[13px]">
                <div className="flex justify-between"><span>No ritmo ou adiantados</span><span className="num">{cc.annual.filter((g) => g.pace === "on_track" || g.pace === "ahead").length}</span></div>
                <div className="flex justify-between"><span className="text-negative">Atrasados</span><span className="num">{cc.annual.filter((g) => g.pace === "behind").length}</span></div>
                <div className="flex justify-between"><span>Sem prazo</span><span className="num">{cc.annual.filter((g) => g.pace === "no_deadline").length}</span></div>
              </div>
            </>
          ) : (
            <div className="mt-4"><EmptyState title="Nenhum objetivo anual ou de 90 dias." href="/goals" cta="Planejar objetivos" /></div>
          )}
        </section>
      </div>
    </>
  );
}
