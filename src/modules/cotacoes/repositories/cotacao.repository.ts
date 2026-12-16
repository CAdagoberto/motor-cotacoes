import type { CotacaoResult, SnapshotCotacao } from "../models/types/cotacao";

export type NovaCotacaoPersistida = {
  autor: string;
  resultado: CotacaoResult;
};

export interface CotacaoRepository {
  confirmar(entrada: NovaCotacaoPersistida): Promise<SnapshotCotacao>;
  buscarPorNumero(numero: number): Promise<SnapshotCotacao | null>;
}
