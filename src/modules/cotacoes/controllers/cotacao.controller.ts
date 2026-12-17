import { AppError } from "@/lib/errors/app-error";
import type { CotacaoService } from "../services/cotacao.service";
import type { CotacaoResult } from "../models/types/cotacao";
import type {
  CotacaoPersistida,
  CotacaoResumo,
  FiltroHistorico,
  ResponsavelCotacao,
} from "../models/types/historico";

export type CotacaoHttpResponse = {
  status: number;
  body:
    | CotacaoResult
    | CotacaoPersistida
    | CotacaoResumo[]
    | {
        resultado: CotacaoResult;
        registro: CotacaoPersistida | null;
      };
};

export class CotacaoController {
  constructor(private readonly service: CotacaoService) {}

  async calcular(payload: unknown): Promise<CotacaoHttpResponse> {
    const resultado = await this.service.calcular(payload);
    return {
      status: resultado.status === "erro" ? 400 : 200,
      body: resultado,
    };
  }

  async confirmar(
    payload: unknown,
    autor: ResponsavelCotacao,
    clienteId?: string | null,
    chaveIdempotencia?: string,
    negociacaoId?: string | null,
  ): Promise<CotacaoHttpResponse> {
    if (!autor.id.trim()) {
      throw new AppError("UNAUTHORIZED", "É necessário estar autenticado.", 401);
    }

    const confirmacao = await this.service.confirmar(
      payload,
      autor,
      clienteId,
      chaveIdempotencia,
      negociacaoId,
    );
    return {
      status: confirmacao.resultado.status === "erro" ? 400 : 201,
      body: confirmacao,
    };
  }

  async listar(filtro: FiltroHistorico): Promise<CotacaoHttpResponse> {
    const registros = await this.service.listar(filtro);
    return { status: 200, body: registros };
  }

  async buscarPorId(id: string): Promise<CotacaoHttpResponse> {
    const registro = await this.service.buscarPorId(id);
    if (!registro) {
      throw new AppError("NOT_FOUND", "Cotação não encontrada.", 404);
    }
    return { status: 200, body: registro };
  }

  async buscarPorNumero(numero: number): Promise<CotacaoHttpResponse> {
    if (!Number.isInteger(numero) || numero <= 0) {
      throw new AppError("VALIDATION_ERROR", "O número da cotação é inválido.", 400);
    }

    const registro = await this.service.buscarPorNumero(numero);
    if (!registro) {
      throw new AppError("NOT_FOUND", "Cotação não encontrada.", 404);
    }
    return { status: 200, body: registro };
  }
}
