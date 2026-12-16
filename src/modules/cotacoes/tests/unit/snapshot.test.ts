import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { MemoriaCotacaoRepository } from "../../repositories/memoria-cotacao.repository";
import { catalogoOficial, clonarCatalogo } from "../fixtures/catalogo-oficial";

const entrada = {
  data: "2026-12-14",
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro" as const,
  marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.",
  ano_modelo: 2018,
  valor_fipe_centavos: 7_782_900,
  plano: "principal",
};

describe("R26 snapshot imutável", () => {
  it("preserva a cotação mesmo depois que a tabela comercial muda", async () => {
    const catalogo = clonarCatalogo();
    const resultadoOriginal = cotar(entrada, catalogo);
    const repositorio = new MemoriaCotacaoRepository();
    const snapshot = await repositorio.confirmar({
      autor: "vendedor.teste",
      resultado: resultadoOriginal,
    });

    const tabela = catalogo.tabelas.find((item) => item.id === "sudeste-2026-09-30");
    const faixa = tabela?.faixas.find(
      (item) =>
        item.categoria === "carro" &&
        item.fipe_de_centavos === 7_000_001 &&
        item.fipe_ate_centavos === 8_000_000,
    );
    if (!faixa) {
      throw new Error("Faixa do caso P01 ausente.");
    }
    faixa.mensalidades.principal = 1;

    const resultadoNovo = cotar(entrada, catalogo);
    const persistido = await repositorio.buscarPorNumero(snapshot.numero);

    expect(resultadoNovo.status).toBe("ok");
    expect(persistido?.resultado.status).toBe("ok");
    if (
      resultadoOriginal.status === "ok" &&
      resultadoNovo.status === "ok" &&
      persistido?.resultado.status === "ok"
    ) {
      expect(resultadoNovo.dados.planos.find((plano) => plano.plano === "principal")
        ?.mensalidade_original_centavos).toBe(1);
      expect(
        persistido.resultado.dados.planos.find((plano) => plano.plano === "principal")
          ?.mensalidade_original_centavos,
      ).toBe(
        resultadoOriginal.dados.planos.find((plano) => plano.plano === "principal")
          ?.mensalidade_original_centavos,
      );
    }
  });

  it("grava veículo fora da tabela sem planos e com o motivo", async () => {
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-007",
        uf: "SC",
        tipo: "carro",
        marca: "BYD",
        modelo: "Dolphin Mini GS (Elétrico)",
        ano_modelo: 2027,
        valor_fipe_centavos: 11_597_500,
      },
      catalogoOficial,
    );
    const repositorio = new MemoriaCotacaoRepository();
    const snapshot = await repositorio.confirmar({
      autor: "vendedor.teste",
      resultado,
    });

    expect(snapshot.resultado).toMatchObject({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });
    expect(snapshot.numero).toBe(1);
    expect(snapshot.autor).toBe("vendedor.teste");
  });
});
