import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMoney, monthLabel, monthStartISO, todayISO } from "@/lib/format";
import { CardHeader, EmptyState, PageHeader, SourceBadge } from "@/components/ui";
import { ActionForm, F } from "@/components/action-form";
import { TransactionFields } from "@/components/quick-add";
import { DeleteButton } from "@/components/delete-button";
import { createAccount, createCategory, createTransaction, deleteTransaction } from "@/modules/finance/actions";

export const metadata: Metadata = { title: "Financial" };

const ACCOUNT_TYPE: Record<string, string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  credit_card: "Cartão de crédito",
  wallet: "Carteira",
  investment: "Conta investimento",
  other: "Outra",
};

export default async function FinancialPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireUser();
  const { m } = await searchParams;
  const today = todayISO();
  const month = m && /^\d{4}-\d{2}$/.test(m) ? `${m}-01` : monthStartISO(today);
  const next = monthStartISO(month, 1);
  const prev = monthStartISO(month, -1);
  const supabase = await createClient();

  const [tx, accounts, cats] = await Promise.all([
    supabase
      .from("transactions")
      .select("id,kind,description,amount_cents,occurred_on,nature,scope,source,categories(name),accounts(name)")
      .gte("occurred_on", month)
      .lt("occurred_on", next)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("v_account_balances").select("*").order("name"),
    supabase.from("categories").select("id,name,kind").order("name"),
  ]);

  const rows = tx.data ?? [];
  const income = rows.filter((r) => r.kind === "income").reduce((s, r) => s + Number(r.amount_cents), 0);
  const expense = rows.filter((r) => r.kind === "expense").reduce((s, r) => s + Number(r.amount_cents), 0);
  const byCat = new Map<string, number>();
  rows.filter((r) => r.kind === "expense").forEach((r) => {
    const n = (r.categories as unknown as { name: string } | null)?.name ?? "Sem categoria";
    byCat.set(n, (byCat.get(n) ?? 0) + Number(r.amount_cents));
  });
  const catList = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const accOptions = (accounts.data ?? []).map((a) => ({ id: a.id as string, name: a.name as string }));
  const isCurrent = month === monthStartISO(today);

  return (
    <>
      <PageHeader eyebrow="Financial Intelligence" title="Financeiro">
        <Link className="btn" href={`/financial?m=${prev.slice(0, 7)}`} aria-label="Mês anterior">←</Link>
        <span className="btn pointer-events-none capitalize">{monthLabel(month)} {month.slice(0, 4)}</span>
        {!isCurrent && <Link className="btn" href={`/financial?m=${next.slice(0, 7)}`} aria-label="Próximo mês">→</Link>}
      </PageHeader>

      <div className="grid grid-cols-12 gap-4">
        <div className="card col-span-12 sm:col-span-4"><div className="label">Receitas</div><div className="sensitive num mt-3 text-2xl">{formatMoney(income)}</div></div>
        <div className="card col-span-12 sm:col-span-4"><div className="label">Despesas</div><div className="sensitive num mt-3 text-2xl">{formatMoney(expense)}</div></div>
        <div className="card col-span-12 sm:col-span-4"><div className="label">Saldo</div><div className={`sensitive num mt-3 text-2xl ${income - expense >= 0 ? "text-gold" : "text-negative"}`}>{formatMoney(income - expense)}</div></div>

        <section className="card col-span-12 lg:col-span-8" aria-labelledby="tx">
          <CardHeader id="tx" title={`Lançamentos · ${rows.length}`} />
          {rows.length === 0 ? (
            <div className="mt-4"><EmptyState title="Nenhum lançamento neste mês." text="Use o formulário ao lado ou o botão Lançar no topo." /></div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-ink-3 text-xs">
                    <th className="py-2 font-medium">Data</th><th className="py-2 font-medium">Descrição</th><th className="py-2 font-medium">Categoria</th>
                    <th className="py-2 font-medium text-right">Valor</th><th className="py-2 font-medium">Origem</th><th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-line">
                      <td className="py-2.5 num text-xs text-ink-2 whitespace-nowrap">{formatDate(r.occurred_on).replace(/ \d{4}$/, "")}</td>
                      <td className="py-2.5 pr-3">{r.description}<div className="text-xs text-ink-3">{(r.accounts as unknown as { name: string } | null)?.name ?? "Sem conta"}</div></td>
                      <td className="py-2.5 text-ink-2 text-xs">{(r.categories as unknown as { name: string } | null)?.name ?? "Sem categoria"}</td>
                      <td className={`sensitive py-2.5 num text-right whitespace-nowrap ${r.kind === "income" ? "text-positive" : ""}`}>
                        {r.kind === "income" ? "+" : "−"} {formatMoney(Number(r.amount_cents))}
                      </td>
                      <td className="py-2.5 pl-3"><SourceBadge source={r.source} /></td>
                      <td className="py-2.5 pl-2 text-right"><DeleteButton action={deleteTransaction} fields={{ id: r.id }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <section className="card" aria-labelledby="new">
            <CardHeader id="new" title="Nova despesa" />
            <ActionForm action={createTransaction} className="mt-4 grid gap-3" submitLabel="Registrar despesa">
              <TransactionFields kind="expense" categories={cats.data ?? []} accounts={accOptions} today={today} />
            </ActionForm>
          </section>
          <section className="card" aria-labelledby="newi">
            <CardHeader id="newi" title="Nova receita" />
            <ActionForm action={createTransaction} className="mt-4 grid gap-3" submitLabel="Registrar receita">
              <TransactionFields kind="income" categories={cats.data ?? []} accounts={accOptions} today={today} />
            </ActionForm>
          </section>
        </div>

        <section className="card col-span-12 lg:col-span-6" aria-labelledby="bycat">
          <CardHeader id="bycat" title="Despesas por categoria" />
          {catList.length === 0 ? (
            <p className="mt-4 text-sm text-ink-3">Sem despesas no mês.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {catList.map(([name, v]) => (
                <li key={name}>
                  <div className="flex justify-between text-sm"><span>{name}</span><span className="sensitive num text-ink-2">{formatMoney(v, { decimals: false })} · {((v / expense) * 100).toFixed(0)}%</span></div>
                  <div className="mt-1.5 h-1 rounded-sm bg-line"><div className="h-1 rounded-sm bg-gold" style={{ width: `${(v / catList[0][1]) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card col-span-12 lg:col-span-6" aria-labelledby="acc">
          <CardHeader id="acc" title="Contas e cartões" />
          {(accounts.data ?? []).length === 0 ? (
            <p className="mt-4 text-sm text-ink-3">Nenhuma conta cadastrada. Contas permitem calcular saldos e patrimônio.</p>
          ) : (
            <ul className="mt-4 flex flex-col">
              {(accounts.data ?? []).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-line last:border-0">
                  <span className="min-w-0"><span className="block text-sm truncate">{a.name}</span><span className="text-xs text-ink-3">{ACCOUNT_TYPE[a.type]}{a.institution ? ` · ${a.institution}` : ""}</span></span>
                  <span className={`sensitive num text-sm ${Number(a.balance_cents) < 0 ? "text-negative" : ""}`}>{formatMoney(Number(a.balance_cents))}</span>
                </li>
              ))}
            </ul>
          )}
          <details className="mt-4">
            <summary className="cursor-pointer text-[13px] text-gold-light">Cadastrar conta</summary>
            <p className="mt-2 text-xs text-ink-3">O AXIS nunca pede senha ou credencial bancária.</p>
            <ActionForm action={createAccount} className="mt-3 grid gap-3 sm:grid-cols-2" submitLabel="Salvar conta">
              <F label="Nome"><input className="field" name="name" required maxLength={80} /></F>
              <F label="Instituição"><input className="field" name="institution" maxLength={80} /></F>
              <F label="Tipo">
                <select className="field" name="type" defaultValue="checking">
                  {Object.entries(ACCOUNT_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </F>
              <F label="Saldo inicial / fatura atual (R$)"><input className="field num" name="opening_balance" inputMode="decimal" placeholder="0,00" /></F>
            </ActionForm>
          </details>
          <details className="mt-3">
            <summary className="cursor-pointer text-[13px] text-gold-light">Nova categoria</summary>
            <ActionForm action={createCategory} className="mt-3 grid gap-3 sm:grid-cols-2" submitLabel="Criar categoria">
              <F label="Nome"><input className="field" name="name" required maxLength={60} /></F>
              <F label="Tipo">
                <select className="field" name="kind" defaultValue="expense"><option value="expense">Despesa</option><option value="income">Receita</option></select>
              </F>
            </ActionForm>
          </details>
        </section>

        <p className="col-span-12 text-xs text-ink-3">Importação de extratos CSV, orçamento mensal, parcelamentos e recorrências chegam na Fase 2.</p>
      </div>
    </>
  );
}
