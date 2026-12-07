import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CardHeader, PageHeader } from "@/components/ui";
import { ActionForm, F } from "@/components/action-form";
import { NAV } from "@/components/nav";
import { signOut } from "@/modules/auth/actions";
import { snapshotNetWorth, updateProfile } from "@/modules/settings/actions";
import { DemoLoader } from "@/app/(app)/overview/demo-loader";
import { ExportButton, SnapshotButton } from "./client";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const [demo, audit] = await Promise.all([
    supabase.from("accounts").select("id", { count: "exact", head: true }).eq("source", "demo"),
    supabase.from("audit_log").select("id,table_name,action,at").order("at", { ascending: false }).limit(10),
  ]);
  const hasDemo = (demo.count ?? 0) > 0;

  return (
    <>
      <PageHeader eyebrow="Settings" title="Configurações" />
      <div className="grid grid-cols-12 gap-4">
        <nav aria-label="Todos os módulos" className="card col-span-12 md:hidden">
          <CardHeader title="Módulos" />
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {NAV.map((n) => <li key={n.href}><Link className="text-sm text-gold-light" href={n.href}>{n.label}</Link></li>)}
          </ul>
        </nav>

        <section className="card col-span-12 lg:col-span-6" aria-labelledby="perfil">
          <CardHeader id="perfil" title="Perfil" />
          <ActionForm action={updateProfile} className="mt-4 grid gap-3" submitLabel="Salvar perfil">
            <F label="Nome"><input className="field" name="full_name" defaultValue={user.name ?? ""} required maxLength={80} /></F>
            <F label="E-mail"><input className="field" value={user.email} disabled readOnly /></F>
          </ActionForm>
        </section>

        <section className="card col-span-12 lg:col-span-6" aria-labelledby="sec">
          <CardHeader id="sec" title="Segurança" />
          <ul className="mt-4 flex flex-col gap-3 text-sm text-ink-2">
            <li>Seus dados são isolados por usuário no banco (Row Level Security em todas as tabelas).</li>
            <li>Toda inclusão, alteração e exclusão fica registrada na auditoria abaixo.</li>
            <li>O AXIS nunca armazena senhas ou credenciais bancárias.</li>
            <li>Autenticação em dois fatores: prevista para a Fase 5.</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/update-password" className="btn">Trocar senha</Link>
            <form action={signOut}><button className="btn">Sair</button></form>
          </div>
        </section>

        <section className="card col-span-12 lg:col-span-6" aria-labelledby="demo">
          <CardHeader id="demo" title="Dados de exemplo" />
          <p className="mt-3 text-sm text-ink-2">
            {hasDemo
              ? "Os dados de exemplo estão carregados. Remova-os antes de usar o AXIS com seus dados reais. Seus registros manuais não são afetados."
              : "Carregue um conjunto de dados fictícios, marcados como Exemplo, para ver todas as telas funcionando."}
          </p>
          <div className="mt-4"><DemoLoader mode={hasDemo ? "clear" : "load"} /></div>
        </section>

        <section className="card col-span-12 lg:col-span-6" aria-labelledby="lgpd">
          <CardHeader id="lgpd" title="Privacidade e LGPD" />
          <p className="mt-3 text-sm text-ink-2">Baixe uma cópia completa dos seus dados em JSON. A exclusão total da conta será oferecida na Fase 5.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ExportButton />
            <SnapshotButton action={snapshotNetWorth} />
          </div>
        </section>

        <section className="card col-span-12" aria-labelledby="audit">
          <CardHeader id="audit" title="Auditoria · últimos registros" />
          <ul className="mt-3 text-sm">
            {(audit.data ?? []).map((a) => (
              <li key={a.id} className="flex justify-between gap-3 py-2 border-b border-line last:border-0">
                <span className="text-ink-2">{{ insert: "Inclusão", update: "Alteração", delete: "Exclusão" }[a.action as "insert"] ?? a.action} em {a.table_name}</span>
                <span className="num text-xs text-ink-3">{new Date(a.at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
