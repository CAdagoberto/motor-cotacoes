import { describe, expect, it } from "vitest";
import {
  destinoAposLogin,
  ehEntradaSimulacao,
  proximoLogin,
  ROTA_NEGOCIACAO,
  ROTA_SIMULACAO,
} from "@/lib/destino-apos-login";

describe("destino após o login", () => {
  it("leva a URL alternativa da negociação para a simulação", () => {
    expect(destinoAposLogin(ROTA_NEGOCIACAO)).toBe(ROTA_SIMULACAO);
    expect(proximoLogin(ROTA_NEGOCIACAO, "")).toBe(ROTA_SIMULACAO);
    expect(ehEntradaSimulacao(destinoAposLogin(ROTA_NEGOCIACAO))).toBe(true);
  });

  it("preserva o retorno para a nova simulação e recusa destino externo", () => {
    expect(destinoAposLogin("/negociacoes/nova")).toBe("/negociacoes/nova");
    expect(destinoAposLogin("/cotacoes")).toBe("/cotacoes");
    expect(destinoAposLogin("https://exemplo.com")).toBe("/");
    expect(destinoAposLogin("//exemplo.com")).toBe("/");
    expect(destinoAposLogin("/login")).toBe("/");
    expect(proximoLogin("/", "")).toBeNull();
  });
});
