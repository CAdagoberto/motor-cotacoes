import type { DadosNegociacaoRascunho, NegociacaoRascunho } from "../models/negociacao-rascunho";
import { SupabaseNegociacaoRascunhoRepository } from "../repositories/supabase-negociacao-rascunho.repository";

export class NegociacaoRascunhoService {
  constructor(private readonly repository: SupabaseNegociacaoRascunhoRepository) {}

  buscar(usuarioId: string): Promise<NegociacaoRascunho | null> {
    return this.repository.buscarPorUsuario(usuarioId);
  }

  salvar(
    usuarioId: string,
    dados: DadosNegociacaoRascunho,
  ): Promise<NegociacaoRascunho> {
    return this.repository.salvar(usuarioId, dados);
  }

  remover(usuarioId: string): Promise<void> {
    return this.repository.removerPorUsuario(usuarioId);
  }
}
