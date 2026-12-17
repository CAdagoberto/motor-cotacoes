import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CarregandoCotacao } from "@/components/app/carregando-cotacao";
import { RetratoCotacao } from "@/components/app/retrato-cotacao";
import { isAppError } from "@/lib/errors";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default function CotacaoDetalhePage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CarregandoCotacao />}>
      <ConteudoCotacaoDetalhe params={props.params} />
    </Suspense>
  );
}

async function ConteudoCotacaoDetalhe({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const usuario = await obterUsuarioAutenticado();
  const { id } = await params;
  const { body } = await buscarCotacaoPorId(usuario.id, id);

  return <RetratoCotacao registro={body} />;
}

async function buscarCotacaoPorId(usuarioId: string, id: string) {
  try {
    const controller = criarCotacaoHistoryController();
    return await controller.buscarPorId(usuarioId, id);
  } catch (error) {
    if (isAppError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
