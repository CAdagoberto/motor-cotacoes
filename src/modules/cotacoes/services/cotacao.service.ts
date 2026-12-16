import { cotar } from "../domain/cotar";
import type { CatalogoRepository } from "../repositories/catalogo.repository";
import type { CotacaoRepository } from "../repositories/cotacao.repository";
import type { CotacaoResult, SnapshotCotacao } from "../models/types/cotacao";

export class CotacaoService {
  constructor(
    private readonly catalogoRepository: CatalogoRepository,
    private readonly cotacaoRepository: CotacaoRepository,
  ) {}

  async calcular(input: unknown): Promise<CotacaoResult> {
    const catalogo = await this.catalogoRepository.carregar();
    return cotar(input, catalogo);
  }

  async confirmar(input: unknown, autor: string): Promise<{
    resultado: CotacaoResult;
    snapshot: SnapshotCotacao | null;
  }> {
    const resultado = await this.calcular(input);

    if (resultado.status === "erro") {
      return { resultado, snapshot: null };
    }

    const snapshot = await this.cotacaoRepository.confirmar({
      autor,
      resultado,
    });

    return { resultado, snapshot };
  }
}
