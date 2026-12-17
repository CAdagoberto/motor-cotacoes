import type { CotacaoHistoryService } from "../services/cotacao-history.service";
import type { FiltroHistorico } from "../models/types/historico";

export class CotacaoHistoryController {
  constructor(private readonly historyService: CotacaoHistoryService) {}

  async listar(usuarioId: string, filtro: FiltroHistorico) {
    const registros = await this.historyService.listar(usuarioId, filtro);
    return { status: 200, body: registros };
  }

  async listarPainel(usuarioId: string, limite?: number) {
    const registros = await this.historyService.listarPainel(usuarioId, limite);
    return { status: 200, body: registros };
  }

  async buscarPorId(usuarioId: string, id: string) {
    const registro = await this.historyService.buscarPorId(usuarioId, id);
    return { status: 200, body: registro };
  }

  async buscarPorNumero(usuarioId: string, numero: number) {
    const registro = await this.historyService.buscarPorNumero(usuarioId, numero);
    return { status: 200, body: registro };
  }
}
