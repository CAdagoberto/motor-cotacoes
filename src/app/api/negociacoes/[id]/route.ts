import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { AppError } from "@/lib/errors/app-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { parseCotacaoInput } from "@/modules/cotacoes/models/schemas/cotacao-input";
import { SupabaseNegociacaoRepository } from "@/modules/negociacoes";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const { id } = await context.params;
    if (!UUID_RE.test(id)) {
      throw new AppError("VALIDATION_ERROR", "O identificador da negociação é inválido.", 400);
    }

    let corpo: unknown;
    try {
      corpo = await request.json();
    } catch (error) {
      throw new AppError("VALIDATION_ERROR", "O corpo da solicitação precisa ser JSON.", 400, {
        cause: error,
      });
    }
    if (!isRecord(corpo)) {
      throw new AppError("VALIDATION_ERROR", "Os dados da negociação são inválidos.", 400);
    }

    const parsed = parseCotacaoInput(corpo.cotacao, {
      clienteObrigatorio: true,
      identificacaoVeiculoObrigatoria: true,
    });
    if (!parsed.ok) {
      throw new AppError("VALIDATION_ERROR", parsed.mensagem, 400);
    }

    const clienteId = corpo.cliente_id ?? null;
    if (clienteId !== null && (typeof clienteId !== "string" || !UUID_RE.test(clienteId))) {
      throw new AppError("VALIDATION_ERROR", "O cliente selecionado é inválido.", 400);
    }

    const repository = new SupabaseNegociacaoRepository(createAdminClient());
    const negociacao = await repository.atualizarLead(usuario.id, id, {
      clienteId,
      entrada: parsed.value,
    });
    return Response.json({ negociacao });
  } catch (error) {
    return toErrorResponse(error);
  }
}
