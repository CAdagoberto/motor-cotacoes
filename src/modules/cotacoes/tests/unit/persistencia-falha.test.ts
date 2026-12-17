import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import { MemoriaCatalogoRepository } from "../../repositories/memoria-catalogo.repository";
import type { CotacaoRepository } from "../../repositories/cotacao.repository";
import type {
  CotacaoPainelResumo,
  CotacaoPersistida,
  CotacaoResumo,
} from "../../models/types/historico";
import { CotacaoService } from "../../services/cotacao.service";
import { catalogoOficial } from "../fixtures/catalogo-oficial";

class RepositorioQueFalha implements CotacaoRepository {
  async confirmar(): Promise<CotacaoPersistida> {
    throw new Error("banco indisponível");
  }

  async buscarPorId(): Promise<CotacaoPersistida | null> {
    return null;
  }

  async buscarPorNumero(): Promise<CotacaoPersistida | null> {
    return null;
  }

  async listar(): Promise<CotacaoResumo[]> {
    return [];
  }

  async listarPainel(): Promise<CotacaoPainelResumo[]> {
    return [];
  }
}

describe("P09 falha de persistência", () => {
  it("informa que a cotação não foi persistida e não devolve sucesso", async () => {
    const service = new CotacaoService(
      new MemoriaCatalogoRepository(catalogoOficial),
      new RepositorioQueFalha(),
    );

    await expect(
      service.confirmar(
        {
          placa: "ABC1D23",
          cliente: {
            nome: "Ana Silva",
            celular: "(11) 99999-1234",
            email: "ana@example.com",
          },
          data: "2026-12-14",
          base: "ligados-internos",
          uf: "SP",
          tipo: "carro",
          marca: "Hyundai",
          modelo: "Creta Attitude 1.6 16V Flex Aut.",
          ano_modelo: 2018,
          valor_fipe_centavos: 7_782_900,
          plano: "principal",
        },
        { id: "user-a", nome: "Ana" },
      ),
    ).rejects.toMatchObject({
      name: "AppError",
      message: "A cotação não foi persistida.",
    } satisfies Partial<AppError>);
  });
});
