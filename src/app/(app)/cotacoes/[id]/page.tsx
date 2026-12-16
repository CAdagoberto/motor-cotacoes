import { notFound } from "next/navigation";
import { connection } from "next/server";
import { RetratoCotacao } from "@/components/app/retrato-cotacao";
import { isAppError } from "@/lib/errors";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default async function CotacaoDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const usuario = await obterUsuarioAutenticado();
  const { id } = await params;

  try {
    const controller = criarCotacaoHistoryController();
    const { body } = await controller.buscarPorId(usuario.id, id);
    return <RetratoCotacao registro={body} />;
  } catch (error) {
    if (isAppError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
