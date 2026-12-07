"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

export type NotificationItem = {
  id: string;
  type: "event" | "task";
  title: string;
  /** Início do compromisso (ISO) ou fim do dia do prazo da tarefa. */
  at: string;
  /** Quando o alerta dispara (ISO). */
  alertAt: string;
  allDay?: boolean;
  location?: string | null;
  feed?: string | null;
  overdue?: boolean;
  href: string;
};

const SEEN_KEY = "axis.notifications.seen";
const FIRED_KEY = "axis.notifications.fired";

function readSet(key: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
function writeSet(key: string, s: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...s].slice(-300)));
  } catch {}
}

const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const fmtDay = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "short", day: "numeric", month: "short" });

function relative(at: string, now: number) {
  const diff = Date.parse(at) - now;
  const min = Math.round(diff / 60_000);
  if (min < -1) return "já começou";
  if (min <= 1) return "agora";
  if (min < 60) return `em ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `em ${h} h`;
  const d = Math.round(h / 24);
  return `em ${d} dia${d > 1 ? "s" : ""}`;
}

const subscribeClock = (cb: () => void) => {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
};
const getMinute = () => Math.floor(Date.now() / 30_000) * 30_000;

const subscribePerm = (cb: () => void) => {
  window.addEventListener("axis-perm", cb);
  return () => window.removeEventListener("axis-perm", cb);
};
const getPerm = () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission);

/**
 * Central de notificações: lista o que está próximo, marca não lidos e,
 * com a permissão do navegador, dispara um alerta no horário do lembrete
 * enquanto o AXIS estiver aberto em alguma aba.
 */
export function NotificationBell({ items }: { items: NotificationItem[] }) {
  const now = useSyncExternalStore(subscribeClock, getMinute, () => 0);
  const perm = useSyncExternalStore(subscribePerm, getPerm, () => "default");
  const [open, setOpen] = useState(false);
  const [seenVersion, setSeenVersion] = useState(0);
  const [toast, setToast] = useState<NotificationItem | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Itens cujo lembrete já chegou (ou tarefas atrasadas) entram na central.
  const active = useMemo(
    () => (now === 0 ? [] : items.filter((i) => Date.parse(i.alertAt) <= now)),
    [items, now],
  );
  const upcoming = useMemo(() => (now === 0 ? [] : items.filter((i) => Date.parse(i.alertAt) > now)), [items, now]);
  const unread = useMemo(() => {
    void seenVersion;
    if (now === 0) return 0;
    const seen = readSet(SEEN_KEY);
    return active.filter((i) => !seen.has(i.id)).length;
  }, [active, now, seenVersion]);

  // Disparo do alerta no horário do lembrete.
  useEffect(() => {
    if (now === 0) return;
    const fired = readSet(FIRED_KEY);
    const due = active.filter((i) => i.type === "event" && !fired.has(i.id) && Date.parse(i.at) > now - 5 * 60_000);
    if (due.length === 0) return;
    for (const i of due) {
      fired.add(i.id);
      const body = `${i.allDay ? fmtDay.format(new Date(i.at)) : fmt.format(new Date(i.at))}${i.location ? ` · ${i.location}` : ""}`;
      if (perm === "granted") {
        try {
          const n = new Notification(`${i.title} ${relative(i.at, Date.now())}`, { body, tag: i.id });
          n.onclick = () => {
            window.focus();
            window.location.href = i.href;
          };
        } catch {}
      }
    }
    writeSet(FIRED_KEY, fired);
    const first = due[0];
    const t = setTimeout(() => setToast(first), 0);
    return () => clearTimeout(t);
  }, [active, now, perm]);

  const markSeen = useCallback(() => {
    const seen = readSet(SEEN_KEY);
    active.forEach((i) => seen.add(i.id));
    writeSet(SEEN_KEY, seen);
    setSeenVersion((v) => v + 1);
  }, [active]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (panel.current && !panel.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const askPermission = async () => {
    try {
      await Notification.requestPermission();
    } catch {}
    window.dispatchEvent(new Event("axis-perm"));
  };

  const Row = ({ i }: { i: NotificationItem }) => (
    <li>
      <Link href={i.href} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-surface-2">
        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${i.overdue ? "bg-negative" : i.type === "task" ? "bg-warning" : "bg-gold"}`} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm truncate">{i.title}</span>
          <span className="block text-xs text-ink-3">
            {i.type === "task"
              ? i.overdue ? "Tarefa atrasada" : "Tarefa para hoje"
              : `${i.allDay ? `${fmtDay.format(new Date(i.at))} · dia todo` : fmt.format(new Date(i.at))}${i.location ? ` · ${i.location}` : ""}`}
            {i.feed ? ` · ${i.feed}` : ""}
          </span>
        </span>
        {i.type === "event" && now > 0 && <span className="num text-xs text-gold whitespace-nowrap">{relative(i.at, now)}</span>}
      </Link>
    </li>
  );

  return (
    <div className="relative" ref={panel}>
      <button
        className="btn !w-10 !p-0 relative"
        aria-label={unread > 0 ? `Notificações, ${unread} novas` : "Notificações"}
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          markSeen();
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-bg text-[10px] font-semibold grid place-items-center num">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(380px,calc(100vw-24px))] rounded-[12px] border border-line-strong bg-surface-3 shadow-2xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-line">
            <span className="label">Notificações</span>
            <Link href="/calendar" onClick={() => setOpen(false)} className="text-xs text-gold-light">Ver agenda</Link>
          </div>
          {perm === "default" && (
            <div className="px-4 py-3 border-b border-line text-[13px] text-ink-2">
              Receba alertas do navegador no horário do lembrete.
              <button className="btn btn-ghost !h-8 mt-2 w-full" onClick={askPermission}>Ativar alertas</button>
            </div>
          )}
          {perm === "denied" && (
            <p className="px-4 py-3 border-b border-line text-xs text-ink-3">Os alertas do navegador estão bloqueados. Libere nas configurações do site para receber avisos.</p>
          )}
          <div className="max-h-[60vh] overflow-y-auto">
            {active.length > 0 && (
              <>
                <p className="px-4 pt-3 text-[11px] uppercase tracking-wider text-ink-3">Agora</p>
                <ul>{active.map((i) => <Row key={i.id} i={i} />)}</ul>
              </>
            )}
            {upcoming.length > 0 && (
              <>
                <p className="px-4 pt-3 text-[11px] uppercase tracking-wider text-ink-3">Próximos 7 dias</p>
                <ul>{upcoming.slice(0, 12).map((i) => <Row key={i.id} i={i} />)}</ul>
              </>
            )}
            {active.length === 0 && upcoming.length === 0 && (
              <p className="px-4 py-6 text-sm text-ink-3 text-center">Nada nos próximos 7 dias.</p>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div role="alert" className="fixed bottom-20 md:bottom-6 right-4 z-50 w-[min(360px,calc(100vw-32px))] rounded-[12px] border border-gold-deep bg-surface-3 p-4 shadow-2xl">
          <div className="label !text-gold">Lembrete</div>
          <p className="mt-1.5 text-sm">{toast.title}</p>
          <p className="text-xs text-ink-3 mt-0.5">
            {toast.allDay ? fmtDay.format(new Date(toast.at)) : fmt.format(new Date(toast.at))} · {relative(toast.at, now)}
          </p>
          <div className="mt-3 flex gap-2">
            <Link href={toast.href} className="btn !h-8 text-xs" onClick={() => setToast(null)}>Abrir</Link>
            <button className="btn !h-8 text-xs" onClick={() => setToast(null)}>Dispensar</button>
          </div>
        </div>
      )}
    </div>
  );
}
