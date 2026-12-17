import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CarregandoCotacao } from "@/components/app/carregando-cotacao";
import { RetratoCotacao } from "@/components/app/retrato-cotacao";
import { isAppError } from "@/lib/errors";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default function CotacaoPorNumeroPage(props: {
  params: Promise<{ numero: string }>;
}) {
  return (
    <Suspense fallback={<CarregandoCotacao />}>
      <ConteudoCotacaoPorNumero params={props.params} />
    </Suspense>
  );
}

async function ConteudoCotacaoPorNumero({
  params,
}: {
  params: Promise<{ numero: string }>;
}) {
  await io();
  const usuario = await obterUsuarioAutenticado();
  const { numero } = await params;
  const valor = Number(numero);
  const { body } = await buscarCotacaoPorNumero(usuario.id, valor);

  return <RetratoCotacao registro={body} />;
}

async function buscarCotacaoPorNumero(usuarioId: string, numero: number) {
  try {
    const controller = criarCotacaoHistoryController();
    return await controller.buscarPorNumero(usuarioId, numero);
  } catch (error) {
    if (isAppError(error) && (error.status === 404 || error.status === 400)) {
      notFound();
    }
    throw error;
  }
}
