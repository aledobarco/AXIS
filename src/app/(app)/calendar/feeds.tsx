"use client";

import { useState } from "react";
import { ActionForm, F } from "@/components/action-form";
import { connectCalendar, disconnectCalendar, syncCalendarNow } from "@/modules/calendar/actions";
import { DeleteButton } from "@/components/delete-button";

export type Feed = {
  id: string;
  name: string;
  provider: "google" | "outlook" | "icloud";
  last_synced_at: string | null;
  last_error: string | null;
  events_count: number;
};

const LABEL = { google: "Google Calendar", outlook: "Outlook / Hotmail", icloud: "iPhone / iCloud" } as const;

const HOWTO: Record<Feed["provider"], string[]> = {
  google: [
    "No computador, abra calendar.google.com.",
    "Na lista à esquerda, passe o mouse sobre a agenda, clique nos três pontos e em Configurações e compartilhamento.",
    "Role até Integrar agenda e copie o Endereço secreto no formato iCal.",
  ],
  outlook: [
    "Abra outlook.live.com e vá em Configurações (engrenagem) > Calendário > Calendários compartilhados.",
    "Em Publicar um calendário, escolha a agenda e a opção Pode ver todos os detalhes.",
    "Clique em Publicar e copie o link ICS.",
  ],
  icloud: [
    "No iPhone, abra o app Calendário e toque em Calendários.",
    "Toque no (i) ao lado da agenda e ative Calendário Público.",
    "Toque em Compartilhar Link e copie. Se a agenda do celular é Google ou Outlook, use a opção correspondente.",
  ],
};

const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function CalendarFeeds({ feeds }: { feeds: Feed[] }) {
  const [provider, setProvider] = useState<Feed["provider"]>("google");
  return (
    <div className="flex flex-col gap-4">
      {feeds.length > 0 ? (
        <ul className="flex flex-col">
          {feeds.map((f) => (
            <li key={f.id} className="py-3 border-b border-line last:border-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0">
                  <span className="block text-sm">{f.name}</span>
                  <span className="text-xs text-ink-3">
                    {LABEL[f.provider]} · {f.events_count} compromissos
                    {f.last_synced_at ? ` · atualizado ${fmt.format(new Date(f.last_synced_at))}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <ActionForm action={syncCalendarNow} submitLabel="Sincronizar" submitClassName="btn !h-8 text-xs" className="flex items-center gap-2">
                    <input type="hidden" name="id" value={f.id} />
                  </ActionForm>
                  <DeleteButton
                    action={disconnectCalendar}
                    fields={{ id: f.id }}
                    label="Desconectar"
                    confirmText="Desconectar este calendário? Os compromissos importados dele saem do AXIS. A agenda original não é alterada."
                  />
                </span>
              </div>
              {f.last_error && <p role="alert" className="mt-1.5 text-xs text-negative">{f.last_error}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-3">Nenhum calendário conectado.</p>
      )}

      <details open={feeds.length === 0}>
        <summary className="cursor-pointer text-[13px] text-gold-light">Conectar calendário</summary>
        <div role="tablist" className="mt-3 flex flex-wrap gap-1.5">
          {(Object.keys(LABEL) as Feed["provider"][]).map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={provider === p}
              onClick={() => setProvider(p)}
              className={`px-3 h-8 rounded-md text-xs border ${provider === p ? "bg-[rgba(201,179,126,0.12)] border-gold-deep text-gold-light" : "border-line-strong text-ink-2"}`}
            >
              {LABEL[p]}
            </button>
          ))}
        </div>
        <ol className="mt-3 list-decimal pl-5 flex flex-col gap-1 text-[13px] text-ink-2">
          {HOWTO[provider].map((s) => <li key={s}>{s}</li>)}
        </ol>
        <ActionForm action={connectCalendar} className="mt-4 grid gap-3" submitLabel="Conectar">
          <input type="hidden" name="provider" value={provider} />
          <F label="Nome no AXIS">
            <input className="field" name="name" required maxLength={80} defaultValue={provider === "google" ? "Google" : provider === "outlook" ? "Outlook" : "iPhone"} key={provider} />
          </F>
          <F label="Link privado da agenda (iCal)">
            <input className="field" name="url" required placeholder="https://..." autoComplete="off" spellCheck={false} />
          </F>
          <p className="text-xs text-ink-3">
            Somente leitura: o AXIS lê seus compromissos e nunca altera a agenda original. O link é secreto, fica protegido
            na sua conta e você pode desconectar quando quiser. Atualização automática a cada 15 minutos.
          </p>
        </ActionForm>
      </details>
    </div>
  );
}
