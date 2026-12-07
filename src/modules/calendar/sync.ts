import "server-only";
import { createClient } from "@/lib/supabase/server";
import { fetchFeed } from "./ical";

const STALE_MS = 15 * 60_000;

type Supabase = Awaited<ReturnType<typeof createClient>>;

export async function syncFeed(supabase: Supabase, feed: { id: string; url: string }) {
  try {
    const events = await fetchFeed(feed.url);
    const { data, error } = await supabase.rpc("replace_feed_events", { p_feed_id: feed.id, p_events: events });
    if (error) throw new Error("Falha ao gravar os eventos.");
    return { ok: true as const, count: Number(data ?? 0) };
  } catch (e) {
    const msg = (e as Error).message?.slice(0, 200) || "Falha na sincronização.";
    await supabase.rpc("replace_feed_events", { p_feed_id: feed.id, p_events: [], p_error: msg });
    return { ok: false as const, error: msg };
  }
}

/**
 * Sincroniza calendários com mais de 15 minutos sem atualização.
 * Limitado a 6 segundos para nunca travar a tela; o restante fica para a próxima visita.
 */
export async function syncStaleFeeds() {
  const supabase = await createClient();
  const { data: feeds } = await supabase.from("calendar_feeds").select("id,url,last_synced_at").eq("active", true);
  const stale = (feeds ?? []).filter((f) => !f.last_synced_at || Date.now() - Date.parse(f.last_synced_at) > STALE_MS);
  if (stale.length === 0) return;
  await Promise.race([
    Promise.allSettled(stale.map((f) => syncFeed(supabase, f))),
    new Promise((r) => setTimeout(r, 6000)),
  ]);
}
