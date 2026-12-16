import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { parseFiltroHistorico } from "@/modules/cotacoes/models/schemas/historico-filtro";
import {
  criarCotacaoController,
  criarCotacaoHistoryController,
} from "@/modules/cotacoes/services/cotacao.factory";

export async function POST(request: Request) {
  await connection();

  try {
    await obterUsuarioAutenticado();
    const payload: unknown = await request.json();
    const controller = criarCotacaoController();
    const resposta = await controller.calcular(payload);
    return Response.json(resposta.body, { status: resposta.status });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function GET(request: Request) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const filtro = parseFiltroHistorico(new URL(request.url).searchParams);
    const controller = criarCotacaoHistoryController();
    const resposta = await controller.listar(usuario.id, filtro);
    return Response.json(resposta.body, { status: resposta.status });
  } catch (error) {
    return toErrorResponse(error);
  }
}
