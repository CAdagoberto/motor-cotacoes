import { AppError } from "@/lib/errors/app-error";
import { createClient } from "@/lib/supabase/server";
import { resolverResponsavel, type UsuarioAutenticado } from "../domain/responsavel";
import type { ResponsavelCotacao } from "@/modules/cotacoes/models/types/historico";

export async function obterUsuarioAutenticado(): Promise<UsuarioAutenticado> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new AppError("UNAUTHORIZED", "É necessário estar autenticado.", 401);
  }

  return {
    id: data.user.id,
    email: data.user.email,
  };
}

export async function obterResponsavelAutenticado(): Promise<ResponsavelCotacao> {
  const usuario = await obterUsuarioAutenticado();
  return resolverResponsavel(usuario);
}
