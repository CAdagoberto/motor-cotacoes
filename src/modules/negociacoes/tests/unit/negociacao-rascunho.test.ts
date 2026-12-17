import { describe, expect, it } from "vitest";
import {
  parseNegociacaoRascunho,
  type DadosNegociacaoRascunho,
} from "../../models/negociacao-rascunho";

const RASCUNHO: DadosNegociacaoRascunho = {
  clienteNome: "Ana Silva",
  clienteCelular: "(11) 99999-1234",
  clienteEmail: "ana@example.com",
  clienteId: "",
  negociacaoId: "",
  placa: "ABC1D23",
  data: "2026-12-16",
  base: "base-1",
  uf: "SP",
  tipo: "carro",
  marca: "",
  modelo: "",
  ano: "",
  valor: "",
  etapa: "dados",
  reabrindoCotacao: false,
  planoSelecionado: "",
  adicionaisSelecionados: {},
  cupomSelecionado: "",
  adesoes: {},
};

describe("parseNegociacaoRascunho", () => {
  it("aceita o formulário parcialmente preenchido", () => {
    expect(parseNegociacaoRascunho(RASCUNHO)).toEqual(RASCUNHO);
  });

  it("recupera rascunhos antigos sem dados do cliente", () => {
    const rascunhoAntigo: Record<string, unknown> = { ...RASCUNHO };
    delete rascunhoAntigo.clienteNome;
    delete rascunhoAntigo.clienteCelular;
    delete rascunhoAntigo.clienteEmail;
    delete rascunhoAntigo.clienteId;
    delete rascunhoAntigo.negociacaoId;
    delete rascunhoAntigo.placa;

    expect(parseNegociacaoRascunho(rascunhoAntigo)).toMatchObject({
      clienteNome: "",
      clienteCelular: "",
      clienteEmail: "",
      clienteId: "",
      negociacaoId: "",
      placa: "",
    });
  });

  it("trata rascunhos anteriores ao modo de retomada como novas cotações", () => {
    const rascunhoAntigo: Record<string, unknown> = { ...RASCUNHO };
    delete rascunhoAntigo.reabrindoCotacao;

    expect(parseNegociacaoRascunho(rascunhoAntigo)?.reabrindoCotacao).toBe(false);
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
