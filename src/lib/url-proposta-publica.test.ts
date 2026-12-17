import { describe, expect, it } from "vitest";
import {
  caminhoPropostaPublica,
  ORIGEM_APP_PUBLICADO,
  urlCompletaPropostaPublica,
} from "./url-proposta-publica";

describe("url completa da proposta pública", () => {
  it("monta o link publicado a partir do caminho relativo", () => {
    expect(urlCompletaPropostaPublica("/proposta/20261216-000001/token")).toBe(
      `${ORIGEM_APP_PUBLICADO}/proposta/20261216-000001/token`,
    );
  });

  it("substitui a origem local pela origem publicada", () => {
    expect(
      urlCompletaPropostaPublica(
        "http://localhost:3000/proposta/20261216-000001/token",
      ),
    ).toBe(`${ORIGEM_APP_PUBLICADO}/proposta/20261216-000001/token`);
  });

  it("preserva o caminho relativo para abrir a proposta no ambiente atual", () => {
    expect(
      caminhoPropostaPublica(
        "https://motor-cotacoes-vert.vercel.app/proposta/20261216-000001/token",
      ),
    ).toBe("/proposta/20261216-000001/token");
  });
});
