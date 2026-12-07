import { ComingSoon } from "@/components/coming-soon";
export const metadata = { title: "Family" };
export default function Page() {
  return (
    <ComingSoon
      eyebrow="Family & Personal Life"
      title="Família"
      phase="Fase 3"
      items={["Datas importantes e aniversários", "Compromissos familiares", "Organização de viagens", "Objetivos compartilhados", "Planejamento de grandes aquisições", "Perfis familiares com permissões (futuro)"]}
    />
  );
}
