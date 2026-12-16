import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoController } from "@/modules/cotacoes/services/cotacao.factory";

export async function GET(
  _request: Request,
  context: { params: Promise<{ numero: string }> },
) {
  await connection();

  try {
    await obterUsuarioAutenticado();
    const { numero } = await context.params;
    const controller = criarCotacaoController();
    const resposta = await controller.buscarPorNumero(Number(numero));
    return Response.json(resposta.body, { status: resposta.status });
  } catch (error) {
    return toErrorResponse(error);
  }
}
