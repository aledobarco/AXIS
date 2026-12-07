"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AuthShell, Field, FormMessage } from "@/components/auth-shell";
import { requestPasswordReset } from "@/modules/auth/actions";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  return (
    <AuthShell
      title="Recuperar senha"
      subtitle="Enviaremos um link para criar uma nova senha."
      footer={<Link href="/login" className="text-gold-light hover:text-gold">Voltar para o login</Link>}
    >
      <form action={action} className="flex flex-col gap-4">
        <Field label="E-mail" name="email" type="email" autoComplete="email" />
        <FormMessage state={state} />
        <button className="btn btn-gold mt-2" disabled={pending}>
          {pending ? "Enviando..." : "Enviar link"}
        </button>
      </form>
    </AuthShell>
  );
}
