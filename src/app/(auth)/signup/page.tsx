"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AuthShell, Field, FormMessage } from "@/components/auth-shell";
import { signUp } from "@/modules/auth/actions";

export default function SignupPage() {
  const [state, action, pending] = useActionState(signUp, undefined);
  return (
    <AuthShell
      title="Criar conta"
      subtitle="Seus dados ficam isolados e protegidos por usuário."
      footer={
        <>
          Já tem conta? <Link href="/login" className="text-gold-light hover:text-gold">Entrar</Link>
        </>
      }
    >
      <form action={action} className="flex flex-col gap-4">
        <Field label="Nome" name="name" autoComplete="name" />
        <Field label="E-mail" name="email" type="email" autoComplete="email" />
        <Field label="Senha (mínimo 10 caracteres)" name="password" type="password" autoComplete="new-password" minLength={10} />
        <FormMessage state={state} />
        <button className="btn btn-gold mt-2" disabled={pending}>
          {pending ? "Criando..." : "Criar conta"}
        </button>
      </form>
    </AuthShell>
  );
}
