import { io } from "next/cache";
import { Suspense } from "react";
import { CarregandoHistoricoCotacoes } from "@/components/app/carregando-historico-cotacoes";
import { TabelaUltimasCotacoes } from "@/components/app/tabela-ultimas-cotacoes";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default function CotacoesPage() {
  return (
    <Suspense fallback={<CarregandoHistoricoCotacoes />}>
      <ConteudoCotacoes />
    </Suspense>
  );
}

async function ConteudoCotacoes() {
  await io();
  const usuario = await obterUsuarioAutenticado();
  const controller = criarCotacaoHistoryController();
  const { body: cotacoes } = await controller.listarPainel(usuario.id, 50);

  return (
    <div className="space-y-4">
      <TabelaUltimasCotacoes cotacoes={cotacoes} variante="historico" />
    </div>
  );
}
