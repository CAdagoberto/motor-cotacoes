import { describe, expect, it } from "vitest";
import { normalizarTexto } from "../../domain/rules/normalizar";

describe("R07 normalização", () => {
  it("remove acentos, converte para maiúsculas e apaga o que não for letra ou número", () => {
    expect(normalizarTexto("VW - VolksWagen")).toBe("VWVOLKSWAGEN");
    expect(normalizarTexto("Toro Freedom 2.0 16V")).toBe("TOROFREEDOM2016V");
    expect(normalizarTexto("CITROËN")).toBe("CITROEN");
  });
});
