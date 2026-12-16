import { notFound } from "next/navigation";
import { connection } from "next/server";
import { RetratoCotacao } from "@/components/app/retrato-cotacao";
import { isAppError } from "@/lib/errors";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default async function CotacaoPorNumeroPage({
  params,
}: {
  params: Promise<{ numero: string }>;
}) {
  await connection();
  const usuario = await obterUsuarioAutenticado();
  const { numero } = await params;
  const valor = Number(numero);

  try {
    const controller = criarCotacaoHistoryController();
    const { body } = await controller.buscarPorNumero(usuario.id, valor);
    return <RetratoCotacao registro={body} />;
  } catch (error) {
    if (isAppError(error) && (error.status === 404 || error.status === 400)) {
      notFound();
    }
    throw error;
  }
}
