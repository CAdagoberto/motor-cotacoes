import { describe, expect, it } from "vitest";
import {
  aplicarCupom,
  percentualDe,
} from "../../domain/calculators/arredondar";

describe("R17 arredondamento de meio centavo para cima", () => {
  it("arredonda 7% de R$ 25.801,50 para R$ 1.806,11", () => {
    expect(percentualDe(2_580_150, 700)).toBe(180_611);
  });

  it("arredonda o cupom de 10% em R$ 264,67 para R$ 238,20", () => {
    expect(aplicarCupom(26_467, 10)).toBe(23_820);
  });

  it("mantém o valor quando a divisão é exata", () => {
    expect(percentualDe(7_782_900, 700)).toBe(544_803);
  });
});
