import { PageHeader } from "@/components/ui";

export function ComingSoon({
  eyebrow,
  title,
  phase,
  items,
  note,
}: {
  eyebrow: string;
  title: string;
  phase: string;
  items: string[];
  note?: string;
}) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} />
      <section className="card max-w-[720px]">
        <div className="label !text-gold">{phase}</div>
        <p className="mt-3 text-sm text-ink-2">
          Este módulo ainda não está ativo. Nenhuma tela de demonstração é apresentada como funcional. O que vai chegar:
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 text-sm">
          {items.map((i) => (
            <li key={i} className="flex gap-2"><span className="text-gold" aria-hidden="true">·</span>{i}</li>
          ))}
        </ul>
        {note && <p className="mt-5 text-[13px] text-ink-3">{note}</p>}
      </section>
    </>
  );
}
