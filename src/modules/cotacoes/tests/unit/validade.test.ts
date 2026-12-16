import { describe, expect, it } from "vitest";
import { calcularValidade } from "../../domain/rules/validade";

describe("R25 validade", () => {
  it("vence sete dias após a data da cotação", () => {
    expect(calcularValidade("2026-12-14")).toBe("2026-12-21");
    expect(calcularValidade("2026-09-25")).toBe("2026-10-02");
  });
});
