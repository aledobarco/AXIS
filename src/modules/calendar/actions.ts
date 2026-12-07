"use server";

import { z } from "zod";
import { authedWrite, type ActionState } from "@/lib/actions";
import { isoDate, time, uuid } from "@/lib/schemas";
import { spLocalToISO } from "@/lib/format";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalizeFeedUrl, PROVIDERS, type Provider } from "./ical";
import { syncFeed } from "./sync";

const eventSchema = z
  .object({
    title: z.string().min(1, "Informe o título.").max(160),
    kind: z.enum(["personal", "professional", "meeting", "appointment", "travel", "family", "reminder"]),
    date: isoDate,
    start: time.optional(),
    end: time.optional(),
    location: z.string().max(160).optional(),
    important: z.literal("on").optional(),
    reminder_minutes: z.coerce.number().int().min(0).max(10080).default(60),
  })
  .refine((d) => !d.end || !d.start || d.end >= d.start, "O término precisa ser depois do início.");

export async function createEvent(_: ActionState, formData: FormData) {
  return authedWrite(eventSchema, formData, (sb, d) =>
    sb.from("events").insert({
      title: d.title,
      kind: d.kind,
      starts_at: spLocalToISO(d.date, d.start ?? "00:00"),
      ends_at: d.end ? spLocalToISO(d.date, d.end) : null,
      all_day: !d.start,
      location: d.location ?? null,
      important: d.important === "on",
      reminder_minutes: d.reminder_minutes,
      source: "manual",
    }),
    "Compromisso agendado.",
  );
}

export async function deleteEvent(_: ActionState, formData: FormData) {
  return authedWrite(z.object({ id: uuid }), formData, (sb, d) => sb.from("events").delete().eq("id", d.id), "Compromisso excluído.");
}

const taskSchema = z.object({
  title: z.string().min(1, "Informe a tarefa.").max(200),
  due_on: isoDate.optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  goal_id: uuid.optional(),
});

export async function createTask(_: ActionState, formData: FormData) {
  return authedWrite(taskSchema, formData, (sb, d) =>
    sb.from("tasks").insert({
      title: d.title,
      due_on: d.due_on ?? null,
      priority: d.priority,
      goal_id: d.goal_id ?? null,
      source: "manual",
    }),
    "Tarefa criada.",
  );
}

export async function toggleTask(_: ActionState, formData: FormData) {
  return authedWrite(z.object({ id: uuid, done: z.enum(["true", "false"]) }), formData, (sb, d) =>
    sb
      .from("tasks")
      .update(
        d.done === "true"
          ? { status: "done", completed_at: new Date().toISOString() }
          : { status: "todo", completed_at: null },
      )
      .eq("id", d.id),
    "Tarefa atualizada.",
  );
}

export async function deleteTask(_: ActionState, formData: FormData) {
  return authedWrite(z.object({ id: uuid }), formData, (sb, d) => sb.from("tasks").delete().eq("id", d.id), "Tarefa excluída.");
}

// ===== Calendários conectados (link privado iCal, somente leitura) =====

const feedSchema = z.object({
  name: z.string().min(1, "Dê um nome ao calendário.").max(80),
  provider: z.enum(["google", "outlook", "icloud"]),
  url: z.string().min(10, "Cole o link do calendário."),
});

export async function connectCalendar(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sessão expirada. Entre novamente." };
  const parsed = feedSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const provider = parsed.data.provider as Provider;
  const url = normalizeFeedUrl(parsed.data.url, provider);
  if (!url) return { error: `Esse link não parece ser de ${PROVIDERS[provider].label}. Use o endereço iCal (.ics) da agenda.` };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("calendar_feeds")
    .insert({ name: parsed.data.name, provider, url })
    .select("id,url")
    .single();
  if (error || !data) return { error: "Não foi possível salvar o calendário." };
  const r = await syncFeed(supabase, data);
  revalidatePath("/", "layout");
  return r.ok
    ? { ok: true, message: `Calendário conectado: ${r.count} compromissos importados.` }
    : { ok: true, error: `Calendário salvo, mas a primeira leitura falhou: ${r.error}` };
}

export async function syncCalendarNow(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sessão expirada." };
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "Calendário inválido." };
  const supabase = await createClient();
  const { data: feed } = await supabase.from("calendar_feeds").select("id,url").eq("id", id.data).maybeSingle();
  if (!feed) return { error: "Calendário não encontrado." };
  const r = await syncFeed(supabase, feed);
  revalidatePath("/", "layout");
  return r.ok ? { ok: true, message: `${r.count} compromissos atualizados.` } : { error: r.error };
}

export async function disconnectCalendar(_: ActionState, formData: FormData) {
  return authedWrite(z.object({ id: uuid }), formData, (sb, d) => sb.from("calendar_feeds").delete().eq("id", d.id), "Calendário desconectado.");
}