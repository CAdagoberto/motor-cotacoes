import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { AppError } from "@/lib/errors/app-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { SupabaseNegociacaoRepository } from "@/modules/negociacoes";

export async function GET(request: Request) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    const termo = new URL(request.url).searchParams.get("q")?.trim() ?? "";
    if (termo.length < 2) {
      return Response.json({ clientes: [] });
    }
    if (termo.length > 100) {
      throw new AppError("VALIDATION_ERROR", "A busca deve ter até 100 caracteres.", 400);
    }

    const repository = new SupabaseNegociacaoRepository(createAdminClient());
    const clientes = await repository.buscarClientes(usuario.id, termo);
    return Response.json({ clientes });
  } catch (error) {
    return toErrorResponse(error);
  }
}
