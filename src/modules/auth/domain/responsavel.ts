import { AppError } from "@/lib/errors/app-error";
import type { ResponsavelCotacao } from "@/modules/cotacoes/models/types/historico";

export type UsuarioAutenticado = {
  id: string;
  email?: string | null;
};

export function resolverResponsavel(
  usuario: UsuarioAutenticado | null,
): ResponsavelCotacao {
  if (!usuario?.id) {
    throw new AppError("UNAUTHORIZED", "É necessário estar autenticado para registrar a cotação.", 401);
  }

  return {
    id: usuario.id,
    nome: usuario.email?.trim() || usuario.id,
  };
}
