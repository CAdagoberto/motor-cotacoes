import { describe, expect, it } from "vitest";
import { formatarReaisDigitando, reaisParaCentavos } from "./format";

describe("valor FIPE digitado", () => {
  it("separa os milhares com ponto conforme os dígitos entram", () => {
    expect(formatarReaisDigitando("1")).toBe("1");
    expect(formatarReaisDigitando("150")).toBe("150");
    expect(formatarReaisDigitando("1500")).toBe("1.500");
    expect(formatarReaisDigitando("15000")).toBe("15.000");
    expect(formatarReaisDigitando("1500000")).toBe("1.500.000");
  });

  it("mantém a vírgula e no máximo dois centavos", () => {
    expect(formatarReaisDigitando("15000,")).toBe("15.000,");
    expect(formatarReaisDigitando("15000,5")).toBe("15.000,5");
    expect(formatarReaisDigitando("15000,509")).toBe("15.000,50");
    expect(formatarReaisDigitando("R$ 15.000,50")).toBe("15.000,50");
  });

  it("converte o texto formatado para centavos", () => {
    expect(reaisParaCentavos("15.000")).toBe(1_500_000);
    expect(reaisParaCentavos("15.000,50")).toBe(1_500_050);
    expect(reaisParaCentavos("")).toBeNull();
  });
});
