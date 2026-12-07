"use server";

import { z } from "zod";
import { authedWrite, type ActionState } from "@/lib/actions";
import { isoDate, time, uuid } from "@/lib/schemas";
import { spLocalToISO } from "@/lib/format";

const eventSchema = z
  .object({
    title: z.string().min(1, "Informe o título.").max(160),
    kind: z.enum(["personal", "professional", "meeting", "appointment", "travel", "family", "reminder"]),
    date: isoDate,
    start: time.optional(),
    end: time.optional(),
    location: z.string().max(160).optional(),
    important: z.literal("on").optional(),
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
