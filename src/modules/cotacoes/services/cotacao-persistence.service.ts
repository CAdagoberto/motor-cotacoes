import type { CotacaoService } from "./cotacao.service";
import type { ResponsavelCotacao } from "../models/types/historico";

export class CotacaoPersistenceService {
  constructor(private readonly cotacaoService: CotacaoService) {}

  confirmar(
    input: unknown,
    autor: ResponsavelCotacao,
    clienteId?: string | null,
    chaveIdempotencia?: string,
  ) {
    return this.cotacaoService.confirmar(input, autor, clienteId, chaveIdempotencia);
  }
}
