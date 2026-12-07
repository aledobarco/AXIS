"use server";

import { z } from "zod";
import { authedWrite, type ActionState } from "@/lib/actions";
import { isoDate, money, uuid } from "@/lib/schemas";

const goalSchema = z
  .object({
    name: z.string().min(1, "Informe o nome do objetivo.").max(120),
    description: z.string().max(1000).optional(),
    horizon: z.enum(["90d", "annual", "5y", "life"]),
    category: z.enum(["financial", "professional", "family", "personal", "health"]),
    deadline: isoDate.optional(),
    metric: z.enum(["manual", "net_worth", "amount"]),
    target: money("o valor alvo").optional(),
    current: money("o valor atual").optional(),
    priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  })
  .refine((d) => d.metric === "manual" || (d.target ?? 0) > 0, "Informe o valor alvo para metas financeiras.");

export async function createGoal(_: ActionState, formData: FormData) {
  return authedWrite(goalSchema, formData, (sb, d) =>
    sb.from("goals").insert({
      name: d.name,
      description: d.description ?? null,
      horizon: d.horizon,
      category: d.category,
      deadline: d.deadline ?? null,
      metric: d.metric,
      target_cents: d.metric === "manual" ? null : (d.target ?? null),
      current_cents: d.metric === "amount" ? (d.current ?? 0) : 0,
      priority: d.priority,
      status: "active",
      source: "manual",
    }),
    "Objetivo criado.",
  );
}

const progressSchema = z.object({
  id: uuid,
  progress_pct: z.coerce.number().min(0).max(100).optional(),
  current: money("o valor atual").optional(),
});

export async function updateGoalProgress(_: ActionState, formData: FormData) {
  return authedWrite(progressSchema, formData, (sb, d) =>
    sb
      .from("goals")
      .update({
        ...(d.progress_pct !== undefined ? { progress_pct: d.progress_pct } : {}),
        ...(d.current !== undefined ? { current_cents: d.current } : {}),
      })
      .eq("id", d.id),
    "Progresso atualizado.",
  );
}

export async function setGoalStatus(_: ActionState, formData: FormData) {
  return authedWrite(
    z.object({ id: uuid, status: z.enum(["planned", "active", "paused", "done", "cancelled"]) }),
    formData,
    (sb, d) => sb.from("goals").update({ status: d.status, ...(d.status === "done" ? { progress_pct: 100 } : {}) }).eq("id", d.id),
    "Status atualizado.",
  );
}

export async function deleteGoal(_: ActionState, formData: FormData) {
  return authedWrite(z.object({ id: uuid }), formData, (sb, d) => sb.from("goals").delete().eq("id", d.id), "Objetivo excluído.");
}
