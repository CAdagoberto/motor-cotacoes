import { connection } from "next/server";
import { TabelaConfig } from "@/components/app/tabela-config";
import { formatarReais } from "@/lib/format";
import { listarAdicionais } from "@/modules/configuracoes";

export default async function AdicionaisPage() {
  await connection();
  const adicionais = await listarAdicionais();

  return (
    <TabelaConfig
      colunas={["Adicional", "Preço"]}
      linhas={adicionais.map((item) => [item.nome, formatarReais(item.preco_centavos)])}
    />
  );
}
