"use client";

import { useActionState, useEffect, useRef } from "react";

type State = { ok?: boolean; error?: string; message?: string } | undefined;

/**
 * Formulário ligado a uma Server Action: mostra erro ou confirmação,
 * limpa os campos ao salvar e avisa o componente pai (para fechar modais).
 */
export function ActionForm({
  action,
  children,
  className,
  onSuccess,
  submitLabel = "Salvar",
  hideMessage = false,
  submitClassName = "btn btn-gold",
}: {
  action: (state: State, formData: FormData) => Promise<State>;
  children: React.ReactNode;
  className?: string;
  onSuccess?: () => void;
  submitLabel?: string | null;
  hideMessage?: boolean;
  submitClassName?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      onSuccess?.();
    }
  }, [state, onSuccess]);

  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {!hideMessage && (state?.error || state?.message) && (
        <p role={state.error ? "alert" : "status"} className={`text-sm ${state.error ? "text-negative" : "text-positive"}`}>
          {state.error ?? state.message}
        </p>
      )}
      {submitLabel && (
        <button className={submitClassName} disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </button>
      )}
    </form>
  );
}

export function F({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-[13px] text-ink-2 ${className}`}>
      {label}
      {children}
    </label>
  );
}
