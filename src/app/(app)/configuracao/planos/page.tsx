import { connection } from "next/server";
import { TabelaConfig } from "@/components/app/tabela-config";
import { listarPlanos } from "@/modules/configuracoes";

export default async function PlanosPage() {
  await connection();
  const planos = await listarPlanos();

  return (
    <TabelaConfig
      titulo="Planos"
      descricao="Planos disponíveis e as regionais em que cada um vale."
      colunas={["Plano", "Tipo", "Regionais"]}
      linhas={planos.map((item) => [item.nome, item.tipo_veiculo, item.regionais.join(", ")])}
    />
  );
}
