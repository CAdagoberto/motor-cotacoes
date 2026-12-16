import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { obterResponsavelAutenticado } from "@/modules/auth";
import { criarCotacaoController } from "@/modules/cotacoes/services/cotacao.factory";

export async function POST(request: Request) {
  await connection();

  try {
    const responsavel = await obterResponsavelAutenticado();
    const payload: unknown = await request.json();
    const entrada =
      typeof payload === "object" && payload !== null && "cotacao" in payload
        ? payload.cotacao
        : payload;
    const clienteId =
      typeof payload === "object" &&
      payload !== null &&
      "cliente_id" in payload &&
      typeof payload.cliente_id === "string"
        ? payload.cliente_id
        : null;

    const controller = criarCotacaoController();
    const resposta = await controller.confirmar(entrada, responsavel, clienteId);
    return Response.json(resposta.body, { status: resposta.status });
  } catch (error) {
    return toErrorResponse(error);
  }
}
