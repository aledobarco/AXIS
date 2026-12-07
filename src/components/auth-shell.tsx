import Link from "next/link";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="min-h-screen grid place-items-center px-6 py-16">
      <div className="w-full max-w-[400px]">
        <Link href="/login" className="block font-serif text-[40px] leading-none tracking-[0.22em] text-gold">
          AXIS
        </Link>
        <p className="mt-2 text-xs text-ink-3 tracking-wide">One life. One system. Total clarity.</p>
        <div className="card mt-10 !p-8">
          <h1 className="font-serif text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-ink-2">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-sm text-ink-2 text-center">{footer}</div>}
      </div>
    </main>
  );
}

export function FormMessage({ state }: { state?: { error?: string; message?: string } }) {
  if (!state?.error && !state?.message) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`text-sm ${state.error ? "text-negative" : "text-positive"}`}
    >
      {state.error ?? state.message}
    </p>
  );
}

export function Field({
  label,
  name,
  type = "text",
  autoComplete,
  required = true,
  minLength,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm text-ink-2">
      {label}
      <input className="field" name={name} type={type} autoComplete={autoComplete} required={required} minLength={minLength} />
    </label>
  );
}
