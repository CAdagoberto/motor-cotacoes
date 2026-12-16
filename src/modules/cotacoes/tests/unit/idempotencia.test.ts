import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { montarSnapshotPersistido } from "../../domain/persistencia";
import { parseCotacaoInput } from "../../models/schemas/cotacao-input";
import { MemoriaCotacaoRepository } from "../../repositories/memoria-cotacao.repository";
import { catalogoOficial } from "../fixtures/catalogo-oficial";

const autor = { id: "user-a", nome: "Ana" };

function snapshotOficial() {
  const parsed = parseCotacaoInput({
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro",
    marca: "Hyundai",
    modelo: "Creta Attitude 1.6 16V Flex Aut.",
    ano_modelo: 2018,
    valor_fipe_centavos: 7_782_900,
    plano: "principal",
  });
  if (!parsed.ok) {
    throw new Error(parsed.mensagem);
  }

  return montarSnapshotPersistido(parsed.value, cotar(parsed.value, catalogoOficial));
}

describe("P12 idempotência", () => {
  it("a mesma chave não gera registro duplicado", async () => {
    const repositorio = new MemoriaCotacaoRepository();
    const snapshot = snapshotOficial();

    const primeira = await repositorio.confirmar({
      autor,
      dataComercial: "2026-12-14",
      snapshot,
      chaveIdempotencia: "req-1",
    });
    const segunda = await repositorio.confirmar({
      autor,
      dataComercial: "2026-12-14",
      snapshot,
      chaveIdempotencia: "req-1",
    });

    expect(segunda.id).toBe(primeira.id);
    expect(segunda.numero).toBe(primeira.numero);
    expect(await repositorio.listar()).toHaveLength(1);
  });

  it("chaves diferentes geram cotações distintas", async () => {
    const repositorio = new MemoriaCotacaoRepository();
    const snapshot = snapshotOficial();

    const primeira = await repositorio.confirmar({
      autor,
      dataComercial: "2026-12-14",
      snapshot,
      chaveIdempotencia: "req-1",
    });
    const segunda = await repositorio.confirmar({
      autor,
      dataComercial: "2026-12-14",
      snapshot,
      chaveIdempotencia: "req-2",
    });

    expect(segunda.id).not.toBe(primeira.id);
    expect(segunda.numero).toBe(primeira.numero + 1);
  });
});
