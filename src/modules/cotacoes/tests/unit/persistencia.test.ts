import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { parseCotacaoInput } from "../../models/schemas/cotacao-input";
import {
  montarSnapshotPersistido,
  valoresEmCentavosInteiros,
} from "../../domain/persistencia";
import { catalogoOficial } from "../fixtures/catalogo-oficial";

const entradaOk = {
  data: "2026-09-25",
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro" as const,
  marca: "Mercedes-Benz",
  modelo: "CLA-200 Urban 1.6 TB 16V/Flex Aut.",
  ano_modelo: 2014,
  valor_fipe_centavos: 9_236_100,
};

const entradaFora = {
  data: "2026-12-14",
  base: "ligados-007",
  uf: "SC",
  tipo: "carro" as const,
  marca: "BYD",
  modelo: "Dolphin Mini GS (Elétrico)",
  ano_modelo: 2027,
  valor_fipe_centavos: 11_597_500,
};

describe("snapshot persistido", () => {
  it("preserva entrada, resultado, data comercial e valores em centavos", () => {
    const parsed = parseCotacaoInput(entradaOk);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }

    const resultado = cotar(parsed.value, catalogoOficial);
    const snapshot = montarSnapshotPersistido(parsed.value, resultado);

    expect(snapshot.entrada.data).toBe("2026-09-25");
    expect(snapshot.entrada.valor_fipe_centavos).toBe(9_236_100);
    expect(snapshot.resultado.status).toBe("ok");
    expect(valoresEmCentavosInteiros(snapshot)).toBe(true);

    if (snapshot.resultado.status === "ok") {
      expect(snapshot.resultado.dados.tabela.nome.length).toBeGreaterThan(0);
      expect(snapshot.resultado.dados.planos[0]?.servicos[0]?.texto.length).toBeGreaterThan(0);
      expect(snapshot.resultado.dados.planos[0]?.adesao_original_centavos).toBe(24_999);
    }
  });

  it("preserva veículo e motivo quando a cotação fica fora da tabela", () => {
    const parsed = parseCotacaoInput(entradaFora);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }

    const resultado = cotar(parsed.value, catalogoOficial);
    const snapshot = montarSnapshotPersistido(parsed.value, resultado);

    expect(snapshot.entrada.marca).toBe("BYD");
    expect(snapshot.entrada.modelo).toBe("Dolphin Mini GS (Elétrico)");
    expect(snapshot.resultado).toMatchObject({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });
  });

  it("recusa persistir resultado de erro ou valor financeiro fracionado", () => {
    const parsed = parseCotacaoInput(entradaOk);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }

    expect(() =>
      montarSnapshotPersistido(parsed.value, {
        status: "erro",
        codigo: "entrada_invalida",
        mensagem: "inválida",
      }),
    ).toThrow();

    expect(valoresEmCentavosInteiros({ valor_fipe_centavos: 10.5 })).toBe(false);
  });
});
