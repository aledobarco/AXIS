"use client";

import { useState, useTransition } from "react";
import { exportMyData } from "@/modules/settings/actions";

export function ExportButton() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <>
      <button
        className="btn"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await exportMyData();
            if (r.error || !r.json) return setError(r.error ?? "Falha na exportação.");
            const url = URL.createObjectURL(new Blob([r.json], { type: "application/json" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `axis-dados-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
          })
        }
      >
        {pending ? "Preparando..." : "Exportar meus dados"}
      </button>
      {error && <span role="alert" className="text-sm text-negative">{error}</span>}
    </>
  );
}

type State = { ok?: boolean; error?: string; message?: string } | undefined;

export function SnapshotButton({ action }: { action: () => Promise<State> }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<State>();
  return (
    <>
      <button className="btn" disabled={pending} onClick={() => start(async () => setMsg(await action()))}>
        {pending ? "Registrando..." : "Registrar patrimônio do mês"}
      </button>
      {msg && <span role="status" className={`text-sm ${msg.error ? "text-negative" : "text-positive"}`}>{msg.error ?? msg.message}</span>}
    </>
  );
}
