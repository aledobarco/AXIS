"use client";

import { useActionState } from "react";
import { AuthShell, Field, FormMessage } from "@/components/auth-shell";
import { updatePassword } from "@/modules/auth/actions";

export default function UpdatePasswordPage() {
  const [state, action, pending] = useActionState(updatePassword, undefined);
  return (
    <AuthShell title="Nova senha" subtitle="Escolha uma senha com pelo menos 10 caracteres.">
      <form action={action} className="flex flex-col gap-4">
        <Field label="Nova senha" name="password" type="password" autoComplete="new-password" minLength={10} />
        <Field label="Confirme a senha" name="confirm" type="password" autoComplete="new-password" minLength={10} />
        <FormMessage state={state} />
        <button className="btn btn-gold mt-2" disabled={pending}>
          {pending ? "Salvando..." : "Salvar senha"}
        </button>
      </form>
    </AuthShell>
  );
}
