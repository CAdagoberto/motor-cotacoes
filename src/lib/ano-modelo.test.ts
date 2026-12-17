import { describe, expect, it } from "vitest";
import { ehAnoZeroKm, resolverAnoModelo, rotuloAnoFipe } from "@/lib/ano-modelo";

describe("ano do modelo", () => {
  it("lê o ano quando a FIPE acrescenta o combustível", () => {
    expect(resolverAnoModelo("2024 Gasolina", "2026-12-17")).toBe(2024);
    expect(resolverAnoModelo("2018", "2026-12-17")).toBe(2018);
  });

  it("trata o código 32000 da FIPE como zero km no ano da cotação", () => {
    expect(rotuloAnoFipe("32000 Gasolina")).toBe("Zero km Gasolina");
    expect(rotuloAnoFipe("32000 Elétrico")).toBe("Zero km Elétrico");
    expect(rotuloAnoFipe("32000")).toBe("Zero km");
    expect(ehAnoZeroKm("32000 Gasolina")).toBe(true);
    expect(ehAnoZeroKm("32000")).toBe(true);
    expect(ehAnoZeroKm("Zero km Gasolina")).toBe(true);
    expect(resolverAnoModelo("32000 Gasolina", "2026-12-14")).toBe(2026);
    expect(resolverAnoModelo("32000", "2026-12-17")).toBe(2026);
    expect(resolverAnoModelo("Zero km Gasolina", "2026-09-25")).toBe(2026);
  });

  it("recusa um ano fora da faixa aceita pela cotação", () => {
    expect(resolverAnoModelo("3200", "2026-12-17")).toBeUndefined();
    expect(resolverAnoModelo("abc", "2026-12-17")).toBeUndefined();
  });
});
