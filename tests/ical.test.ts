import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchFeed, normalizeFeedUrl } from "../src/modules/calendar/ical";

const d = (offsetDays: number) => {
  const x = new Date(Date.now() + offsetDays * 86_400_000);
  return x.toISOString().slice(0, 10).replace(/-/g, "");
};

const ICS = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Google Inc//Google Calendar 70.9054//EN
BEGIN:VEVENT
UID:reuniao@google.com
DTSTART;TZID=America/Sao_Paulo:${d(2)}T090000
DTEND;TZID=America/Sao_Paulo:${d(2)}T100000
SUMMARY:Reunião de pipeline
LOCATION:Escritório
DTSTAMP:20261201T000000Z
END:VEVENT
BEGIN:VEVENT
UID:aniversario@google.com
DTSTART;VALUE=DATE:${d(5)}
DTEND;VALUE=DATE:${d(6)}
SUMMARY:Aniversário
DTSTAMP:20261201T000000Z
END:VEVENT
BEGIN:VEVENT
UID:tenis@google.com
DTSTART;TZID=America/Sao_Paulo:${d(1)}T080000
DTEND;TZID=America/Sao_Paulo:${d(1)}T090000
RRULE:FREQ=WEEKLY;COUNT=4
SUMMARY:Tênis
DTSTAMP:20261201T000000Z
END:VEVENT
BEGIN:VEVENT
UID:cancelado@google.com
DTSTART:${d(3)}T120000Z
DTEND:${d(3)}T130000Z
STATUS:CANCELLED
SUMMARY:Cancelado
DTSTAMP:20261201T000000Z
END:VEVENT
END:VCALENDAR`;

afterEach(() => vi.unstubAllGlobals());

describe("normalizeFeedUrl", () => {
  it("aceita Google, Outlook e iCloud (webcal)", () => {
    expect(normalizeFeedUrl("https://calendar.google.com/calendar/ical/x/private-abc/basic.ics", "google")).toContain("calendar.google.com");
    expect(normalizeFeedUrl("https://outlook.live.com/owa/calendar/abc/calendar.ics", "outlook")).toContain("outlook.live.com");
    expect(normalizeFeedUrl("webcal://p52-caldav.icloud.com/published/2/abc", "icloud")).toBe("https://p52-caldav.icloud.com/published/2/abc");
  });
  it("recusa outros domínios e http", () => {
    expect(normalizeFeedUrl("https://evil.com/calendar.google.com.ics", "google")).toBeNull();
    expect(normalizeFeedUrl("http://calendar.google.com/x.ics", "google")).toBeNull();
    expect(normalizeFeedUrl("https://calendar.google.com.evil.com/x", "google")).toBeNull();
    expect(normalizeFeedUrl("https://169.254.169.254/latest", "outlook")).toBeNull();
  });
});

describe("fetchFeed", () => {
  it("lê fuso, dia inteiro, recorrência e ignora cancelados", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(ICS, { status: 200 })));
    const ev = await fetchFeed("https://calendar.google.com/calendar/ical/x/private-abc/basic.ics");
    const titles = ev.map((e) => e.title);
    expect(titles.filter((t) => t === "Tênis")).toHaveLength(4);
    expect(titles).not.toContain("Cancelado");
    const r = ev.find((e) => e.title === "Reunião de pipeline")!;
    expect(r.starts_at.slice(11, 16)).toBe("12:00"); // 09:00 em São Paulo = 12:00 UTC
    expect(r.location).toBe("Escritório");
    const a = ev.find((e) => e.title === "Aniversário")!;
    expect(a.all_day).toBe(true);
    expect(a.starts_at.slice(11, 16)).toBe("03:00"); // meia-noite em São Paulo
  });
  it("explica link inválido", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 404 })));
    await expect(fetchFeed("https://calendar.google.com/x.ics")).rejects.toThrow(/não está acessível/);
  });
  it("recusa resposta que não é calendário", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 200 })));
    await expect(fetchFeed("https://calendar.google.com/x.ics")).rejects.toThrow(/iCal/);
  });
});
