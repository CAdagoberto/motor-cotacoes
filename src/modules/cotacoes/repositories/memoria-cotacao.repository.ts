import { montarSnapshot } from "../domain/snapshot";
import type { SnapshotCotacao } from "../models/types/cotacao";
import type { CotacaoRepository, NovaCotacaoPersistida } from "./cotacao.repository";

export class MemoriaCotacaoRepository implements CotacaoRepository {
  private sequencia = 0;
  private readonly registros = new Map<number, SnapshotCotacao>();

  async confirmar(entrada: NovaCotacaoPersistida): Promise<SnapshotCotacao> {
    this.sequencia += 1;
    const snapshot = montarSnapshot({
      numero: this.sequencia,
      criadoEm: new Date().toISOString(),
      autor: entrada.autor,
      resultado: entrada.resultado,
    });
    this.registros.set(snapshot.numero, snapshot);
    return structuredClone(snapshot);
  }

  async buscarPorNumero(numero: number): Promise<SnapshotCotacao | null> {
    const encontrado = this.registros.get(numero);
    return encontrado ? structuredClone(encontrado) : null;
  }
}
