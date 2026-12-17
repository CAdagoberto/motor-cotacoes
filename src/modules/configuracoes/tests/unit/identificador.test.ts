import { describe, expect, it } from "vitest";
import {
  identificadorCatalogoValido,
  identificadorFaixaValido,
} from "../../domain/identificador";

describe("identificadores da configuração", () => {
  it("aceita os códigos já usados no catálogo", () => {
    expect(identificadorCatalogoValido("sudeste-2026-09-30")).toBe(true);
    expect(identificadorCatalogoValido("caminhonete_especial")).toBe(true);
  });

  it("aceita o código composto das faixas importadas", () => {
    expect(identificadorFaixaValido("sudeste-2026-09-30:carro:0:1500000")).toBe(true);
    expect(identificadorCatalogoValido("sudeste-2026-09-30:carro:0:1500000")).toBe(false);
  });

  it("recusa caracteres fora do padrão", () => {
    expect(identificadorFaixaValido("faixa com espaço")).toBe(false);
    expect(identificadorFaixaValido("faixa/1")).toBe(false);
  });
});
