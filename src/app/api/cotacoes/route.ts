import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { criarCotacaoController } from "@/modules/cotacoes/services/cotacao.factory";

export async function POST(request: Request) {
  await connection();

  try {
    const payload: unknown = await request.json();
    const controller = criarCotacaoController();
    const resposta = await controller.calcular(payload);
    return Response.json(resposta.body, { status: resposta.status });
  } catch (error) {
    return toErrorResponse(error);
  }
}
