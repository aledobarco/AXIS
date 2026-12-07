"use server";

import { z } from "zod";
import { authedWrite, type ActionState } from "@/lib/actions";
import { isoDate, money, uuid } from "@/lib/schemas";

const txSchema = z.object({
  kind: z.enum(["income", "expense"]),
  description: z.string().min(1, "Informe a descrição.").max(200),
  amount: money("o valor").refine((c) => c > 0, "O valor precisa ser maior que zero."),
  occurred_on: isoDate,
  category_id: uuid.optional(),
  account_id: uuid.optional(),
  nature: z.enum(["fixed", "variable"]).default("variable"),
  scope: z.enum(["personal", "family", "professional"]).default("personal"),
});

export async function createTransaction(_: ActionState, formData: FormData) {
  return authedWrite(txSchema, formData, (sb, d) =>
    sb.from("transactions").insert({
      kind: d.kind,
      description: d.description,
      amount_cents: d.amount,
      occurred_on: d.occurred_on,
      category_id: d.category_id ?? null,
      account_id: d.account_id ?? null,
      nature: d.nature,
      scope: d.scope,
      source: "manual",
    }),
    "Lançamento registrado.",
  );
}

export async function deleteTransaction(_: ActionState, formData: FormData) {
  return authedWrite(z.object({ id: uuid }), formData, (sb, d) => sb.from("transactions").delete().eq("id", d.id), "Lançamento excluído.");
}

const accountSchema = z.object({
  name: z.string().min(1, "Informe o nome da conta.").max(80),
  institution: z.string().max(80).optional(),
  type: z.enum(["checking", "savings", "credit_card", "wallet", "investment", "other"]),
  opening_balance: money("o saldo inicial").optional(),
});

export async function createAccount(_: ActionState, formData: FormData) {
  return authedWrite(accountSchema, formData, (sb, d) =>
    sb.from("accounts").insert({
      name: d.name,
      institution: d.institution ?? null,
      type: d.type,
      opening_balance_cents: d.type === "credit_card" ? -(d.opening_balance ?? 0) : (d.opening_balance ?? 0),
      source: "manual",
    }),
    "Conta cadastrada.",
  );
}

const categorySchema = z.object({
  kind: z.enum(["income", "expense"]),
  name: z.string().min(1, "Informe o nome.").max(60),
});

export async function createCategory(_: ActionState, formData: FormData) {
  return authedWrite(categorySchema, formData, (sb, d) => sb.from("categories").insert(d), "Categoria criada.");
}
