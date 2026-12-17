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

export async function GET() {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const rascunho = await criarServico().buscar(usuario.id);
    return Response.json({ rascunho });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    let entrada: unknown;
    try {
      entrada = await request.json();
    } catch (error) {
      throw new AppError("VALIDATION_ERROR", "O corpo da solicitação precisa ser JSON.", 400, {
        cause: error,
      });
    }

    const dados = parseNegociacaoRascunho(entrada);
    if (!dados) {
      throw new AppError("VALIDATION_ERROR", "Os dados do rascunho são inválidos.", 400);
    }

    const rascunho = await criarServico().salvar(usuario.id, dados);
    return Response.json({ rascunho });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE() {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    await criarServico().remover(usuario.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
