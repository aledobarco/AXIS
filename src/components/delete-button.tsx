"use client";

import { useTransition } from "react";

type State = { ok?: boolean; error?: string } | undefined;

/** Exclusão com confirmação explícita. */
export function DeleteButton({
  action,
  fields,
  label = "Excluir",
  confirmText = "Excluir este registro? A ação fica registrada na auditoria.",
}: {
  action: (s: State, fd: FormData) => Promise<State>;
  fields: Record<string, string>;
  label?: string;
  confirmText?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="text-xs text-ink-3 hover:text-negative disabled:opacity-50"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(confirmText)) return;
        const fd = new FormData();
        Object.entries(fields).forEach(([k, v]) => fd.set(k, v));
        start(async () => {
          await action(undefined, fd);
        });
      }}
    >
      {pending ? "..." : label}
    </button>
  );
}
