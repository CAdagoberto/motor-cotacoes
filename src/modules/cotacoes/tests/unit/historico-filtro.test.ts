import { describe, expect, it } from "vitest";
import { parseFiltroHistorico } from "../../models/schemas/historico-filtro";

describe("validação dos parâmetros de consulta", () => {
  it("converte página e limite para offset", () => {
    const filtro = parseFiltroHistorico(
      new URLSearchParams("pagina=3&limite=10&status=ok"),
    );

    expect(filtro).toMatchObject({
      status: "ok",
      limite: 10,
      offset: 20,
    });
  });

  it("aceita período comercial e ignora status inválido", () => {
    const filtro = parseFiltroHistorico(
      new URLSearchParams("status=erro&data_inicial=2026-12-01&data_final=2026-12-31"),
    );

    expect(filtro.status).toBeUndefined();
    expect(filtro.dataInicial).toBe("2026-12-01");
    expect(filtro.dataFinal).toBe("2026-12-31");
  });
});
