"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AuthShell, Field, FormMessage } from "@/components/auth-shell";
import { signIn } from "@/modules/auth/actions";

function LinkError() {
  const params = useSearchParams();
  if (params.get("erro") !== "link") return null;
  return <p className="text-sm text-negative" role="alert">O link expirou ou já foi usado. Solicite outro.</p>;
}

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <AuthShell
      title="Entrar"
      subtitle="Seu centro de comando pessoal."
      footer={
        <>
          Ainda não tem conta? <Link href="/signup" className="text-gold-light hover:text-gold">Criar conta</Link>
        </>
      }
    >
      <form action={action} className="flex flex-col gap-4">
        <Suspense fallback={null}>
          <LinkError />
        </Suspense>
        <Field label="E-mail" name="email" type="email" autoComplete="email" />
        <Field label="Senha" name="password" type="password" autoComplete="current-password" />
        <FormMessage state={state} />
        <button className="btn btn-gold mt-2" disabled={pending}>
          {pending ? "Entrando..." : "Entrar"}
        </button>
        <Link href="/forgot-password" className="text-sm text-ink-2 hover:text-ink text-center">
          Esqueci minha senha
        </Link>
      </form>
    </AuthShell>
  );
}
