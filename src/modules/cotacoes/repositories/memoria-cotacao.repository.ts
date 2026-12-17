import { motivoDoResultado } from "../domain/persistencia";
import { projetarCotacaoParaPainel } from "../domain/resumo-painel";
import type {
  CotacaoPersistida,
  CotacaoPainelResumo,
  CotacaoResumo,
  FiltroHistorico,
  NovaCotacaoPersistida,
} from "../models/types/historico";
import type { CotacaoRepository } from "./cotacao.repository";

export class MemoriaCotacaoRepository implements CotacaoRepository {
  private sequencia = 0;
  private readonly registros = new Map<string, CotacaoPersistida>();
  private readonly porChave = new Map<string, string>();
  private relogio: () => string;

  constructor(relogio: () => string = () => new Date().toISOString()) {
    this.relogio = relogio;
  }

  definirRelogio(relogio: () => string): void {
    this.relogio = relogio;
  }

  async confirmar(entrada: NovaCotacaoPersistida): Promise<CotacaoPersistida> {
    const chave = entrada.chaveIdempotencia?.trim();
    if (chave) {
      const existenteId = this.porChave.get(chave);
      if (existenteId) {
        const existente = this.registros.get(existenteId);
        if (existente) {
          return structuredClone(existente);
        }
      }
    }

    this.sequencia += 1;
    const registro: CotacaoPersistida = {
      id: crypto.randomUUID(),
      numero: this.sequencia,
      criado_em: this.relogio(),
      data_comercial: entrada.dataComercial,
      autor: entrada.autor,
      cliente_id: entrada.clienteId ?? null,
      status: entrada.snapshot.resultado.status,
      motivo: motivoDoResultado(entrada.snapshot.resultado) as CotacaoPersistida["motivo"],
      snapshot: structuredClone(entrada.snapshot),
    };
    this.registros.set(registro.id, registro);
    if (chave) {
      this.porChave.set(chave, registro.id);
    }
    return structuredClone(registro);
  }

  async buscarPorId(id: string): Promise<CotacaoPersistida | null> {
    const encontrado = this.registros.get(id);
    return encontrado ? structuredClone(encontrado) : null;
  }

  async buscarPorNumero(numero: number): Promise<CotacaoPersistida | null> {
    const encontrado = [...this.registros.values()].find((item) => item.numero === numero);
    return encontrado ? structuredClone(encontrado) : null;
  }

  async listar(filtro: FiltroHistorico = {}): Promise<CotacaoResumo[]> {
    return [...this.registros.values()]
      .filter((item) => {
        if (filtro.responsavelId && item.autor.id !== filtro.responsavelId) {
          return false;
        }
        if (filtro.clienteId && item.cliente_id !== filtro.clienteId) {
          return false;
        }
        if (filtro.status && item.status !== filtro.status) {
          return false;
        }
        if (filtro.motivo && item.motivo !== filtro.motivo) {
          return false;
        }
        if (filtro.de && item.criado_em < filtro.de) {
          return false;
        }
        if (filtro.ate && item.criado_em > filtro.ate) {
          return false;
        }
        if (filtro.dataInicial && item.data_comercial < filtro.dataInicial) {
          return false;
        }
        if (filtro.dataFinal && item.data_comercial > filtro.dataFinal) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.numero - a.numero)
      .slice(filtro.offset ?? 0, (filtro.offset ?? 0) + (filtro.limite ?? 50))
      .map((item) => ({
        id: item.id,
        numero: item.numero,
        criado_em: item.criado_em,
        data_comercial: item.data_comercial,
        autor: item.autor,
        cliente_id: item.cliente_id,
        status: item.status,
        motivo: item.motivo,
      }));
  }

  async listarPainel(responsavelId: string, limite: number): Promise<CotacaoPainelResumo[]> {
    return [...this.registros.values()]
      .filter((registro) => registro.autor.id === responsavelId)
      .sort((a, b) => b.numero - a.numero)
      .slice(0, limite)
      .map(projetarCotacaoParaPainel);
  }
}
