import { connection } from "next/server";
import { TabelaConfig } from "@/components/app/tabela-config";
import { listarTabelas } from "@/modules/configuracoes";

export default async function TabelasPage() {
  await connection();
  const tabelas = await listarTabelas();

  return (
    <TabelaConfig
      titulo="Tabelas de preços"
      descricao="Vigência e quantidade de faixas de cada tabela."
      colunas={["Tabela", "Regional", "Vigente de", "Vigente até", "Faixas"]}
      linhas={tabelas.map((item) => [
        item.nome,
        item.regional_id,
        item.vigente_de,
        item.vigente_ate ?? "Sem fim",
        String(item.faixas),
      ])}
    />
  );
}
