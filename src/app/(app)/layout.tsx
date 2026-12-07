import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDayLong, todayISO } from "@/lib/format";
import { MobileNav, Sidebar } from "@/components/sidebar";
import { QuickAdd } from "@/components/quick-add";
import { GlobalSearch, HideValuesToggle } from "@/components/topbar-client";
import { NotificationBell } from "@/components/notifications";
import { syncStaleFeeds } from "@/modules/calendar/sync";
import { getNotifications } from "@/modules/calendar/notifications";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  await syncStaleFeeds();
  const supabase = await createClient();
  const [cats, accs, goals, demo, notifications] = await Promise.all([
    supabase.from("categories").select("id,name,kind").order("name"),
    supabase.from("accounts").select("id,name").eq("archived", false).order("name"),
    supabase.from("goals").select("id,name").in("status", ["active", "planned"]).order("name"),
    supabase.from("accounts").select("id", { count: "exact", head: true }).eq("source", "demo"),
    getNotifications(),
  ]);
  const initial = (user.name ?? user.email).trim().charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col pb-16 md:pb-0">
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 md:px-8 py-4">
          <GlobalSearch />
          <div className="ml-auto hidden lg:block text-[13px] text-ink-2">{formatDayLong()}</div>
          <HideValuesToggle />
          <NotificationBell items={notifications} />
          <QuickAdd
            categories={cats.data ?? []}
            accounts={accs.data ?? []}
            goals={goals.data ?? []}
            today={todayISO()}
          />
          <Link
            href="/ai"
            className="btn btn-ghost"
          >
            AXIS AI
          </Link>
          <Link
            href="/settings"
            aria-label={`Perfil de ${user.name ?? user.email}`}
            className="btn !w-10 !p-0 !rounded-full"
          >
            {initial}
          </Link>
        </header>
        {(demo.count ?? 0) > 0 && (
          <div role="note" className="mx-5 md:mx-8 mt-4 rounded-md border border-dashed border-gold-deep px-4 py-2.5 text-xs text-gold-light">
            Dados de exemplo carregados. Eles aparecem com o selo Exemplo e podem ser removidos em{" "}
            <Link href="/settings" className="underline">Settings</Link>.
          </div>
        )}
        <main className="w-full max-w-[1280px] px-5 md:px-8 py-6 md:py-8 flex flex-col gap-6">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
