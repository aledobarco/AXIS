import Link from "next/link";

const SOURCE_LABEL: Record<string, string> = {
  manual: "Manual",
  import: "Importado",
  integration: "Integração",
  computed: "Calculado",
  demo: "Exemplo",
};

/** Todo valor exibe sua origem. "Exemplo" fica sempre em destaque. */
export function SourceBadge({ source }: { source: string }) {
  const demo = source === "demo";
  const tone: Record<string, string> = {
    manual: "text-ink border-line-strong",
    import: "text-info border-[#3b4c63]",
    integration: "text-positive border-[#355543]",
    computed: "text-ink-2 border-line-strong",
  };
  return (
    <span
      className={`inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${
        demo ? "bg-gold text-bg border-gold" : (tone[source] ?? tone.manual)
      }`}
    >
      {SOURCE_LABEL[source] ?? source}
    </span>
  );
}

export function EmptyState({
  title,
  text,
  href,
  cta,
}: {
  title: string;
  text?: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="rounded-[10px] border border-dashed border-line-strong p-5">
      <p className="text-sm text-ink">{title}</p>
      {text && <p className="mt-1 text-[13px] text-ink-3 leading-relaxed">{text}</p>}
      {href && cta && (
        <Link href={href} className="mt-3 inline-block text-[13px] text-gold-light hover:text-gold">
          {cta}
        </Link>
      )}
    </div>
  );
}

export function CardHeader({ title, right, id }: { title: string; right?: React.ReactNode; id?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="label m-0">
        {title}
      </h2>
      {right}
    </div>
  );
}

export function Delta({ value, invert = false, suffix }: { value: number | null; invert?: boolean; suffix?: string }) {
  if (value === null || !Number.isFinite(value)) return <span className="text-xs text-ink-3">Sem comparação</span>;
  const good = invert ? value <= 0 : value >= 0;
  const sign = value > 0 ? "+" : "";
  return (
    <span className={`text-xs ${good ? "text-positive" : "text-negative"}`}>
      {sign}
      {value.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% {suffix}
    </span>
  );
}

export function ProgressBar({ pct, tone = "gold" }: { pct: number; tone?: "gold" | "negative" | "positive" }) {
  const color = { gold: "bg-gold", negative: "bg-negative", positive: "bg-positive" }[tone];
  return (
    <div className="h-1 rounded-sm bg-line" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-1 rounded-sm ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="label !text-gold">{eyebrow}</div>
        <h1 className="mt-1.5 font-serif text-[40px] leading-[1.1]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export const SEVERITY_COLOR = {
  positive: "bg-positive",
  warning: "bg-warning",
  negative: "bg-negative",
  info: "bg-info",
} as const;
