import { describe, expect, it } from "vitest";
import {
  parseNegociacaoRascunho,
  type DadosNegociacaoRascunho,
} from "../../models/negociacao-rascunho";

const RASCUNHO: DadosNegociacaoRascunho = {
  data: "2026-12-16",
  base: "base-1",
  uf: "SP",
  tipo: "carro",
  marca: "",
  modelo: "",
  ano: "",
  valor: "",
  etapa: "dados",
  planoSelecionado: "",
  adicionaisSelecionados: {},
  cupomSelecionado: "",
  adesoes: {},
};

describe("parseNegociacaoRascunho", () => {
  it("aceita o formulário parcialmente preenchido", () => {
    expect(parseNegociacaoRascunho(RASCUNHO)).toEqual(RASCUNHO);
  });

  it("recusa tipo de veículo e cupom não suportados", () => {
    expect(
      parseNegociacaoRascunho({
        ...RASCUNHO,
        tipo: "van",
      }),
    ).toBeNull();
    expect(
      parseNegociacaoRascunho({
        ...RASCUNHO,
        cupomSelecionado: "20",
      }),
    ).toBeNull();
  });

  it("recusa adicionais que não sejam listas de identificadores", () => {
    expect(
      parseNegociacaoRascunho({
        ...RASCUNHO,
        adicionaisSelecionados: { principal: "rastreador" },
      }),
    ).toBeNull();
  });
});
