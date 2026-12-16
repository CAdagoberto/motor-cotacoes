import { describe, expect, it } from "vitest";
import dados from "../../../../../dados.json";
import { cotar } from "../../domain/cotar";
import type { CotacaoResult } from "../../models/types/cotacao";
import { catalogoOficial } from "../fixtures/catalogo-oficial";

type CasoOficial = (typeof dados.casos_de_conferencia.casos)[number];

function conferirCaso(caso: CasoOficial, resultado: CotacaoResult) {
  expect(resultado.status, `${caso.id} status`).toBe(caso.esperado.status);

  if (caso.esperado.status === "fora_da_tabela") {
    expect(resultado.status).toBe("fora_da_tabela");
    if (resultado.status !== "fora_da_tabela") {
      return;
    }

    expect(resultado.regional).toBe(caso.esperado.regional);
    expect(resultado.tabela).toBe(caso.esperado.tabela);
    expect(resultado.categoria).toBe(caso.esperado.categoria);
    expect(resultado.motivo).toBe(caso.esperado.motivo);
    expect(resultado.teto_centavos).toBe(caso.esperado.teto_centavos);
    expect(resultado.cobre_desde).toBe(caso.esperado.cobre_desde);
    return;
  }

  expect(resultado.status).toBe("ok");
  if (resultado.status !== "ok" || caso.esperado.status !== "ok") {
    return;
  }

  const esperado = caso.esperado;
  const obtido = resultado.dados;
  const planosEsperados = esperado.planos ?? [];

  expect(obtido.regional.id).toBe(esperado.regional);
  expect(obtido.tabela.id).toBe(esperado.tabela);
  expect(obtido.categoria.id).toBe(esperado.categoria);
  expect([obtido.faixa.de_centavos, obtido.faixa.ate_centavos]).toEqual(esperado.faixa);
  expect(obtido.participacao).toEqual(esperado.participacao);
  expect(obtido.cobra_rastreador).toBe(esperado.cobra_rastreador);
  expect(obtido.adesao_final_centavos).toBe(esperado.adesao_final_centavos);
  expect(obtido.valida_ate).toBe(esperado.valida_ate);
  expect(obtido.planos).toHaveLength(planosEsperados.length);

  for (const planoEsperado of planosEsperados) {
    const planoObtido = obtido.planos.find((plano) => plano.plano === planoEsperado.plano);
    expect(planoObtido, `${caso.id} plano ${planoEsperado.plano}`).toBeDefined();
    if (!planoObtido) {
      continue;
    }

    expect(planoObtido.selecionado).toBe(planoEsperado.selecionado);
    expect(planoObtido.servicos).toHaveLength(planoEsperado.qtd_servicos);
    expect(planoObtido.adicionais_marcados).toEqual(planoEsperado.adicionais_marcados);
    expect(planoObtido.mensalidade_original_centavos).toBe(
      planoEsperado.mensalidade_original_centavos,
    );
    expect(planoObtido.adicionais_centavos).toBe(planoEsperado.adicionais_centavos);
    expect(planoObtido.mensalidade_final_centavos).toBe(planoEsperado.mensalidade_final_centavos);
    expect(planoObtido.adesao_original_centavos).toBe(planoEsperado.adesao_original_centavos);
    expect(planoObtido.adesao_final_centavos).toBe(planoEsperado.adesao_final_centavos);
  }
}

describe("casos oficiais de conferência", () => {
  for (const caso of dados.casos_de_conferencia.casos) {
    it(`${caso.id} ${caso.titulo}`, () => {
      const resultado = cotar(caso.entrada, catalogoOficial);
      conferirCaso(caso, resultado);
    });
  }
});
