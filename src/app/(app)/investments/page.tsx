import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { CardHeader, EmptyState, PageHeader, SourceBadge } from "@/components/ui";
import { ActionForm, F } from "@/components/action-form";
import { DeleteButton } from "@/components/delete-button";
import { createInvestment, deletePatrimonyItem, updateInvestmentValue } from "@/modules/patrimony/actions";

export const metadata: Metadata = { title: "Investments" };

const CLASSES = ["CDB", "LCI", "LCA", "Tesouro Direto", "Fundos de investimento", "Ações", "ETFs", "Fundos imobiliários", "Previdência privada", "Investimentos internacionais", "Outros"];

export default async function InvestmentsPage() {
  await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("investments").select("*").order("current_value_cents", { ascending: false });
  const list = data ?? [];
  const invested = list.reduce((s, i) => s + Number(i.invested_cents), 0);
  const current = list.reduce((s, i) => s + Number(i.current_value_cents), 0);
  const byClass = new Map<string, number>();
  list.forEach((i) => byClass.set(i.asset_class, (byClass.get(i.asset_class) ?? 0) + Number(i.current_value_cents)));

  return (
    <>
      <PageHeader eyebrow="Investments" title="Investimentos" />
      <div className="grid grid-cols-12 gap-4">
        <div className="card col-span-12 sm:col-span-4"><div className="label">Valor atual</div><div className="sensitive mt-3 font-serif text-[40px] leading-none text-gold">{formatMoney(current, { decimals: false })}</div></div>
        <div className="card col-span-6 sm:col-span-4"><div className="label">Total aplicado</div><div className="sensitive num mt-3 text-2xl">{formatMoney(invested, { decimals: false })}</div></div>
        <div className="card col-span-6 sm:col-span-4">
          <div className="label">Rentabilidade acumulada</div>
          <div className={`sensitive num mt-3 text-2xl ${current >= invested ? "text-positive" : "text-negative"}`}>
            {invested > 0 ? `${(((current - invested) / invested) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%` : "Sem dados"}
          </div>
          <div className="mt-1 text-xs text-ink-3">Calculada a partir dos valores informados</div>
        </div>

        <section className="card col-span-12 lg:col-span-8" aria-labelledby="port">
          <CardHeader id="port" title={`Carteira · ${list.length} ativos`} />
          {list.length === 0 ? (
            <div className="mt-4"><EmptyState title="Nenhum investimento cadastrado." text="Cadastre cada aplicação com o valor aplicado e o valor atual informado pela instituição." /></div>
          ) : (
            <ul className="mt-3">
              {list.map((i) => (
                <li key={i.id} className="py-3.5 border-b border-line last:border-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm">{i.name} <span className="text-xs text-ink-3">· {i.asset_class}{i.institution ? ` · ${i.institution}` : ""}</span></span>
                    <span className="sensitive num text-sm">{formatMoney(Number(i.current_value_cents))}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                    <span className="sensitive">Aplicado {formatMoney(Number(i.invested_cents), { decimals: false })}</span>
                    {i.rate && <span>{i.rate}</span>}
                    {i.maturity_on && <span>Vence {formatDate(i.maturity_on)}</span>}
                    {i.liquidity && <span>Liquidez {i.liquidity}</span>}
                    <span>Valor de {formatDate(i.value_updated_on)}</span>
                    <SourceBadge source={i.source} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-end gap-3">
                    <ActionForm action={updateInvestmentValue} className="flex items-end gap-2" submitLabel="Atualizar valor" submitClassName="btn !h-9">
                      <input type="hidden" name="id" value={i.id} />
                      <F label="Valor atual (R$)"><input className="field !h-9 !w-36 num" name="current_value" inputMode="decimal" required /></F>
                    </ActionForm>
                    <DeleteButton action={deletePatrimonyItem} fields={{ id: i.id, kind: "investment" }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          {byClass.size > 0 && (
            <section className="card" aria-labelledby="dist">
              <CardHeader id="dist" title="Distribuição" />
              <ul className="mt-4 flex flex-col gap-3">
                {[...byClass.entries()].sort((a, b) => b[1] - a[1]).map(([c, v]) => (
                  <li key={c}>
                    <div className="flex justify-between text-sm"><span>{c}</span><span className="num text-ink-2">{((v / current) * 100).toFixed(1)}%</span></div>
                    <div className="mt-1.5 h-1 rounded-sm bg-line"><div className="h-1 rounded-sm bg-gold" style={{ width: `${(v / current) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="card" aria-labelledby="newinv">
            <CardHeader id="newinv" title="Novo investimento" />
            <ActionForm action={createInvestment} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1" submitLabel="Cadastrar">
              <F label="Nome"><input className="field" name="name" required maxLength={120} placeholder="Ex.: CDB Banco X 2028" /></F>
              <F label="Classe">
                <select className="field" name="asset_class" defaultValue="CDB">{CLASSES.map((c) => <option key={c}>{c}</option>)}</select>
              </F>
              <F label="Instituição"><input className="field" name="institution" maxLength={80} /></F>
              <F label="Valor aplicado (R$)"><input className="field num" name="invested" inputMode="decimal" required placeholder="0,00" /></F>
              <F label="Valor atual (R$, se diferente)"><input className="field num" name="current_value" inputMode="decimal" placeholder="0,00" /></F>
              <F label="Data da aplicação"><input className="field" type="date" name="applied_on" /></F>
              <F label="Indexador"><input className="field" name="indexer" maxLength={40} placeholder="CDI, IPCA, prefixado" /></F>
              <F label="Taxa contratada"><input className="field" name="rate" maxLength={60} placeholder="Ex.: 110% do CDI" /></F>
              <F label="Vencimento"><input className="field" type="date" name="maturity_on" /></F>
              <F label="Liquidez"><input className="field" name="liquidity" maxLength={60} placeholder="D+0, D+30, no vencimento" /></F>
            </ActionForm>
          </section>
        </div>
        <p className="col-span-12 text-xs text-ink-3">O AXIS não inventa cotações. Valores são informados por você até que uma integração oficial seja conectada. Comparativos com CDI e IPCA, simuladores e calculadora de independência financeira chegam na Fase 2.</p>
      </div>
    </>
  );
}
