"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/components/nav";



function Item({ href, label, n, active }: { href: string; label: string; n: number; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
        active ? "bg-[rgba(201,179,126,0.10)] text-gold-light" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
      }`}
    >
      <span className={`num text-[11px] ${active ? "text-gold" : "text-ink-3"}`}>{String(n).padStart(2, "0")}</span>
      {label}
    </Link>
  );
}

export function Sidebar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Navegação principal"
      className="hidden md:flex w-[240px] shrink-0 flex-col gap-8 border-r border-line bg-[#0d0d0f] px-4 py-7 sticky top-0 h-screen overflow-y-auto"
    >
      <Link href="/overview" className="px-3 block">
        <div className="font-serif text-[32px] leading-none tracking-[0.22em] text-gold">AXIS</div>
        <div className="mt-2 text-[11px] text-ink-3 tracking-wide">One life. One system. Total clarity.</div>
      </Link>
      <div className="flex flex-col gap-0.5">
        {NAV.map((item, i) => (
          <Item key={item.href} {...item} n={i + 1} active={path.startsWith(item.href)} />
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-3">
        <Item href="/settings" label="Settings" n={11} active={path.startsWith("/settings")} />
        <div className="px-3 text-[11px] text-ink-3">Dados isolados por usuário · LGPD</div>
      </div>
    </nav>
  );
}

const MOBILE = ["/overview", "/financial", "/calendar", "/goals", "/settings"];
const MOBILE_LABEL: Record<string, string> = {
  "/overview": "Overview",
  "/financial": "Financial",
  "/calendar": "Calendar",
  "/goals": "Goals",
  "/settings": "Mais",
};

export function MobileNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Navegação"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-line bg-[#0d0d0f]/95 backdrop-blur"
    >
      {MOBILE.map((href) => (
        <Link
          key={href}
          href={href}
          aria-current={path.startsWith(href) ? "page" : undefined}
          className={`py-3.5 text-center text-[12px] ${path.startsWith(href) ? "text-gold" : "text-ink-2"}`}
        >
          {MOBILE_LABEL[href]}
        </Link>
      ))}
    </nav>
  );
}
