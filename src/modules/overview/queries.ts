import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDaysISO, monthStartISO, todayISO, monthLabel, formatMoney, formatPct } from "@/lib/format";
import { goalProgress, type GoalRow } from "@/modules/goals/progress";

export type Insight = {
  severity: "positive" | "warning" | "negative" | "info";
  text: string;
  href: string;
  cta: string;
};

export type EventRow = {
  id: string;
  title: string;
  kind: string;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  location: string | null;
  important: boolean;
  source: string;
};

export type TaskRow = {
  id: string;
  title: string;
  due_on: string | null;
  priority: string;
  status: string;
  source: string;
};

export async function getCommandCenter() {
  const supabase = await createClient();
  const today = todayISO();
  const thisMonth = monthStartISO(today);
  const prevMonth = monthStartISO(today, -1);
  const yearAgo = monthStartISO(today, -11);
  const prevMonthSameDay = addDaysISO(prevMonth, Number(today.slice(8, 10)) - 1);
  const in7 = addDaysISO(today, 8);

  const [nw, flow, snaps, events, tasks, goals, demo, monthTx] = await Promise.all([
    supabase.from("v_net_worth").select("*").maybeSingle(),
    supabase.from("v_monthly_cashflow").select("month,income_cents,expense_cents").gte("month", yearAgo).order("month"),
    supabase.from("net_worth_snapshots").select("month,net_worth_cents,source").gte("month", yearAgo).order("month"),
    supabase
      .from("events")
      .select("id,title,kind,starts_at,ends_at,all_day,location,important,source")
      .gte("starts_at", `${today}T03:00:00Z`)
      .lt("starts_at", `${in7}T03:00:00Z`)
      .order("starts_at"),
    supabase
      .from("tasks")
      .select("id,title,due_on,priority,status,source")
      .in("status", ["todo", "doing"])
      .order("due_on", { ascending: true, nullsFirst: false })
      .limit(50),
    supabase.from("goals").select("*").in("status", ["active", "planned"]).order("deadline", { ascending: true, nullsFirst: false }),
    supabase.from("accounts").select("id", { count: "exact", head: true }).eq("source", "demo"),
    supabase
      .from("transactions")
      .select("kind,amount_cents,occurred_on,categories(name)")
      .eq("kind", "expense")
      .gte("occurred_on", prevMonth),
  ]);

  const netWorth = nw.data ?? {
    net_worth_cents: 0, cash_cents: 0, investments_cents: 0, invested_cents: 0, assets_cents: 0, liabilities_cents: 0,
  };
  const hasPatrimony =
    netWorth.cash_cents !== 0 || netWorth.investments_cents !== 0 || netWorth.assets_cents !== 0 || netWorth.liabilities_cents !== 0;

  // Série de 12 meses do fluxo de caixa, com meses vazios preenchidos com zero.
  const flowByMonth = new Map((flow.data ?? []).map((r) => [r.month as string, r]));
  const cashflow = Array.from({ length: 12 }, (_, i) => {
    const m = monthStartISO(today, i - 11);
    const r = flowByMonth.get(m);
    return {
      month: m,
      label: monthLabel(m),
      income: (r?.income_cents ?? 0) / 100,
      expense: (r?.expense_cents ?? 0) / 100,
    };
  });
  const cur = flowByMonth.get(thisMonth);
  const prev = flowByMonth.get(prevMonth);
  const income = Number(cur?.income_cents ?? 0);
  const expense = Number(cur?.expense_cents ?? 0);

  // Série de patrimônio: snapshots dos meses anteriores + valor calculado agora.
  const series = (snaps.data ?? [])
    .filter((s) => s.month !== thisMonth)
    .map((s) => ({ month: s.month as string, label: monthLabel(s.month as string), value: Number(s.net_worth_cents) / 100 }));
  if (hasPatrimony) series.push({ month: thisMonth, label: monthLabel(thisMonth), value: Number(netWorth.net_worth_cents) / 100 });
  const firstPoint = series[0];
  const nwChangePct =
    firstPoint && series.length > 1 && firstPoint.value > 0
      ? ((Number(netWorth.net_worth_cents) / 100 - firstPoint.value) / firstPoint.value) * 100
      : null;

  const goalList = ((goals.data ?? []) as GoalRow[]).map((g) => ({
    ...g,
    ...goalProgress(g, Number(netWorth.net_worth_cents), today),
  }));
  const annual = goalList.filter((g) => g.horizon === "annual" || g.horizon === "90d");

  const openTasks = (tasks.data ?? []) as TaskRow[];
  const overdue = openTasks.filter((t) => t.due_on && t.due_on < today);
  const eventList = (events.data ?? []) as EventRow[];
  const todayEnd = `${addDaysISO(today, 1)}T03:00:00Z`;
  const todayEvents = eventList.filter((e) => e.starts_at < todayEnd);
  const todayTasks = openTasks.filter((t) => t.due_on && t.due_on <= today);

  // ===== AXIS Insights (Fase 1: regras determinísticas e verificáveis) =====
  const insights: Insight[] = [];

  const mtdByCat = new Map<string, { now: number; before: number }>();
  let mtdNow = 0;
  let mtdBefore = 0;
  for (const t of monthTx.data ?? []) {
    const cat = (t.categories as unknown as { name: string } | null)?.name ?? "Sem categoria";
    const entry = mtdByCat.get(cat) ?? { now: 0, before: 0 };
    if (t.occurred_on >= thisMonth) {
      entry.now += Number(t.amount_cents);
      mtdNow += Number(t.amount_cents);
    } else if (t.occurred_on <= prevMonthSameDay) {
      entry.before += Number(t.amount_cents);
      mtdBefore += Number(t.amount_cents);
    }
    mtdByCat.set(cat, entry);
  }
  if (mtdBefore > 0 && mtdNow > 0) {
    const diff = ((mtdNow - mtdBefore) / mtdBefore) * 100;
    if (Math.abs(diff) >= 5) {
      const top = [...mtdByCat.entries()].sort((a, b) => b[1].now - b[1].before - (a[1].now - a[1].before))[0];
      insights.push({
        severity: diff > 0 ? "warning" : "positive",
        text:
          diff > 0
            ? `Você gastou ${formatPct(diff, 0)} a mais neste mês do que no mesmo período do mês anterior${top && top[1].now > top[1].before ? `, puxado pela categoria ${top[0]}` : ""}.`
            : `Suas despesas estão ${formatPct(Math.abs(diff), 0).replace("+", "")} abaixo do mesmo período do mês anterior.`,
        href: "/financial",
        cta: "Ver dados",
      });
    }
  }
  if (nwChangePct !== null && Math.abs(nwChangePct) >= 0.5) {
    insights.push({
      severity: nwChangePct >= 0 ? "positive" : "negative",
      text: `Seu patrimônio ${nwChangePct >= 0 ? "evoluiu" : "recuou"} ${formatPct(Math.abs(nwChangePct)).replace("+", "")} desde ${firstPoint.label}, chegando a ${formatMoney(Number(netWorth.net_worth_cents), { decimals: false })}.`,
      href: "/assets",
      cta: "Ver patrimônio",
    });
  }
  const behind = goalList.filter((g) => g.pace === "behind");
  for (const g of behind.slice(0, 2)) {
    insights.push({
      severity: "negative",
      text: `A meta ${g.name} está fora do cronograma: ${g.pct.toFixed(0)}% concluída, o esperado para hoje seria ${g.expectedPct?.toFixed(0)}%.`,
      href: "/goals",
      cta: "Ver meta",
    });
  }
  const important = eventList.filter((e) => e.important);
  if (important.length > 0) {
    insights.push({
      severity: "info",
      text: `Existe${important.length > 1 ? "m" : ""} ${important.length} compromisso${important.length > 1 ? "s" : ""} importante${important.length > 1 ? "s" : ""} nos próximos sete dias.`,
      href: "/calendar",
      cta: "Ver agenda",
    });
  }
  if (overdue.length > 0) {
    insights.push({
      severity: "warning",
      text: `${overdue.length} tarefa${overdue.length > 1 ? "s estão" : " está"} atrasada${overdue.length > 1 ? "s" : ""}.`,
      href: "/calendar",
      cta: "Ver tarefas",
    });
  }
  if (prev && cur && Number(cur.income_cents) > 0 && Number(prev.income_cents) > 0) {
    const d = ((Number(cur.income_cents) - Number(prev.income_cents)) / Number(prev.income_cents)) * 100;
    if (d >= 10) insights.push({ severity: "positive", text: `Suas receitas do mês já superam as do mês anterior em ${formatPct(d, 0)}.`, href: "/financial", cta: "Ver dados" });
  }

  const order = { negative: 0, warning: 1, info: 2, positive: 3 } as const;
  insights.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    today,
    hasDemo: (demo.count ?? 0) > 0,
    netWorth,
    hasPatrimony,
    nwSeries: series,
    nwChangePct,
    month: {
      income,
      expense,
      balance: income - expense,
      prevIncome: Number(prev?.income_cents ?? 0),
      prevExpense: Number(prev?.expense_cents ?? 0),
      hasData: Boolean(cur) || Boolean(prev),
    },
    cashflow,
    hasCashflow: (flow.data ?? []).length > 0,
    insights: insights.slice(0, 5),
    todayEvents,
    upcomingCount: eventList.length,
    todayTasks,
    openTasks: openTasks.slice(0, 6),
    overdueCount: overdue.length,
    goals: goalList.slice(0, 3),
    annual,
  };
}
