import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { toErrorResponse } from "@/lib/errors";
import { AppError } from "@/lib/errors/app-error";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { NegociacaoRascunhoService, parseNegociacaoRascunho } from "@/modules/negociacoes";
import { SupabaseNegociacaoRascunhoRepository } from "@/modules/negociacoes/repositories/supabase-negociacao-rascunho.repository";

function criarServico(): NegociacaoRascunhoService {
  return new NegociacaoRascunhoService(
    new SupabaseNegociacaoRascunhoRepository(createAdminClient()),
  );
}

function isRecord(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

async function lerCorpo(request: Request): Promise<Record<string, unknown>> {
  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch (error) {
    throw new AppError("VALIDATION_ERROR", "O corpo da solicitação precisa ser JSON.", 400, {
      cause: error,
    });
  }
  if (!isRecord(corpo)) {
    throw new AppError("VALIDATION_ERROR", "O corpo da solicitação é inválido.", 400);
  }
  return corpo;
}

function validarIdRascunho(valor: unknown): string {
  if (
    typeof valor !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      valor,
    )
  ) {
    throw new AppError("VALIDATION_ERROR", "O identificador do rascunho é inválido.", 400);
  }
  return valor;
}

function validarDadosRascunho(valor: unknown) {
  const dados = parseNegociacaoRascunho(valor);
  if (!dados) {
    throw new AppError("VALIDATION_ERROR", "Os dados do rascunho são inválidos.", 400);
  }
  return dados;
}

export async function GET(request: Request) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const service = criarServico();
    const parametros = new URL(request.url).searchParams;
    if (parametros.has("id")) {
      const rascunho = await service.buscar(
        usuario.id,
        validarIdRascunho(parametros.get("id")),
      );
      return Response.json({ rascunho });
    }

    const rascunhos = await service.listar(usuario.id);
    return Response.json({ rascunhos });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const corpo = await lerCorpo(request);
    const dados = validarDadosRascunho(corpo.dados);
    const rascunho = await criarServico().criar(usuario.id, dados);
    return Response.json({ rascunho }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const corpo = await lerCorpo(request);
    const id = validarIdRascunho(corpo.id);
    const dados = validarDadosRascunho(corpo.dados);
    const rascunho = await criarServico().atualizar(usuario.id, id, dados);
    return Response.json({ rascunho });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const id = validarIdRascunho(new URL(request.url).searchParams.get("id"));
    await criarServico().remover(usuario.id, id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
