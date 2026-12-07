import { ComingSoon } from "@/components/coming-soon";
export const metadata = { title: "Health" };
export default function Page() {
  return (
    <ComingSoon
      eyebrow="Health & Wellness"
      title="Saúde"
      phase="Fase 3"
      items={["Exames laboratoriais com anexos", "Consultas e profissionais", "Medicamentos e vacinação", "Peso, medidas e pressão arterial", "Glicemia, sono e atividade física", "Gráficos de evolução", "Perguntas preparadas para consultas"]}
      note="Dados de saúde terão armazenamento separado, criptografia reforçada e acesso da IA só com sua autorização. O AXIS não faz diagnósticos nem substitui profissionais de saúde."
    />
  );
}
