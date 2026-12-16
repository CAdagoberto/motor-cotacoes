import { connection } from "next/server";
import { TabelaConfig } from "@/components/app/tabela-config";
import { listarRegionais } from "@/modules/configuracoes";

export default async function RegionaisPage() {
  await connection();
  const regionais = await listarRegionais();

  return (
    <TabelaConfig
      titulo="Regionais"
      descricao="Estados atendidos por cada regional."
      colunas={["Regional", "Estados"]}
      linhas={regionais.map((item) => [item.nome, item.ufs.join(", ")])}
    />
  );
}
