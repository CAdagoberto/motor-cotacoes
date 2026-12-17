import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { AppError } from "@/lib/errors/app-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { ETAPAS_FUNIL, SupabaseNegociacaoRepository } from "@/modules/negociacoes";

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
    if (
      !isRecord(corpo) ||
      typeof corpo.etapa !== "string" ||
      !ETAPAS_FUNIL.includes(corpo.etapa as (typeof ETAPAS_FUNIL)[number])
    ) {
      throw new AppError("VALIDATION_ERROR", "A etapa informada é inválida.", 400);
    }

    const repository = new SupabaseNegociacaoRepository(createAdminClient());
    await repository.atualizarEtapa(
      usuario.id,
      id,
      corpo.etapa as (typeof ETAPAS_FUNIL)[number],
    );
    return Response.json({ atualizado: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
