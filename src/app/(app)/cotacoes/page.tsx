import { connection } from "next/server";
import { TabelaUltimasCotacoes } from "@/components/app/tabela-ultimas-cotacoes";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default async function CotacoesPage() {
  await connection();
  const usuario = await obterUsuarioAutenticado();
  const controller = criarCotacaoHistoryController();
  const { body: cotacoes } = await controller.listarPainel(usuario.id, 50);

  return (
    <div className="space-y-4">
      <TabelaUltimasCotacoes cotacoes={cotacoes} variante="historico" />
    </div>
  );
}
