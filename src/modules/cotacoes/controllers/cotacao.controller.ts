import { AppError } from "@/lib/errors/app-error";
import type { CotacaoService } from "../services/cotacao.service";
import type { CotacaoResult, SnapshotCotacao } from "../models/types/cotacao";

export type CotacaoHttpResponse = {
  status: number;
  body:
    | CotacaoResult
    | {
        resultado: CotacaoResult;
        snapshot: SnapshotCotacao | null;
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

  async confirmar(payload: unknown, autor: string): Promise<CotacaoHttpResponse> {
    if (!autor.trim()) {
      throw new AppError("VALIDATION_ERROR", "O autor da cotação é obrigatório.", 400);
    }

    const confirmacao = await this.service.confirmar(payload, autor.trim());
    return {
      status: confirmacao.resultado.status === "erro" ? 400 : 201,
      body: confirmacao,
    };
  }
}
