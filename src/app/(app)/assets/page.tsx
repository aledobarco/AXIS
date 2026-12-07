import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { CardHeader, EmptyState, PageHeader, SourceBadge } from "@/components/ui";
import { ActionForm, F } from "@/components/action-form";
import { DeleteButton } from "@/components/delete-button";
import { createAsset, createLiability, deletePatrimonyItem } from "@/modules/patrimony/actions";

export const metadata: Metadata = { title: "Assets" };

export default async function AssetsPage() {
  await requireUser();
  const supabase = await createClient();
  const [nw, assets, liabilities] = await Promise.all([
    supabase.from("v_net_worth").select("*").maybeSingle(),
    supabase.from("assets").select("*").order("current_value_cents", { ascending: false }),
    supabase.from("liabilities").select("*").order("balance_cents", { ascending: false }),
  ]);
  const n = nw.data;
  const rows: [string, number, string?][] = n
    ? [
        ["Contas e cartões", Number(n.cash_cents), "/financial"],
        ["Investimentos", Number(n.investments_cents), "/investments"],
        ["Bens", Number(n.assets_cents)],
        ["Passivos", -Number(n.liabilities_cents)],
      ]
    : [];

  return (
    <>
      <PageHeader eyebrow="Assets & Patrimony" title="Patrimônio" />
      <div className="grid grid-cols-12 gap-4">
        <section className="card col-span-12 lg:col-span-5" aria-labelledby="dem">
          <CardHeader id="dem" title="Demonstrativo do patrimônio líquido" right={<SourceBadge source="computed" />} />
          <div className="sensitive mt-3 font-serif text-[48px] leading-none text-gold">{formatMoney(Number(n?.net_worth_cents ?? 0), { decimals: false })}</div>
          <ul className="mt-5">
            {rows.map(([label, v]) => (
              <li key={label} className="flex justify-between py-2.5 border-b border-line last:border-0 text-sm">
                <span className="text-ink-2">{label}</span>
                <span className={`sensitive num ${v < 0 ? "text-negative" : ""}`}>{formatMoney(v, { decimals: false })}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card col-span-12 lg:col-span-7" aria-labelledby="bens">
          <CardHeader id="bens" title="Bens" />
          {(assets.data ?? []).length === 0 ? (
            <div className="mt-4"><EmptyState title="Nenhum bem cadastrado." text="Imóveis, veículos, participações societárias, equipamentos e bens de valor." /></div>
          ) : (
            <ul className="mt-3">
              {(assets.data ?? []).map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 border-b border-line last:border-0">
                  <span className="min-w-0">
                    <span className="block text-sm">{a.name}</span>
                    <span className="text-xs text-ink-3">
                      {a.type}
                      {a.acquisition_cents ? <span className="sensitive"> · aquisição {formatMoney(Number(a.acquisition_cents), { decimals: false })}</span> : null}
                      {a.acquired_on ? ` em ${formatDate(a.acquired_on)}` : ""} · estimativa de {formatDate(a.value_updated_on)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <SourceBadge source={a.source} />
                    <span className="sensitive num text-sm">{formatMoney(Number(a.current_value_cents), { decimals: false })}</span>
                    <DeleteButton action={deletePatrimonyItem} fields={{ id: a.id, kind: "asset" }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <details className="mt-4">
            <summary className="cursor-pointer text-[13px] text-gold-light">Cadastrar bem</summary>
            <ActionForm action={createAsset} className="mt-3 grid gap-3 sm:grid-cols-2" submitLabel="Salvar bem">
              <F label="Descrição"><input className="field" name="name" required maxLength={120} /></F>
              <F label="Tipo">
                <select className="field" name="type" defaultValue="Imóvel">
                  {["Imóvel", "Veículo", "Participação societária", "Bem de valor", "Equipamento", "Outro"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </F>
              <F label="Data de aquisição"><input className="field" type="date" name="acquired_on" /></F>
              <F label="Valor de aquisição (R$)"><input className="field num" name="acquisition" inputMode="decimal" placeholder="0,00" /></F>
              <F label="Valor estimado atual (R$)" className="sm:col-span-2"><input className="field num" name="current_value" inputMode="decimal" required placeholder="0,00" /></F>
            </ActionForm>
          </details>
        </section>

        <section className="card col-span-12" aria-labelledby="pass">
          <CardHeader id="pass" title="Passivos e obrigações" />
          {(liabilities.data ?? []).length === 0 ? (
            <p className="mt-4 text-sm text-ink-3">Nenhum passivo cadastrado.</p>
          ) : (
            <ul className="mt-3">
              {(liabilities.data ?? []).map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3 border-b border-line last:border-0">
                  <span className="min-w-0">
                    <span className="block text-sm">{l.name}</span>
                    <span className="text-xs text-ink-3">
                      {l.type}{l.rate ? ` · ${l.rate}` : ""}
                      {l.monthly_payment_cents ? <span className="sensitive"> · parcela {formatMoney(Number(l.monthly_payment_cents), { decimals: false })}</span> : null}
                      {l.ends_on ? ` · até ${formatDate(l.ends_on)}` : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <SourceBadge source={l.source} />
                    <span className="sensitive num text-sm text-negative">{formatMoney(Number(l.balance_cents), { decimals: false })}</span>
                    <DeleteButton action={deletePatrimonyItem} fields={{ id: l.id, kind: "liability" }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <details className="mt-4">
            <summary className="cursor-pointer text-[13px] text-gold-light">Cadastrar passivo</summary>
            <ActionForm action={createLiability} className="mt-3 grid gap-3 sm:grid-cols-3" submitLabel="Salvar passivo">
              <F label="Descrição"><input className="field" name="name" required maxLength={120} /></F>
              <F label="Tipo">
                <select className="field" name="type" defaultValue="Financiamento">
                  {["Financiamento", "Empréstimo", "Consórcio", "Outro"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </F>
              <F label="Saldo devedor (R$)"><input className="field num" name="balance" inputMode="decimal" required placeholder="0,00" /></F>
              <F label="Parcela mensal (R$)"><input className="field num" name="monthly_payment" inputMode="decimal" placeholder="0,00" /></F>
              <F label="Taxa"><input className="field" name="rate" maxLength={60} placeholder="Ex.: 9,8% a.a." /></F>
              <F label="Término"><input className="field" type="date" name="ends_on" /></F>
            </ActionForm>
          </details>
        </section>
      </div>
    </>
  );
}
