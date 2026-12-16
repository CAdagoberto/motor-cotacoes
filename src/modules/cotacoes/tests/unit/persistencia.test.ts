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

  it("preserva adicionais, serviços, adesão e cupom dos casos oficiais", () => {
    const casos = [
      {
        entrada: {
          data: "2026-12-14",
          base: "parceiros-a",
          uf: "GO",
          tipo: "carro" as const,
          marca: "Toyota",
          modelo: "ETIOS XLS Sedan 1.5 Flex 16V 4p Mec.",
          ano_modelo: 2014,
          valor_fipe_centavos: 4_298_500,
          plano: "essencial",
          adicionais: { essencial: ["vidros_75", "carro_reserva_mais_15_dias"] },
        },
      },
      {
        entrada: {
          data: "2026-12-14",
          base: "ligados-internos",
          uf: "PA",
          tipo: "carro" as const,
          marca: "VW - VolksWagen",
          modelo: "Polo Highline TSI 1.0 Flex 12V Aut.",
          ano_modelo: 2023,
          valor_fipe_centavos: 9_095_400,
          plano: "principal",
          cupom_pct: 10 as const,
        },
      },
    ];

    for (const caso of casos) {
      const parsed = parseCotacaoInput(caso.entrada);
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) {
        continue;
      }

      const resultado = cotar(parsed.value, catalogoOficial);
      const snapshot = montarSnapshotPersistido(parsed.value, resultado);
      expect(snapshot.resultado.status).toBe("ok");
      if (snapshot.resultado.status !== "ok") {
        continue;
      }

      const plano = snapshot.resultado.dados.planos.find(
        (item) => item.plano === parsed.value.plano,
      );
      expect(plano?.servicos.length).toBeGreaterThan(0);
      expect(plano?.servicos.every((servico) => servico.texto.length > 0)).toBe(true);
      expect(plano?.adesao_original_centavos).toBe(24_999);
      expect(plano?.adesao_final_centavos).toBe(24_999);
    }

    const comAdicionais = parseCotacaoInput(casos[0].entrada);
    const comCupom = parseCotacaoInput(casos[1].entrada);
    if (comAdicionais.ok) {
      const snapshot = montarSnapshotPersistido(
        comAdicionais.value,
        cotar(comAdicionais.value, catalogoOficial),
      );
      if (snapshot.resultado.status === "ok") {
        const essencial = snapshot.resultado.dados.planos.find((item) => item.plano === "essencial");
        expect(essencial?.adicionais_marcados).toEqual([
          "carro_reserva_mais_15_dias",
          "vidros_75",
        ]);
        expect(essencial?.mensalidade_final_centavos).toBe(26_094);
      }
    }
    if (comCupom.ok) {
      const snapshot = montarSnapshotPersistido(
        comCupom.value,
        cotar(comCupom.value, catalogoOficial),
      );
      expect(snapshot.entrada.cupom_pct).toBe(10);
      if (snapshot.resultado.status === "ok") {
        expect(snapshot.resultado.dados.cupom_pct).toBe(10);
        const principal = snapshot.resultado.dados.planos.find((item) => item.plano === "principal");
        expect(principal?.mensalidade_final_centavos).toBe(29_781);
      }
    }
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
