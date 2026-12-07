import "server-only";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

export type ActionState = { ok?: boolean; error?: string; message?: string } | undefined;

/** Converte FormData em objeto, ignorando campos vazios. */
export function formToObject(formData: FormData) {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string" && v.trim() !== "" && !k.startsWith("$")) out[k] = v.trim();
  }
  return out;
}

/**
 * Executa uma escrita autenticada: valida com Zod, confere a sessão,
 * grava pelo cliente do usuário (RLS) e atualiza as telas.
 */
export async function authedWrite<S extends z.ZodTypeAny>(
  schema: S,
  formData: FormData,
  write: (
    supabase: Awaited<ReturnType<typeof createClient>>,
    data: z.infer<S>,
  ) => PromiseLike<{ error: { message: string } | null }>,
  successMessage = "Salvo.",
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sessão expirada. Entre novamente." };
  const parsed = schema.safeParse(formToObject(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const supabase = await createClient();
  const { error } = await write(supabase, parsed.data);
  if (error) {
    console.error("[axis] write error", error.message);
    return { error: "Não foi possível salvar. Tente novamente." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: successMessage };
}
