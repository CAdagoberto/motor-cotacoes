import { AppError } from "@/lib/errors/app-error";
import { cotar } from "../domain/cotar";
import { montarSnapshotPersistido } from "../domain/persistencia";
import { parseCotacaoInput } from "../models/schemas/cotacao-input";
import type { CatalogoRepository } from "../repositories/catalogo.repository";
import type { CotacaoRepository } from "../repositories/cotacao.repository";
import type { CotacaoResult } from "../models/types/cotacao";
import type {
  CotacaoPersistida,
  CotacaoResumo,
  FiltroHistorico,
  ResponsavelCotacao,
} from "../models/types/historico";

export class CotacaoService {
  constructor(
    private readonly catalogoRepository: CatalogoRepository,
    private readonly cotacaoRepository: CotacaoRepository,
  ) {}

  async calcular(input: unknown): Promise<CotacaoResult> {
    const catalogo = await this.catalogoRepository.carregar();
    return cotar(input, catalogo);
  }

  async confirmar(
    input: unknown,
    autor: ResponsavelCotacao,
    clienteId?: string | null,
    chaveIdempotencia?: string,
    negociacaoId?: string | null,
  ): Promise<{
    resultado: CotacaoResult;
    registro: CotacaoPersistida | null;
  }> {
    const parsed = parseCotacaoInput(input, {
      clienteObrigatorio: true,
      identificacaoVeiculoObrigatoria: true,
    });
    if (!parsed.ok) {
      return {
        resultado: {
          status: "erro",
          codigo: "entrada_invalida",
          mensagem: parsed.mensagem,
        },
        registro: null,
      };
    }

    const resultado = await this.calcular(parsed.value);
    if (resultado.status === "erro") {
      return { resultado, registro: null };
    }

    try {
      const registro = await this.cotacaoRepository.confirmar({
        autor,
        clienteId,
        negociacaoId,
        dataComercial: parsed.value.data,
        snapshot: montarSnapshotPersistido(parsed.value, resultado),
        chaveIdempotencia,
      });

      return { resultado, registro };
    } catch (error) {
      throw new AppError("UPSTREAM_UNAVAILABLE", "A cotação não foi persistida.", 503, {
        expose: true,
        cause: error,
      });
    }
  }

  async listar(filtro?: FiltroHistorico): Promise<CotacaoResumo[]> {
    return this.cotacaoRepository.listar(filtro);
  }

  async buscarPorId(id: string): Promise<CotacaoPersistida | null> {
    return this.cotacaoRepository.buscarPorId(id);
  }

  async buscarPorNumero(numero: number): Promise<CotacaoPersistida | null> {
    return this.cotacaoRepository.buscarPorNumero(numero);
  }
}
