import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { obterResponsavelAutenticado } from "@/modules/auth";
import { criarCotacaoController } from "@/modules/cotacoes/services/cotacao.factory";
import {
  gerarCaminhoPropostaPublica,
  obterPlanoSelecionadoParaProposta,
} from "@/modules/cotacoes/services/proposta-publica";

function lerChaveIdempotencia(request: Request, payload: unknown): string | undefined {
  const header = request.headers.get("idempotency-key")?.trim();
  if (header) {
    return header;
  }

  if (
    typeof payload === "object" &&
    payload !== null &&
    "chave_idempotencia" in payload &&
    typeof payload.chave_idempotencia === "string"
  ) {
    const chave = payload.chave_idempotencia.trim();
    return chave.length > 0 ? chave : undefined;
  }

  return undefined;
}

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
    const resposta = await controller.confirmar(
      entrada,
      responsavel,
      clienteId,
      lerChaveIdempotencia(request, payload),
    );
    const body = resposta.body;
    if (
      "registro" in body &&
      body.registro &&
      obterPlanoSelecionadoParaProposta(body.registro.snapshot.resultado)
    ) {
      return Response.json(
        {
          ...body,
          link_publico: gerarCaminhoPropostaPublica(body.registro),
        },
        { status: resposta.status },
      );
    }

    return Response.json(body, { status: resposta.status });
  } catch (error) {
    return toErrorResponse(error);
  }
}
