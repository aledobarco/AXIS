"use client";

import { useTransition, useState } from "react";
import { clearDemoData, loadDemoData } from "@/modules/settings/actions";

export function DemoLoader({ mode = "load" }: { mode?: "load" | "clear" }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string; message?: string }>();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        className={mode === "load" ? "btn btn-ghost" : "btn"}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = mode === "load" ? await loadDemoData() : await clearDemoData();
            setMsg(r);
          })
        }
      >
        {pending ? "Aguarde..." : mode === "load" ? "Carregar dados de exemplo" : "Remover dados de exemplo"}
      </button>
      {msg && (
        <span role="status" className={`text-sm ${msg.error ? "text-negative" : "text-positive"}`}>
          {msg.error ?? msg.message}
        </span>
      )}
    </div>
  );
}
