import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { identificarVeiculo } from "../../domain/rules/veiculo";
import { catalogoOficial, clonarCatalogo } from "../fixtures/catalogo-oficial";

const listaSul = catalogoOficial.listas_de_veiculos["sul-2026-09-30"];

describe("R05 a R11 identificação do veículo", () => {
  it("faz correspondência exata de versão", () => {
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-internos",
        uf: "SP",
        tipo: "carro",
        marca: "Hyundai",
        modelo: "Creta Attitude 1.6 16V Flex Aut.",
        ano_modelo: 2018,
        valor_fipe_centavos: 7_782_900,
      },
      catalogoOficial,
    );

    expect(resultado.status).toBe("ok");
    if (resultado.status === "ok") {
      expect(resultado.dados.categoria.id).toBe("carro");
      expect(resultado.dados.veiculo.correspondencia).toBe("versao");
    }
  });

  it("faz correspondência por família e escolhe o prefixo mais longo", () => {
    const identificado = identificarVeiculo(
      listaSul,
      catalogoOficial.categorias,
      "carro",
      "VW - VolksWagen",
      "Gol City (Trend) 1.0 Mi Total Flex 8V 4p",
    );

    expect(identificado && "categoria" in identificado && identificado.categoria.id).toBe("carro");
  });

  it("usa o menor desempate quando famílias empatam entre categorias", () => {
    const catalogo = clonarCatalogo();
    const lista = catalogo.listas_de_veiculos["sudeste-2026-09-30"];
    lista.carro.push({
      marca: "MARCAEMPATE",
      ano_minimo: null,
      familias: ["MODELOX"],
      versoes: [],
    });
    lista.importado.push({
      marca: "MARCAEMPATE",
      ano_minimo: null,
      familias: ["MODELOX"],
      versoes: [],
    });

    const identificado = identificarVeiculo(
      lista,
      catalogo.categorias,
      "carro",
      "MarcaEmpate",
      "ModeloX 1.0",
    );

    expect(identificado && "categoria" in identificado && identificado.categoria.id).toBe(
      "importado",
    );
  });

  it("retorna nao_coberto quando o modelo não está na lista da tabela", () => {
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

    expect(resultado).toMatchObject({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });
  });

  it("retorna ano_nao_coberto quando o ano está abaixo do mínimo da marca", () => {
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-071",
        uf: "PR",
        tipo: "carro",
        marca: "Ford",
        modelo: "Ka 1.0",
        ano_modelo: 1990,
        valor_fipe_centavos: 1_000_000,
      },
      catalogoOficial,
    );

    expect(resultado).toMatchObject({
      status: "fora_da_tabela",
      motivo: "ano_nao_coberto",
      cobre_desde: 1993,
    });
  });

  it("não valida o ano quando ele não é informado", () => {
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-071",
        uf: "PR",
        tipo: "carro",
        marca: "Ford",
        modelo: "Ka 1.0",
        valor_fipe_centavos: 1_000_000,
      },
      catalogoOficial,
    );

    expect(resultado.status).toBe("ok");
  });

  it("aceita o valor FIPE exatamente no limite inferior e no superior da faixa", () => {
    const inferior = cotar(
      {
        data: "2026-12-14",
        base: "ligados-071",
        uf: "PR",
        tipo: "carro",
        marca: "Renault",
        modelo: "Clio Authentique Hi-Flex 1.0 16V 5p",
        ano_modelo: 2006,
        valor_fipe_centavos: 0,
      },
      catalogoOficial,
    );
    const superior = cotar(
      {
        data: "2026-12-14",
        base: "ligados-071",
        uf: "PR",
        tipo: "carro",
        marca: "Renault",
        modelo: "Clio Authentique Hi-Flex 1.0 16V 5p",
        ano_modelo: 2006,
        valor_fipe_centavos: 1_500_000,
      },
      catalogoOficial,
    );

    expect(inferior.status).toBe("ok");
    expect(superior.status).toBe("ok");
    if (inferior.status === "ok" && superior.status === "ok") {
      expect(inferior.dados.faixa).toEqual({ de_centavos: 0, ate_centavos: 1_500_000 });
      expect(superior.dados.faixa).toEqual({ de_centavos: 0, ate_centavos: 1_500_000 });
    }
  });

  it("retorna acima_do_teto sem ajustar o valor FIPE", () => {
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-internos",
        uf: "SP",
        tipo: "carro",
        marca: "BMW",
        modelo: "X2 SDRIVE 20i 2.0/2.0 TB A. Flex 16V Aut",
        ano_modelo: 2021,
        valor_fipe_centavos: 16_736_800,
      },
      catalogoOficial,
    );

    expect(resultado).toMatchObject({
      status: "fora_da_tabela",
      motivo: "acima_do_teto",
      teto_centavos: 15_000_000,
    });
  });

  it("retorna sem_faixa para caminhão, que não possui faixas", () => {
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-internos",
        uf: "SP",
        tipo: "caminhao",
        marca: "Volvo",
        modelo: "FH 540",
        valor_fipe_centavos: 50_000_000,
      },
      catalogoOficial,
    );

    expect(resultado).toMatchObject({
      status: "fora_da_tabela",
      motivo: "sem_faixa",
      categoria: "caminhao",
    });
  });
});
