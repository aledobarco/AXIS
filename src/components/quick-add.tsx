"use client";

import { useCallback, useRef, useState } from "react";
import { ActionForm, F } from "@/components/action-form";
import { createTransaction } from "@/modules/finance/actions";
import { createEvent, createTask } from "@/modules/calendar/actions";
import { createGoal } from "@/modules/goals/actions";

export type Option = { id: string; name: string; kind?: string };

const TABS = [
  { id: "expense", label: "Despesa" },
  { id: "income", label: "Receita" },
  { id: "event", label: "Compromisso" },
  { id: "task", label: "Tarefa" },
  { id: "goal", label: "Meta" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function TransactionFields({
  kind,
  categories,
  accounts,
  today,
}: {
  kind: "income" | "expense";
  categories: Option[];
  accounts: Option[];
  today: string;
}) {
  return (
    <>
      <input type="hidden" name="kind" value={kind} />
      <F label="Descrição" className="sm:col-span-2">
        <input className="field" name="description" required maxLength={200} placeholder={kind === "expense" ? "Ex.: Supermercado" : "Ex.: Salário de dezembro"} />
      </F>
      <F label="Valor (R$)">
        <input className="field num" name="amount" inputMode="decimal" required placeholder="0,00" />
      </F>
      <F label="Data">
        <input className="field" type="date" name="occurred_on" defaultValue={today} required />
      </F>
      <F label="Categoria">
        <select className="field" name="category_id" defaultValue="">
          <option value="">Sem categoria</option>
          {categories.filter((c) => c.kind === kind).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </F>
      <F label="Conta">
        <select className="field" name="account_id" defaultValue="">
          <option value="">Sem conta</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </F>
      <F label="Natureza">
        <select className="field" name="nature" defaultValue="variable">
          <option value="variable">Variável</option>
          <option value="fixed">Fixa</option>
        </select>
      </F>
      <F label="Escopo">
        <select className="field" name="scope" defaultValue="personal">
          <option value="personal">Pessoal</option>
          <option value="family">Familiar</option>
          <option value="professional">Profissional</option>
        </select>
      </F>
    </>
  );
}

export function EventFields({ today }: { today: string }) {
  return (
    <>
      <F label="Título" className="sm:col-span-2">
        <input className="field" name="title" required maxLength={160} />
      </F>
      <F label="Data">
        <input className="field" type="date" name="date" defaultValue={today} required />
      </F>
      <F label="Tipo">
        <select className="field" name="kind" defaultValue="personal">
          <option value="personal">Pessoal</option>
          <option value="professional">Profissional</option>
          <option value="meeting">Reunião</option>
          <option value="appointment">Consulta</option>
          <option value="travel">Viagem</option>
          <option value="family">Família</option>
          <option value="reminder">Lembrete</option>
        </select>
      </F>
      <F label="Início (vazio = dia todo)">
        <input className="field" type="time" name="start" />
      </F>
      <F label="Término">
        <input className="field" type="time" name="end" />
      </F>
      <F label="Local">
        <input className="field" name="location" maxLength={160} />
      </F>
      <F label="Lembrar com antecedência">
        <select className="field" name="reminder_minutes" defaultValue="60">
          <option value="0">Na hora</option>
          <option value="15">15 minutos antes</option>
          <option value="30">30 minutos antes</option>
          <option value="60">1 hora antes</option>
          <option value="120">2 horas antes</option>
          <option value="1440">1 dia antes</option>
          <option value="2880">2 dias antes</option>
          <option value="10080">1 semana antes</option>
        </select>
      </F>
      <label className="flex items-center gap-2 text-sm text-ink-2 sm:col-span-2">
        <input type="checkbox" name="important" className="size-4 accent-[#c9b37e]" /> Compromisso importante
      </label>
    </>
  );
}

export function TaskFields({ goals }: { goals: Option[] }) {
  return (
    <>
      <F label="Tarefa" className="sm:col-span-2">
        <input className="field" name="title" required maxLength={200} />
      </F>
      <F label="Prazo">
        <input className="field" type="date" name="due_on" />
      </F>
      <F label="Prioridade">
        <select className="field" name="priority" defaultValue="medium">
          <option value="low">Baixa</option>
          <option value="medium">Média</option>
          <option value="high">Alta</option>
          <option value="critical">Crítica</option>
        </select>
      </F>
      <F label="Ligada ao objetivo" className="sm:col-span-2">
        <select className="field" name="goal_id" defaultValue="">
          <option value="">Nenhum</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
      </F>
    </>
  );
}

export function GoalFields() {
  return (
    <>
      <F label="Objetivo" className="sm:col-span-2">
        <input className="field" name="name" required maxLength={120} />
      </F>
      <F label="Horizonte">
        <select className="field" name="horizon" defaultValue="annual">
          <option value="90d">90 dias</option>
          <option value="annual">Anual</option>
          <option value="5y">5 anos</option>
          <option value="life">Projeto de vida</option>
        </select>
      </F>
      <F label="Categoria">
        <select className="field" name="category" defaultValue="personal">
          <option value="financial">Financeiro</option>
          <option value="professional">Profissional</option>
          <option value="family">Família</option>
          <option value="personal">Pessoal</option>
          <option value="health">Saúde</option>
        </select>
      </F>
      <F label="Prazo">
        <input className="field" type="date" name="deadline" />
      </F>
      <F label="Prioridade">
        <select className="field" name="priority" defaultValue="medium">
          <option value="low">Baixa</option>
          <option value="medium">Média</option>
          <option value="high">Alta</option>
          <option value="critical">Crítica</option>
        </select>
      </F>
      <F label="Como medir o progresso" className="sm:col-span-2">
        <select className="field" name="metric" defaultValue="manual">
          <option value="manual">Percentual informado por mim</option>
          <option value="amount">Valor acumulado (ex.: reserva)</option>
          <option value="net_worth">Patrimônio líquido (automático)</option>
        </select>
      </F>
      <F label="Valor alvo (R$, metas financeiras)">
        <input className="field num" name="target" inputMode="decimal" placeholder="0,00" />
      </F>
      <F label="Valor já acumulado (R$)">
        <input className="field num" name="current" inputMode="decimal" placeholder="0,00" />
      </F>
      <F label="Descrição" className="sm:col-span-2">
        <textarea className="field" name="description" rows={2} maxLength={1000} />
      </F>
    </>
  );
}

export function QuickAdd({
  categories,
  accounts,
  goals,
  today,
}: {
  categories: Option[];
  accounts: Option[];
  goals: Option[];
  today: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("expense");
  const close = useCallback(() => ref.current?.close(), []);

  return (
    <>
      <button className="btn btn-gold" onClick={() => ref.current?.showModal()}>
        <span aria-hidden="true">+</span> Lançar
      </button>
      <dialog
        ref={ref}
        aria-label="Lançamento rápido"
        className="m-auto w-[min(640px,calc(100vw-32px))] rounded-[16px] border border-line-strong bg-surface-3 p-0 text-ink backdrop:bg-black/70"
      >
        <div className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl">Lançamento rápido</h2>
            <button className="btn !h-9 !px-3" onClick={close} aria-label="Fechar">✕</button>
          </div>
          <div role="tablist" className="mt-5 flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 h-9 rounded-md text-[13px] border ${
                  tab === t.id ? "bg-[rgba(201,179,126,0.12)] border-gold-deep text-gold-light" : "border-line-strong text-ink-2 hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="mt-5" key={tab}>
            {(tab === "expense" || tab === "income") && (
              <ActionForm action={createTransaction} onSuccess={close} className="grid gap-4 sm:grid-cols-2" submitLabel="Registrar">
                <TransactionFields kind={tab} categories={categories} accounts={accounts} today={today} />
              </ActionForm>
            )}
            {tab === "event" && (
              <ActionForm action={createEvent} onSuccess={close} className="grid gap-4 sm:grid-cols-2" submitLabel="Agendar">
                <EventFields today={today} />
              </ActionForm>
            )}
            {tab === "task" && (
              <ActionForm action={createTask} onSuccess={close} className="grid gap-4 sm:grid-cols-2" submitLabel="Criar tarefa">
                <TaskFields goals={goals} />
              </ActionForm>
            )}
            {tab === "goal" && (
              <ActionForm action={createGoal} onSuccess={close} className="grid gap-4 sm:grid-cols-2" submitLabel="Criar objetivo">
                <GoalFields />
              </ActionForm>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
