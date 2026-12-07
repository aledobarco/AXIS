import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMoney, todayISO } from "@/lib/format";
import { CardHeader, EmptyState, PageHeader, ProgressBar, SourceBadge } from "@/components/ui";
import { ActionForm, F } from "@/components/action-form";
import { GoalFields } from "@/components/quick-add";
import { DeleteButton } from "@/components/delete-button";
import { createGoal, deleteGoal, setGoalStatus, updateGoalProgress } from "@/modules/goals/actions";
import { CATEGORY_LABEL, goalProgress, HORIZON_LABEL, PACE_LABEL, type GoalRow } from "@/modules/goals/progress";

export const metadata: Metadata = { title: "Goals" };

const ORDER = ["90d", "annual", "5y", "life"] as const;

export default async function GoalsPage() {
  await requireUser();
  const today = todayISO();
  const supabase = await createClient();
  const [goals, nw] = await Promise.all([
    supabase.from("goals").select("*").neq("status", "cancelled").order("deadline", { nullsFirst: false }),
    supabase.from("v_net_worth").select("net_worth_cents").maybeSingle(),
  ]);
  const netWorth = Number(nw.data?.net_worth_cents ?? 0);
  const list = ((goals.data ?? []) as GoalRow[]).map((g) => ({ ...g, ...goalProgress(g, netWorth, today) }));

  return (
    <>
      <PageHeader eyebrow="Goals & Future Planning" title="Objetivos" />
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-4">
          {list.length === 0 && (
            <div className="card"><EmptyState title="Nenhum objetivo cadastrado." text="Comece pelo que importa nos próximos 90 dias e no ano." /></div>
          )}
          {ORDER.map((h) => {
            const items = list.filter((g) => g.horizon === h);
            if (items.length === 0) return null;
            return (
              <section key={h} className="card" aria-labelledby={`h-${h}`}>
                <CardHeader id={`h-${h}`} title={`${HORIZON_LABEL[h]} · ${items.length}`} />
                <ul className="mt-4 flex flex-col gap-6">
                  {items.map((g) => (
                    <li key={g.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-[15px]">{g.name}</span>
                        <span className={`num text-sm ${g.pace === "behind" ? "text-negative" : "text-gold"}`}>{g.pct.toFixed(0)}%</span>
                      </div>
                      <div className="mt-2"><ProgressBar pct={g.pct} tone={g.pace === "behind" ? "negative" : g.pace === "done" ? "positive" : "gold"} /></div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                        <span className={g.pace === "behind" ? "text-negative" : ""}>{PACE_LABEL[g.pace]}</span>
                        <span>{CATEGORY_LABEL[g.category]}</span>
                        {g.deadline && <span>Prazo {formatDate(g.deadline)}{g.daysLeft !== null && g.daysLeft >= 0 ? ` · ${g.daysLeft} dias` : ""}</span>}
                        {g.expectedPct !== null && g.pace !== "done" && <span>Esperado hoje: {g.expectedPct.toFixed(0)}%</span>}
                        {g.target_cents && (
                          <span className="sensitive num">
                            {formatMoney(g.currentCents ?? 0, { decimals: false })} de {formatMoney(Number(g.target_cents), { decimals: false })}
                            {g.metric === "net_worth" ? " (patrimônio, automático)" : ""}
                          </span>
                        )}
                        <SourceBadge source={g.source} />
                      </div>
                      {g.description && <p className="mt-2 text-[13px] text-ink-2">{g.description}</p>}
                      <div className="mt-3 flex flex-wrap items-end gap-3">
                        {g.metric !== "net_worth" && g.status !== "done" && (
                          <ActionForm action={updateGoalProgress} className="flex items-end gap-2" submitLabel="Atualizar" submitClassName="btn !h-9">
                            <input type="hidden" name="id" value={g.id} />
                            {g.metric === "manual" ? (
                              <F label="Progresso (%)"><input className="field !h-9 !w-24 num" name="progress_pct" type="number" min={0} max={100} defaultValue={Number(g.progress_pct)} /></F>
                            ) : (
                              <F label="Valor acumulado (R$)"><input className="field !h-9 !w-36 num" name="current" inputMode="decimal" defaultValue={(Number(g.current_cents) / 100).toFixed(2).replace(".", ",")} /></F>
                            )}
                          </ActionForm>
                        )}
                        {g.status !== "done" && (
                          <ActionForm action={setGoalStatus} submitLabel="Concluir" submitClassName="btn !h-9" hideMessage>
                            <input type="hidden" name="id" value={g.id} /><input type="hidden" name="status" value="done" />
                          </ActionForm>
                        )}
                        <DeleteButton action={deleteGoal} fields={{ id: g.id }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <section className="card col-span-12 lg:col-span-4 self-start" aria-labelledby="newgoal">
          <CardHeader id="newgoal" title="Novo objetivo" />
          <ActionForm action={createGoal} className="mt-4 grid gap-3" submitLabel="Criar objetivo">
            <GoalFields />
          </ActionForm>
        </section>
        <p className="col-span-12 text-xs text-ink-3">Etapas por objetivo, timeline visual e análise de desvios pela IA chegam nas Fases 2 e 4.</p>
      </div>
    </>
  );
}
