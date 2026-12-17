import type {
  CotacaoPersistida,
  CotacaoPainelResumo,
  CotacaoResumo,
  FiltroHistorico,
  NovaCotacaoPersistida,
} from "../models/types/historico";

export interface CotacaoRepository {
  confirmar(entrada: NovaCotacaoPersistida): Promise<CotacaoPersistida>;
  buscarPorId(id: string): Promise<CotacaoPersistida | null>;
  buscarPorNumero(numero: number): Promise<CotacaoPersistida | null>;
  listar(filtro?: FiltroHistorico): Promise<CotacaoResumo[]>;
  listarPainel(responsavelId: string, limite: number): Promise<CotacaoPainelResumo[]>;
}
