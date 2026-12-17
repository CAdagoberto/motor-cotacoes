import type { DadosNegociacaoRascunho, NegociacaoRascunho } from "../models/negociacao-rascunho";
import { SupabaseNegociacaoRascunhoRepository } from "../repositories/supabase-negociacao-rascunho.repository";

export class NegociacaoRascunhoService {
  constructor(private readonly repository: SupabaseNegociacaoRascunhoRepository) {}

  listar(usuarioId: string): Promise<NegociacaoRascunho[]> {
    return this.repository.listarPorUsuario(usuarioId);
  }

  buscar(usuarioId: string, rascunhoId: string): Promise<NegociacaoRascunho | null> {
    return this.repository.buscarPorId(usuarioId, rascunhoId);
  }

  criar(
    usuarioId: string,
    dados: DadosNegociacaoRascunho,
  ): Promise<NegociacaoRascunho> {
    return this.repository.criar(usuarioId, dados);
  }

  atualizar(
    usuarioId: string,
    rascunhoId: string,
    dados: DadosNegociacaoRascunho,
  ): Promise<NegociacaoRascunho> {
    return this.repository.atualizar(usuarioId, rascunhoId, dados);
  }

  remover(usuarioId: string, rascunhoId: string): Promise<void> {
    return this.repository.remover(usuarioId, rascunhoId);
  }
}
