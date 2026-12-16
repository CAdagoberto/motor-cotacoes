import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { montarSnapshotPersistido } from "../../domain/persistencia";
import { parseCotacaoInput } from "../../models/schemas/cotacao-input";
import { MemoriaCotacaoRepository } from "../../repositories/memoria-cotacao.repository";
import { CotacaoHistoryService } from "../../services/cotacao-history.service";
import { catalogoOficial } from "../fixtures/catalogo-oficial";

const autorA = { id: "user-a", nome: "Ana" };
const autorB = { id: "user-b", nome: "Bruno" };

async function gravar(
  repositorio: MemoriaCotacaoRepository,
  autor: { id: string; nome: string },
) {
  const parsed = parseCotacaoInput({
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro",
    marca: "Hyundai",
    modelo: "Creta Attitude 1.6 16V Flex Aut.",
    ano_modelo: 2018,
    valor_fipe_centavos: 7_782_900,
  });
  if (!parsed.ok) {
    throw new Error(parsed.mensagem);
  }

  return repositorio.confirmar({
    autor,
    dataComercial: parsed.value.data,
    snapshot: montarSnapshotPersistido(parsed.value, cotar(parsed.value, catalogoOficial)),
  });
}

describe("autorização do histórico", () => {
  it("lista somente as cotações do usuário autenticado", async () => {
    const repositorio = new MemoriaCotacaoRepository();
    await gravar(repositorio, autorA);
    await gravar(repositorio, autorB);
    const historico = new CotacaoHistoryService(repositorio);

    const lista = await historico.listar(autorA.id, {});
    expect(lista).toHaveLength(1);
    expect(lista[0]?.autor.id).toBe("user-a");
  });

  it("não devolve cotação de outra conta", async () => {
    const repositorio = new MemoriaCotacaoRepository();
    const gravada = await gravar(repositorio, autorB);
    const historico = new CotacaoHistoryService(repositorio);

    await expect(historico.buscarPorId(autorA.id, gravada.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
