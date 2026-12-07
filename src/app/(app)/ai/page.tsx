import { ComingSoon } from "@/components/coming-soon";
export const metadata = { title: "AXIS AI" };
export default function Page() {
  return (
    <ComingSoon
      eyebrow="AXIS AI"
      title="AXIS AI"
      phase="Fase 4"
      items={["Perguntas em linguagem natural sobre sua vida", "Cruzamento de dados entre módulos", "Relatórios e alertas", "Projeções com premissas explícitas", "Permissões por módulo", "Toda resposta cita a origem dos números"]}
      note="Hoje os AXIS Insights do Command Center usam regras automáticas e verificáveis. A IA generativa entra na Fase 4 e nunca executará movimentações ou alterações sensíveis sem sua confirmação."
    />
  );
}
