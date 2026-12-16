import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const { id } = await context.params;
    const controller = criarCotacaoHistoryController();
    const resposta = await controller.buscarPorId(usuario.id, id);
    return Response.json(resposta.body, { status: resposta.status });
  } catch (error) {
    return toErrorResponse(error);
  }
}
