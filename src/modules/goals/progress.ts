export type GoalRow = {
  id: string;
  name: string;
  description: string | null;
  horizon: "90d" | "annual" | "5y" | "life";
  category: string;
  starts_on: string;
  deadline: string | null;
  metric: "manual" | "net_worth" | "amount";
  target_cents: number | null;
  current_cents: number;
  progress_pct: number;
  priority: string;
  status: string;
  source: string;
};

const DAY = 86_400_000;

/**
 * Progresso real da meta e ritmo esperado.
 * - manual: percentual informado
 * - amount: valor atual / alvo
 * - net_worth: patrimônio líquido atual / alvo (acompanha automaticamente)
 * Ritmo esperado = tempo decorrido / prazo total (linear).
 */
export function goalProgress(g: GoalRow, netWorthCents: number, todayISO: string) {
  let pct = Number(g.progress_pct);
  let currentCents: number | null = null;
  if (g.metric === "amount" && g.target_cents) {
    currentCents = Number(g.current_cents);
    pct = (currentCents / Number(g.target_cents)) * 100;
  } else if (g.metric === "net_worth" && g.target_cents) {
    currentCents = netWorthCents;
    pct = (netWorthCents / Number(g.target_cents)) * 100;
  }
  pct = Math.max(0, Math.min(100, pct));

  let expectedPct: number | null = null;
  let pace: "ahead" | "on_track" | "behind" | "no_deadline" | "done" = "no_deadline";
  if (g.status === "done" || pct >= 100) pace = "done";
  else if (g.deadline && g.metric !== "net_worth") {
    const start = Date.parse(g.starts_on);
    const end = Date.parse(g.deadline);
    const now = Date.parse(todayISO);
    expectedPct = end > start ? Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100)) : 100;
    pace = pct + 10 < expectedPct ? "behind" : pct > expectedPct + 10 ? "ahead" : "on_track";
  } else if (g.deadline) {
    pace = "on_track";
  }
  const daysLeft = g.deadline ? Math.ceil((Date.parse(g.deadline) - Date.parse(todayISO)) / DAY) : null;
  return { pct, currentCents, expectedPct, pace, daysLeft };
}

export const PACE_LABEL = {
  ahead: "Adiantada",
  on_track: "No ritmo",
  behind: "Atrasada",
  no_deadline: "Sem prazo",
  done: "Concluída",
} as const;

export const HORIZON_LABEL = { "90d": "90 dias", annual: "Anual", "5y": "5 anos", life: "Projeto de vida" } as const;
export const CATEGORY_LABEL: Record<string, string> = {
  financial: "Financeiro",
  professional: "Profissional",
  family: "Família",
  personal: "Pessoal",
  health: "Saúde",
};
