import { connection } from "next/server";
import { TabelaConfig } from "@/components/app/tabela-config";
import { listarBases } from "@/modules/configuracoes";

export default async function BasesPage() {
  await connection();
  const bases = await listarBases();

  return (
    <TabelaConfig
      titulo="Bases"
      descricao="Regionais habilitadas em cada base de venda."
      colunas={["Base", "Público", "Regionais"]}
      linhas={bases.map((item) => [item.nome, item.publico, item.regionais.join(", ")])}
    />
  );
}
