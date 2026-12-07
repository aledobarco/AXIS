import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDaysISO, todayISO } from "@/lib/format";
import type { NotificationItem } from "@/components/notifications";

/**
 * Monta a central de notificações:
 * - compromissos dos próximos 7 dias, cada um com o horário do seu lembrete
 *   (dia todo: às 8h do dia anterior);
 * - tarefas atrasadas ou com prazo hoje (alerta imediato).
 */
export async function getNotifications(): Promise<NotificationItem[]> {
  const supabase = await createClient();
  const today = todayISO();
  const nowISO = new Date().toISOString();
  const [events, tasks] = await Promise.all([
    supabase
      .from("events")
      .select("id,title,starts_at,ends_at,all_day,location,reminder_minutes,calendar_feeds(name)")
      .gte("starts_at", new Date(Date.now() - 3 * 3_600_000).toISOString())
      .lt("starts_at", `${addDaysISO(today, 8)}T03:00:00Z`)
      .order("starts_at")
      .limit(80),
    supabase.from("tasks").select("id,title,due_on").in("status", ["todo", "doing"]).lte("due_on", today).limit(30),
  ]);

  const items: NotificationItem[] = [];
  for (const e of events.data ?? []) {
    const end = e.ends_at ?? e.starts_at;
    if (!e.all_day && end < nowISO) continue;
    const start = Date.parse(e.starts_at);
    const alertAt = e.all_day ? start - 16 * 3_600_000 : start - Number(e.reminder_minutes ?? 60) * 60_000;
    items.push({
      id: `ev:${e.id}:${e.starts_at}`,
      type: "event",
      title: e.title,
      at: e.starts_at,
      alertAt: new Date(alertAt).toISOString(),
      allDay: e.all_day,
      location: e.location,
      feed: (e.calendar_feeds as unknown as { name: string } | null)?.name ?? null,
      href: "/calendar",
    });
  }
  for (const t of tasks.data ?? []) {
    items.push({
      id: `task:${t.id}:${t.due_on}`,
      type: "task",
      title: t.title,
      at: `${t.due_on}T23:59:00-03:00`,
      alertAt: new Date(Date.now() - 60_000).toISOString(),
      overdue: (t.due_on ?? today) < today,
      href: "/calendar",
    });
  }
  return items;
}
