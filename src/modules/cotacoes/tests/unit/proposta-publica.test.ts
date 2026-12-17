import { afterEach, describe, expect, it } from "vitest";
import {
  analisarCodigoProposta,
  gerarCaminhoPropostaPublica,
  gerarCodigoProposta,
  gerarTokenProposta,
  obterPlanoSelecionadoParaProposta,
  validarTokenProposta,
} from "../../services/proposta-publica";
import type { PlanoCotado } from "../../models/types/cotacao";

const SECRET_ORIGINAL = process.env.SUPABASE_SECRET_KEY;

function plano(id: string, selecionado: boolean): PlanoCotado {
  return {
    plano: id,
    nome: id,
    selecionado,
    servicos: [],
    adicionais: [],
    adicionais_marcados: [],
    mensalidade_original_centavos: 100,
    adicionais_centavos: 0,
    cupom_pct: null,
    mensalidade_final_centavos: 100,
    adesao_original_centavos: 100,
    adesao_final_centavos: 100,
  };
}

afterEach(() => {
  if (SECRET_ORIGINAL === undefined) {
    delete process.env.SUPABASE_SECRET_KEY;
  } else {
    process.env.SUPABASE_SECRET_KEY = SECRET_ORIGINAL;
  }
});

describe("links públicos de proposta", () => {
  it("gera um código com data local de criação e número preenchido com zeros", () => {
    process.env.SUPABASE_SECRET_KEY = "chave-de-teste-nao-usar-em-producao";
    const registro = { criado_em: "2026-12-16T15:30:00.000Z", numero: 123 };

    expect(gerarCodigoProposta(registro)).toBe("20261216-000123");
    expect(analisarCodigoProposta("20261216-000123")).toEqual({
      data: "20261216",
      numero: 123,
    });
  });

  it("assina o código e rejeita tokens ou códigos inválidos", () => {
    process.env.SUPABASE_SECRET_KEY = "chave-de-teste-nao-usar-em-producao";
    const codigo = "20261216-000123";
    const token = gerarTokenProposta(codigo);

    expect(token).toHaveLength(43);
    expect(validarTokenProposta(codigo, token)).toBe(true);
    expect(validarTokenProposta(codigo, `${token.slice(0, -1)}x`)).toBe(false);
    expect(analisarCodigoProposta("20260230-000123")).toBeNull();
    expect(analisarCodigoProposta("20261216-123")).toBeNull();
  });

  it("monta o caminho público com código e token de acesso", () => {
    process.env.SUPABASE_SECRET_KEY = "chave-de-teste-nao-usar-em-producao";

    expect(
      gerarCaminhoPropostaPublica({
        criado_em: "2026-12-16T15:30:00.000Z",
        numero: 123,
      }),
    ).toMatch(/^\/proposta\/20261216-000123\/[A-Za-z0-9_-]{43}$/);
  });

  it("retorna somente o plano escolhido e não mostra comparação sem escolha", () => {
    const resultado = {
      status: "ok" as const,
      dados: {
        plano_escolhido: "principal",
        planos: [plano("essencial", false), plano("principal", true)],
      },
    };

    expect(obterPlanoSelecionadoParaProposta(resultado)).toMatchObject({
      plano: "principal",
      selecionado: true,
    });
    expect(
      obterPlanoSelecionadoParaProposta({
        status: "ok",
        dados: {
          plano_escolhido: null,
          planos: [plano("essencial", false), plano("principal", false)],
        },
      }),
    ).toBeNull();
  });
});
