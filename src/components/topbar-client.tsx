"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { NAV } from "@/components/nav";

const KEY = "axis.hideValues";

/** Oculta valores na tela (preferência local deste navegador). */
const subscribe = (cb: () => void) => {
  window.addEventListener("axis-hide-values", cb);
  return () => window.removeEventListener("axis-hide-values", cb);
};
const readHidden = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export function HideValuesToggle() {
  const hidden = useSyncExternalStore(subscribe, readHidden, () => false);
  useEffect(() => {
    document.documentElement.dataset.hideValues = String(hidden);
  }, [hidden]);
  const toggle = () => {
    try {
      localStorage.setItem(KEY, hidden ? "0" : "1");
    } catch {}
    window.dispatchEvent(new Event("axis-hide-values"));
  };
  return (
    <button className="btn" onClick={toggle} aria-pressed={hidden}>
      {hidden ? "Mostrar valores" : "Ocultar valores"}
    </button>
  );
}

const TARGETS = [...NAV, { href: "/settings", label: "Settings" }];

/** Navegação por teclado (⌘K / Ctrl+K). A busca nos dados chega com o AXIS AI. */
export function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.getElementById("axis-search")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const matches = q ? TARGETS.filter((t) => t.label.toLowerCase().includes(q.toLowerCase())) : [];
  return (
    <form
      role="search"
      className="relative flex-1 min-w-[200px] max-w-[440px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (matches[0]) {
          router.push(matches[0].href);
          setQ("");
        }
      }}
    >
      <label htmlFor="axis-search" className="sr-only">Ir para um módulo</label>
      <input
        id="axis-search"
        className="field !bg-surface-1 !border-line"
        placeholder="Ir para um módulo   ⌘K"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
      />
      {matches.length > 0 && (
        <ul className="absolute z-50 mt-1 w-full rounded-md border border-line-strong bg-surface-3 py-1">
          {matches.map((m) => (
            <li key={m.href}>
              <button
                type="button"
                className="w-full text-left px-3 py-2 text-sm hover:bg-surface-2"
                onClick={() => {
                  router.push(m.href);
                  setQ("");
                }}
              >
                {m.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
