import "server-only";
import ical, { type VEvent, type ParameterValue } from "node-ical";

/** Provedores aceitos. O AXIS só busca endereços desses domínios (proteção contra SSRF). */
export const PROVIDERS = {
  google: { label: "Google Calendar", hosts: ["calendar.google.com"] },
  outlook: { label: "Outlook / Hotmail", hosts: ["outlook.live.com", "outlook.office365.com", "outlook.office.com"] },
  icloud: { label: "iPhone / iCloud", hosts: ["icloud.com"] },
} as const;
export type Provider = keyof typeof PROVIDERS;

const WINDOW_PAST_DAYS = 30;
const WINDOW_FUTURE_DAYS = 180;
const MAX_EVENTS = 3000;
const MAX_BYTES = 5 * 1024 * 1024;

export function normalizeFeedUrl(raw: string, provider: Provider): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim().replace(/^webcals?:\/\//i, "https://"));
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase();
  const ok = PROVIDERS[provider].hosts.some((h) => host === h || host.endsWith("." + h));
  return ok ? u.toString() : null;
}

function hostAllowed(url: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return Object.values(PROVIDERS).some((p) => p.hosts.some((h) => host === h || host.endsWith("." + h)));
  } catch {
    return false;
  }
}

const text = (v: ParameterValue | undefined) =>
  v === undefined || v === null ? "" : typeof v === "string" ? v : String((v as { val?: unknown }).val ?? "");

export type FeedEvent = {
  uid: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  location: string;
};

/** Dia inteiro: guarda o início à meia-noite de São Paulo. */
function fullDayISO(d: Date) {
  const day = d.toISOString().slice(0, 10);
  return new Date(`${day}T00:00:00-03:00`).toISOString();
}

export async function fetchFeed(url: string): Promise<FeedEvent[]> {
  if (!hostAllowed(url)) throw new Error("Endereço não permitido.");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  let body: string;
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "text/calendar" }, cache: "no-store" });
    if (res.url && !hostAllowed(res.url)) throw new Error("O calendário redirecionou para um endereço não permitido.");
    if (res.status === 401 || res.status === 403 || res.status === 404)
      throw new Error("O link não está acessível. Confira se é o endereço secreto/publicado da agenda.");
    if (!res.ok) throw new Error(`O provedor respondeu com erro ${res.status}.`);
    body = await res.text();
  } catch (e) {
    if ((e as Error).name === "AbortError") throw new Error("O provedor demorou demais para responder.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
  if (body.length > MAX_BYTES) throw new Error("Calendário grande demais para importar.");
  if (!body.includes("BEGIN:VCALENDAR")) throw new Error("O link não devolveu um calendário iCal.");

  const data = ical.sync.parseICS(body);
  const now = Date.now();
  const from = new Date(now - WINDOW_PAST_DAYS * 86_400_000);
  const to = new Date(now + WINDOW_FUTURE_DAYS * 86_400_000);
  const out: FeedEvent[] = [];

  for (const item of Object.values(data)) {
    if (!item || item.type !== "VEVENT") continue;
    const ev = item as VEvent;
    if (ev.recurrenceid) continue; // sobrescritas entram pela expansão do evento base
    if (ev.status === "CANCELLED") continue;
    let instances;
    try {
      instances = ical.expandRecurringEvent(ev, { from, to, expandOngoing: true });
    } catch {
      continue;
    }
    for (const inst of instances) {
      if (inst.event.status === "CANCELLED") continue;
      const start = new Date(inst.start);
      const end = inst.end ? new Date(inst.end) : null;
      out.push({
        uid: ev.uid,
        title: text(inst.summary ?? ev.summary).slice(0, 160),
        starts_at: inst.isFullDay ? fullDayISO(start) : start.toISOString(),
        ends_at: inst.isFullDay || !end ? null : end.toISOString(),
        all_day: inst.isFullDay,
        location: text(inst.event.location ?? ev.location).slice(0, 160),
      });
      if (out.length >= MAX_EVENTS) return out;
    }
  }
  return out;
}
