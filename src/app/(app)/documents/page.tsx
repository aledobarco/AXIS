import { ComingSoon } from "@/components/coming-soon";
export const metadata = { title: "Documents" };
export default function Page() {
  return (
    <ComingSoon
      eyebrow="Documents & Knowledge"
      title="Documentos"
      phase="Fase 3"
      items={["Cofre com upload de arquivos", "Pastas, categorias e tags", "Datas de validade e alertas", "Busca inteligente", "Histórico de versões", "Arquivos sensíveis cifrados"]}
    />
  );
}
