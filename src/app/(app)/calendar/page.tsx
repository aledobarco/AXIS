import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { addDaysISO, formatTime, TZ, todayISO } from "@/lib/format";
import { CardHeader, EmptyState, PageHeader, SourceBadge } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { EventFields, TaskFields } from "@/components/quick-add";
import { DeleteButton } from "@/components/delete-button";
import { createEvent, createTask, deleteEvent, deleteTask } from "@/modules/calendar/actions";
import { TaskCheckbox } from "./task-checkbox";
import { CalendarFeeds, type Feed } from "./feeds";

export const metadata: Metadata = { title: "Calendar" };

const KIND: Record<string, string> = {
  personal: "Pessoal", professional: "Profissional", meeting: "Reunião", appointment: "Consulta",
  travel: "Viagem", family: "Família", reminder: "Lembrete",
};

const dayKey = (ts: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(ts));
const dayTitle = (iso: string, today: string) => {
  if (iso === today) return "Hoje";
  if (iso === addDaysISO(today, 1)) return "Amanhã";
  const s = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(iso + "T12:00:00Z"));
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export default async function CalendarPage() {
  await requireUser();
  const today = todayISO();
  const supabase = await createClient();
  const [events, tasks, goals, feeds] = await Promise.all([
    supabase
      .from("events")
      .select("id,title,kind,starts_at,ends_at,all_day,location,important,source,reminder_minutes,calendar_feeds(name)")
      .gte("starts_at", `${today}T03:00:00Z`)
      .lt("starts_at", `${addDaysISO(today, 31)}T03:00:00Z`)
      .order("starts_at"),
    supabase.from("tasks").select("id,title,due_on,priority,status,source").neq("status", "cancelled").order("status").order("due_on", { nullsFirst: false }),
    supabase.from("goals").select("id,name").in("status", ["active", "planned"]).order("name"),
    supabase.from("calendar_feeds").select("id,name,provider,last_synced_at,last_error,events_count").order("created_at"),
  ]);

  const groups = new Map<string, NonNullable<typeof events.data>>();
  for (const e of events.data ?? []) {
    const k = dayKey(e.starts_at);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  // Conflitos: compromissos com horário que se sobrepõem no mesmo dia.
  const conflicts = new Set<string>();
  for (const list of groups.values()) {
    const timed = list.filter((e) => !e.all_day);
    for (let i = 0; i < timed.length; i++)
      for (let j = i + 1; j < timed.length; j++) {
        const aEnd = timed[i].ends_at ?? timed[i].starts_at;
        if (timed[j].starts_at < aEnd) { conflicts.add(timed[i].id); conflicts.add(timed[j].id); }
      }
  }
  const openTasks = (tasks.data ?? []).filter((t) => t.status !== "done");
  const doneTasks = (tasks.data ?? []).filter((t) => t.status === "done").slice(0, 8);

  return (
    <>
      <PageHeader eyebrow="Agenda & Productivity" title="Agenda" />
      <div className="grid grid-cols-12 gap-4">
        <section className="card col-span-12 lg:col-span-7" aria-labelledby="agenda">
          <CardHeader id="agenda" title="Próximos 30 dias" right={conflicts.size > 0 ? <span className="text-xs text-warning">{conflicts.size} compromissos em conflito</span> : undefined} />
          {groups.size === 0 ? (
            <div className="mt-4"><EmptyState title="Nenhum compromisso nos próximos 30 dias." /></div>
          ) : (
            <div className="mt-4 flex flex-col gap-6">
              {[...groups.entries()].map(([day, list]) => (
                <div key={day}>
                  <h3 className={`text-[13px] font-medium ${day === today ? "text-gold" : "text-ink-2"}`}>{dayTitle(day, today)}</h3>
                  <ul className="mt-2 flex flex-col">
                    {list.map((e) => (
                      <li key={e.id} className="flex items-start gap-4 py-2.5 border-b border-line last:border-0">
                        <span className="num w-[88px] shrink-0 text-[13px] text-ink-2">{e.all_day ? "Dia todo" : `${formatTime(e.starts_at)}${e.ends_at ? `–${formatTime(e.ends_at)}` : ""}`}</span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm">{e.important && <span className="text-gold mr-1.5" aria-label="Importante">●</span>}{e.title}</span>
                          <span className="text-xs text-ink-3">{KIND[e.kind]}{e.location ? ` · ${e.location}` : ""}{conflicts.has(e.id) ? <span className="text-warning"> · conflito de horário</span> : null}</span>
                        </span>
                        {e.source === "integration" ? (
                          <span className="text-[11px] px-2 py-0.5 rounded-full border border-[#355543] text-positive whitespace-nowrap">
                            {(e.calendar_feeds as unknown as { name: string } | null)?.name ?? "Integração"}
                          </span>
                        ) : (
                          <>
                            {e.source === "demo" && <SourceBadge source="demo" />}
                            <DeleteButton action={deleteEvent} fields={{ id: e.id }} />
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">
          <section className="card" aria-labelledby="tasks">
            <CardHeader id="tasks" title={`Tarefas · ${openTasks.length} abertas`} />
            {openTasks.length === 0 ? (
              <p className="mt-4 text-sm text-ink-3">Nenhuma tarefa aberta.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {openTasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3">
                    <div className="flex-1 min-w-0"><TaskCheckbox task={t} today={today} /></div>
                    <DeleteButton action={deleteTask} fields={{ id: t.id }} />
                  </li>
                ))}
              </ul>
            )}
            {doneTasks.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-xs text-ink-3">Concluídas recentemente</summary>
                <ul className="mt-3 flex flex-col gap-3">{doneTasks.map((t) => <li key={t.id}><TaskCheckbox task={t} today={today} /></li>)}</ul>
              </details>
            )}
          </section>
          <section className="card" aria-labelledby="feeds">
            <CardHeader id="feeds" title="Calendários conectados" />
            <div className="mt-4"><CalendarFeeds feeds={(feeds.data ?? []) as Feed[]} /></div>
          </section>
          <section className="card" aria-labelledby="newev">
            <CardHeader id="newev" title="Novo compromisso" />
            <ActionForm action={createEvent} className="mt-4 grid gap-3 sm:grid-cols-2" submitLabel="Agendar">
              <EventFields today={today} />
            </ActionForm>
          </section>
          <section className="card" aria-labelledby="newtask">
            <CardHeader id="newtask" title="Nova tarefa" />
            <ActionForm action={createTask} className="mt-4 grid gap-3 sm:grid-cols-2" submitLabel="Criar tarefa">
              <TaskFields goals={goals.data ?? []} />
            </ActionForm>
          </section>
        </div>
        <p className="col-span-12 text-xs text-ink-3">Lembretes: cada compromisso tem sua antecedência; os alertas aparecem no sino da barra superior. Visões de semana e mês chegam na Fase 2.</p>
      </div>
    </>
  );
}
