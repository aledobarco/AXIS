"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authedWrite, type ActionState } from "@/lib/actions";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(_: ActionState, formData: FormData) {
  const user = await getCurrentUser();
  return authedWrite(z.object({ full_name: z.string().min(1, "Informe seu nome.").max(80) }), formData, (sb, d) =>
    sb.from("profiles").update({ full_name: d.full_name }).eq("id", user?.id ?? ""),
    "Perfil atualizado.",
  );
}

async function rpc(name: "seed_demo" | "clear_demo" | "snapshot_net_worth", ok: string): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sessão expirada." };
  const supabase = await createClient();
  const { error } = await supabase.rpc(name);
  if (error) return { error: error.message.includes("já estão") ? error.message : "Não foi possível concluir." };
  revalidatePath("/", "layout");
  return { ok: true, message: ok };
}

export async function loadDemoData(): Promise<ActionState> {
  return rpc("seed_demo", "Dados de exemplo carregados. Eles aparecem marcados como Exemplo.");
}

export async function clearDemoData(): Promise<ActionState> {
  return rpc("clear_demo", "Dados de exemplo removidos.");
}

export async function snapshotNetWorth(): Promise<ActionState> {
  return rpc("snapshot_net_worth", "Patrimônio do mês registrado no histórico.");
}

/** Exportação LGPD: todos os dados do usuário em JSON. */
export async function exportMyData(): Promise<{ error?: string; json?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sessão expirada." };
  const supabase = await createClient();
  const tables = [
    "profiles", "accounts", "categories", "transactions", "investments", "assets",
    "liabilities", "net_worth_snapshots", "events", "tasks", "goals", "audit_log",
  ] as const;
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), user: { id: user.id, email: user.email } };
  for (const t of tables) {
    const { data, error } = await supabase.from(t).select("*");
    if (error) return { error: `Falha ao exportar ${t}.` };
    out[t] = data;
  }
  return { json: JSON.stringify(out, null, 2) };
}
