import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { identificarRegionalPorUf, resolverRegionalEBase } from "../../domain/rules/regional";
import { selecionarTabelaVigente } from "../../domain/rules/tabela";
import { catalogoOficial, clonarCatalogo } from "../fixtures/catalogo-oficial";

const entradaBase = {
  data: "2026-12-14",
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro" as const,
  marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.",
  ano_modelo: 2018,
  valor_fipe_centavos: 7_782_900,
};

describe("R01 a R04 contexto comercial", () => {
  it("identifica a regional pela UF, ignorando maiúsculas", () => {
    expect(identificarRegionalPorUf(catalogoOficial, "sp")?.id).toBe("sudeste");
  });

  it("retorna uf_sem_regional quando a UF não está mapeada", () => {
    const resultado = cotar({ ...entradaBase, uf: "XX" }, catalogoOficial);
    expect(resultado).toMatchObject({ status: "erro", codigo: "uf_sem_regional" });
  });

  it("exige UF quando a base atende mais de uma regional", () => {
    const resultado = cotar({ ...entradaBase, uf: undefined }, catalogoOficial);
    expect(resultado).toMatchObject({ status: "erro", codigo: "uf_obrigatoria" });
  });

  it("usa a única regional da base quando a UF é omitida", () => {
    const catalogo = clonarCatalogo();
    catalogo.bases.push({
      id: "base-unica",
      nome: "Base única",
      publico: "interno",
      regionais: ["sudeste"],
    });

    const resolucao = resolverRegionalEBase(catalogo, "base-unica");
    expect(resolucao.ok && resolucao.regional.id).toBe("sudeste");
  });

  it("retorna base_inexistente quando a base não existe", () => {
    const resultado = cotar({ ...entradaBase, base: "base-fantasma" }, catalogoOficial);
    expect(resultado).toMatchObject({ status: "erro", codigo: "base_inexistente" });
  });

  it("retorna regional_fora_da_base quando a base não atende a regional", () => {
    const catalogo = clonarCatalogo();
    catalogo.bases.push({
      id: "base-sul",
      nome: "Base Sul",
      publico: "interno",
      regionais: ["sul"],
    });

    const resultado = cotar({ ...entradaBase, base: "base-sul", uf: "SP" }, catalogo);
    expect(resultado).toMatchObject({ status: "erro", codigo: "regional_fora_da_base" });
  });

  it("seleciona a tabela vigente na data, inclusive nas pontas", () => {
    expect(selecionarTabelaVigente(catalogoOficial.tabelas, "sudeste", "2026-09-18")?.id).toBe(
      "sudeste-2026-09-18",
    );
    expect(selecionarTabelaVigente(catalogoOficial.tabelas, "sudeste", "2026-09-29")?.id).toBe(
      "sudeste-2026-09-18",
    );
    expect(selecionarTabelaVigente(catalogoOficial.tabelas, "sudeste", "2026-09-30")?.id).toBe(
      "sudeste-2026-09-30",
    );
  });

  it("escolhe a tabela de maior vigente_de quando houver sobreposição", () => {
    const catalogo = clonarCatalogo();
    const atual = catalogo.tabelas.find((tabela) => tabela.id === "sudeste-2026-09-30");
    if (!atual) {
      throw new Error("Tabela sudeste atual ausente.");
    }

    catalogo.tabelas.push({
      ...structuredClone(atual),
      id: "sudeste-sobreposta",
      vigente_de: "2026-10-01",
      vigente_ate: null,
    });

    expect(selecionarTabelaVigente(catalogo.tabelas, "sudeste", "2026-12-14")?.id).toBe(
      "sudeste-sobreposta",
    );
  });

  it("retorna sem_tabela_vigente quando nenhuma tabela cobre a data", () => {
    const resultado = cotar({ ...entradaBase, data: "2026-01-01" }, catalogoOficial);
    expect(resultado).toMatchObject({ status: "erro", codigo: "sem_tabela_vigente" });
  });
});
