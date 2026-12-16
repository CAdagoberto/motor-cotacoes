import { connection } from "next/server";
import { TabelaConfig } from "@/components/app/tabela-config";
import { listarServicos } from "@/modules/configuracoes";

export default async function ServicosPage() {
  await connection();
  const servicos = await listarServicos();

  return (
    <TabelaConfig
      titulo="Serviços"
      descricao="Serviços que entram na composição dos planos."
      colunas={["Serviço", "Tipo", "Descrição"]}
      linhas={servicos.map((item) => [item.nome, item.tipo, item.descricao ?? "—"])}
    />
  );
}
