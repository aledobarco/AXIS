"use server";

import { z } from "zod";
import { authedWrite, type ActionState } from "@/lib/actions";
import { isoDate, money, uuid } from "@/lib/schemas";

const investmentSchema = z.object({
  name: z.string().min(1, "Informe o nome.").max(120),
  asset_class: z.string().min(1).max(60),
  institution: z.string().max(80).optional(),
  invested: money("o valor investido"),
  current_value: money("o valor atual").optional(),
  applied_on: isoDate.optional(),
  indexer: z.string().max(40).optional(),
  rate: z.string().max(60).optional(),
  maturity_on: isoDate.optional(),
  liquidity: z.string().max(60).optional(),
});

export async function createInvestment(_: ActionState, formData: FormData) {
  return authedWrite(investmentSchema, formData, (sb, d) =>
    sb.from("investments").insert({
      name: d.name,
      asset_class: d.asset_class,
      institution: d.institution ?? null,
      invested_cents: d.invested,
      current_value_cents: d.current_value ?? d.invested,
      applied_on: d.applied_on ?? null,
      indexer: d.indexer ?? null,
      rate: d.rate ?? null,
      maturity_on: d.maturity_on ?? null,
      liquidity: d.liquidity ?? null,
      source: "manual",
    }),
    "Investimento cadastrado.",
  );
}

export async function updateInvestmentValue(_: ActionState, formData: FormData) {
  return authedWrite(z.object({ id: uuid, current_value: money("o valor atual") }), formData, (sb, d) =>
    sb
      .from("investments")
      .update({ current_value_cents: d.current_value, value_updated_on: new Date().toISOString().slice(0, 10), source: "manual" })
      .eq("id", d.id),
    "Valor atualizado.",
  );
}

const assetSchema = z.object({
  name: z.string().min(1, "Informe a descrição.").max(120),
  type: z.string().min(1).max(60),
  acquired_on: isoDate.optional(),
  acquisition: money("o valor de aquisição").optional(),
  current_value: money("o valor estimado atual"),
});

export async function createAsset(_: ActionState, formData: FormData) {
  return authedWrite(assetSchema, formData, (sb, d) =>
    sb.from("assets").insert({
      name: d.name,
      type: d.type,
      acquired_on: d.acquired_on ?? null,
      acquisition_cents: d.acquisition ?? null,
      current_value_cents: d.current_value,
      source: "manual",
    }),
    "Bem cadastrado.",
  );
}

const liabilitySchema = z.object({
  name: z.string().min(1, "Informe a descrição.").max(120),
  type: z.string().min(1).max(60),
  balance: money("o saldo devedor"),
  monthly_payment: money("a parcela").optional(),
  rate: z.string().max(60).optional(),
  ends_on: isoDate.optional(),
});

export async function createLiability(_: ActionState, formData: FormData) {
  return authedWrite(liabilitySchema, formData, (sb, d) =>
    sb.from("liabilities").insert({
      name: d.name,
      type: d.type,
      balance_cents: d.balance,
      monthly_payment_cents: d.monthly_payment ?? null,
      rate: d.rate ?? null,
      ends_on: d.ends_on ?? null,
      source: "manual",
    }),
    "Passivo cadastrado.",
  );
}

const TABLES = { investment: "investments", asset: "assets", liability: "liabilities" } as const;

export async function deletePatrimonyItem(_: ActionState, formData: FormData) {
  return authedWrite(z.object({ id: uuid, kind: z.enum(["investment", "asset", "liability"]) }), formData, (sb, d) =>
    sb.from(TABLES[d.kind]).delete().eq("id", d.id),
    "Item excluído.",
  );
}
