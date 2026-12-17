import { AppError } from "@/lib/errors/app-error";
import type { CotacaoRepository } from "../repositories/cotacao.repository";
import type {
  CotacaoPersistida,
  CotacaoPainelResumo,
  CotacaoResumo,
  FiltroHistorico,
} from "../models/types/historico";

export class CotacaoHistoryService {
  constructor(private readonly cotacaoRepository: CotacaoRepository) {}

  async listar(usuarioId: string, filtro: FiltroHistorico = {}): Promise<CotacaoResumo[]> {
    if (filtro.responsavelId && filtro.responsavelId !== usuarioId) {
      throw new AppError("FORBIDDEN", "Não é permitido consultar cotações de outra conta.", 403);
    }

    return this.cotacaoRepository.listar({
      ...filtro,
      responsavelId: usuarioId,
    });
  }

  async listarPainel(usuarioId: string, limite = 8): Promise<CotacaoPainelResumo[]> {
    return this.cotacaoRepository.listarPainel(usuarioId, limite);
  }

  async buscarPorId(usuarioId: string, id: string): Promise<CotacaoPersistida> {
    const registro = await this.cotacaoRepository.buscarPorId(id);
    return this.exigirDoUsuario(usuarioId, registro);
  }

  async buscarPorNumero(usuarioId: string, numero: number): Promise<CotacaoPersistida> {
    if (!Number.isInteger(numero) || numero <= 0) {
      throw new AppError("VALIDATION_ERROR", "O número da cotação é inválido.", 400);
    }

    const registro = await this.cotacaoRepository.buscarPorNumero(numero);
    return this.exigirDoUsuario(usuarioId, registro);
  }

  private exigirDoUsuario(
    usuarioId: string,
    registro: CotacaoPersistida | null,
  ): CotacaoPersistida {
    if (!registro || registro.autor.id !== usuarioId) {
      throw new AppError("NOT_FOUND", "Cotação não encontrada.", 404);
    }

    return registro;
  }
}
