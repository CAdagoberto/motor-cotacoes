import { AppError } from "@/lib/errors/app-error";
import { createClient } from "@/lib/supabase/server";
import { resolverPerfil } from "../domain/perfil";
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
    perfil: resolverPerfil(data.user.app_metadata?.perfil ?? data.user.app_metadata?.role),
  };
}

export async function obterAdministradorAutenticado(): Promise<UsuarioAutenticado> {
  const usuario = await obterUsuarioAutenticado();

  if (usuario.perfil !== "administrador") {
    throw new AppError("FORBIDDEN", "A configuração é restrita ao administrador.", 403);
  }

  return usuario;
}

export async function obterResponsavelAutenticado(): Promise<ResponsavelCotacao> {
  const usuario = await obterUsuarioAutenticado();
  return resolverResponsavel(usuario);
}
