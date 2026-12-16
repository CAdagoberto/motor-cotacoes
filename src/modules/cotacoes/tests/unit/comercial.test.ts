import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { catalogoOficial, clonarCatalogo } from "../fixtures/catalogo-oficial";

const carroGoias = {
  data: "2026-12-14",
  base: "parceiros-a",
  uf: "GO",
  tipo: "carro" as const,
  marca: "Toyota",
  modelo: "ETIOS XLS Sedan 1.5 Flex 16V 4p Mec.",
  ano_modelo: 2014,
  valor_fipe_centavos: 4_298_500,
};

describe("R12 a R24 condições comerciais", () => {
  it("retorna plano_indisponivel quando o plano escolhido não aparece na faixa", () => {
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-041",
        uf: "BA",
        tipo: "carro",
        marca: "Jeep",
        modelo: "COMPASS SPORT T270 1.3 TB 4x2 Flex Aut.",
        ano_modelo: 2022,
        valor_fipe_centavos: 9_938_800,
        plano: "essencial",
      },
      catalogoOficial,
    );

    expect(resultado).toMatchObject({ status: "erro", codigo: "plano_indisponivel" });
  });

  it("ignora adicional que não é ofertado no plano", () => {
    const resultado = cotar(
      {
        ...carroGoias,
        plano: "essencial",
        adicionais: { essencial: ["adicional_inexistente"] },
      },
      catalogoOficial,
    );

    expect(resultado.status).toBe("ok");
    if (resultado.status === "ok") {
      const essencial = resultado.dados.planos.find((plano) => plano.plano === "essencial");
      expect(essencial?.adicionais_marcados).toEqual([]);
      expect(essencial?.mensalidade_final_centavos).toBe(essencial?.mensalidade_original_centavos);
    }
  });

  it("retorna adicionais_conflitantes quando dois adicionais se excluem", () => {
    const catalogo = clonarCatalogo();
    const vidros = catalogo.adicionais.find((item) => item.id === "vidros_75");
    const terceiros = catalogo.adicionais.find((item) => item.id === "terceiros_mais_20_mil");
    if (!vidros || !terceiros) {
      throw new Error("Adicionais oficiais ausentes.");
    }
    vidros.conflita_com = ["terceiros_mais_20_mil"];
    terceiros.conflita_com = ["vidros_75"];

    const resultado = cotar(
      {
        ...carroGoias,
        plano: "essencial",
        adicionais: { essencial: ["vidros_75", "terceiros_mais_20_mil"] },
      },
      catalogo,
    );

    expect(resultado).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it("retorna entrada_invalida para cupom diferente de 5, 10 ou 15", () => {
    const resultado = cotar({ ...carroGoias, cupom_pct: 7 }, catalogoOficial);
    expect(resultado).toMatchObject({ status: "erro", codigo: "entrada_invalida" });
  });

  it("aceita adesão combinada igual a zero e preserva a original", () => {
    const resultado = cotar(
      {
        ...carroGoias,
        plano: "essencial",
        adesoes: { essencial: 0 },
      },
      catalogoOficial,
    );

    expect(resultado.status).toBe("ok");
    if (resultado.status === "ok") {
      const essencial = resultado.dados.planos.find((plano) => plano.plano === "essencial");
      expect(essencial?.adesao_original_centavos).toBe(24_999);
      expect(essencial?.adesao_final_centavos).toBe(0);
      expect(resultado.dados.adesao_final_centavos).toBe(0);
    }
  });

  it("rejeita valores financeiros negativos", () => {
    const resultado = cotar({ ...carroGoias, valor_fipe_centavos: -1 }, catalogoOficial);
    expect(resultado).toMatchObject({ status: "erro", codigo: "entrada_invalida" });
  });
});
