import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { criarCotacaoController } from "@/modules/cotacoes/services/cotacao.factory";

export async function POST(request: Request) {
  await connection();

  try {
    const payload: unknown = await request.json();
    const autor =
      typeof payload === "object" &&
      payload !== null &&
      "autor" in payload &&
      typeof payload.autor === "string"
        ? payload.autor
        : "sistema";

    const entrada =
      typeof payload === "object" && payload !== null && "cotacao" in payload
        ? payload.cotacao
        : payload;

    const controller = criarCotacaoController();
    const resposta = await controller.confirmar(entrada, autor);
    return Response.json(resposta.body, { status: resposta.status });
  } catch (error) {
    return toErrorResponse(error);
  }
}
