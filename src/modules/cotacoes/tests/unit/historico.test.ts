import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { montarSnapshotPersistido } from "../../domain/persistencia";
import { parseCotacaoInput } from "../../models/schemas/cotacao-input";
import { MemoriaCotacaoRepository } from "../../repositories/memoria-cotacao.repository";
import { catalogoOficial, clonarCatalogo } from "../fixtures/catalogo-oficial";

const autorA = { id: "user-a", nome: "Ana" };
const autorB = { id: "user-b", nome: "Bruno" };

function snapshotDe(entrada: Record<string, unknown>, catalogo = catalogoOficial) {
  const parsed = parseCotacaoInput(entrada);
  if (!parsed.ok) {
    throw new Error(parsed.mensagem);
  }

  return montarSnapshotPersistido(parsed.value, cotar(parsed.value, catalogo));
}

describe("histórico de cotações", () => {
  it("gera identificador único e números sequenciais distintos", async () => {
    const repositorio = new MemoriaCotacaoRepository();
    const snapshot = snapshotDe({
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

    const primeira = await repositorio.confirmar({
      autor: autorA,
      dataComercial: "2026-12-14",
      snapshot,
    });
    const segunda = await repositorio.confirmar({
      autor: autorA,
      dataComercial: "2026-12-14",
      snapshot,
    });

    expect(primeira.id).not.toBe(segunda.id);
    expect(primeira.numero).toBe(1);
    expect(segunda.numero).toBe(2);
    expect(primeira.criado_em.endsWith("Z")).toBe(true);
  });

  it("recupera o snapshot gravado sem recalcular o motor", async () => {
    const catalogo = clonarCatalogo();
    const entrada = {
      data: "2026-12-14",
      base: "ligados-internos",
      uf: "SP",
      tipo: "carro" as const,
      marca: "Hyundai",
      modelo: "Creta Attitude 1.6 16V Flex Aut.",
      ano_modelo: 2018,
      valor_fipe_centavos: 7_782_900,
      plano: "principal",
    };
    const snapshot = snapshotDe(entrada, catalogo);
    const repositorio = new MemoriaCotacaoRepository();
    const gravada = await repositorio.confirmar({
      autor: autorA,
      dataComercial: entrada.data,
      snapshot,
    });

    const tabela = catalogo.tabelas.find((item) => item.id === "sudeste-2026-09-30");
    const faixa = tabela?.faixas.find(
      (item) => item.categoria === "carro" && item.fipe_de_centavos === 7_000_001,
    );
    if (!faixa) {
      throw new Error("Faixa ausente.");
    }
    faixa.mensalidades.principal = 1;

    const porId = await repositorio.buscarPorId(gravada.id);
    const porNumero = await repositorio.buscarPorNumero(gravada.numero);

    expect(porId?.snapshot.resultado.status).toBe("ok");
    expect(porNumero?.id).toBe(gravada.id);
    if (porId?.snapshot.resultado.status === "ok") {
      expect(
        porId.snapshot.resultado.dados.planos.find((plano) => plano.plano === "principal")
          ?.mensalidade_original_centavos,
      ).toBe(32_905);
    }
  });

  it("filtra por responsável, período, cliente, status e motivo", async () => {
    const repositorio = new MemoriaCotacaoRepository(() => "2026-12-10T12:00:00.000Z");
    await repositorio.confirmar({
      autor: autorA,
      clienteId: "cliente-1",
      dataComercial: "2026-12-10",
      snapshot: snapshotDe({
        data: "2026-12-10",
        base: "ligados-internos",
        uf: "SP",
        tipo: "carro",
        marca: "Hyundai",
        modelo: "Creta Attitude 1.6 16V Flex Aut.",
        ano_modelo: 2018,
        valor_fipe_centavos: 7_782_900,
      }),
    });

    repositorio.definirRelogio(() => "2026-12-14T15:00:00.000Z");
    await repositorio.confirmar({
      autor: autorB,
      dataComercial: "2026-12-14",
      snapshot: snapshotDe({
        data: "2026-12-14",
        base: "ligados-007",
        uf: "SC",
        tipo: "carro",
        marca: "BYD",
        modelo: "Dolphin Mini GS (Elétrico)",
        ano_modelo: 2027,
        valor_fipe_centavos: 11_597_500,
      }),
    });

    const porResponsavel = await repositorio.listar({ responsavelId: "user-a" });
    const porPeriodo = await repositorio.listar({
      de: "2026-12-14T00:00:00.000Z",
      ate: "2026-12-14T23:59:59.999Z",
    });
    const porCliente = await repositorio.listar({ clienteId: "cliente-1" });
    const foraDaTabela = await repositorio.listar({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });

    expect(porResponsavel).toHaveLength(1);
    expect(porResponsavel[0]?.autor.id).toBe("user-a");
    expect(porPeriodo).toHaveLength(1);
    expect(porPeriodo[0]?.autor.id).toBe("user-b");
    expect(porCliente).toHaveLength(1);
    expect(porCliente[0]?.cliente_id).toBe("cliente-1");
    expect(foraDaTabela).toHaveLength(1);
    expect(foraDaTabela[0]?.motivo).toBe("nao_coberto");
  });

  it("monta o resumo do painel com identificação e plano pendente", async () => {
    const repositorio = new MemoriaCotacaoRepository();
    await repositorio.confirmar({
      autor: autorA,
      dataComercial: "2026-12-14",
      snapshot: snapshotDe({
        cliente: {
          nome: "Ana Cliente",
          celular: "(11) 99999-1234",
          email: "ana@example.com",
        },
        data: "2026-12-14",
        base: "ligados-internos",
        uf: "SP",
        tipo: "carro",
        marca: "Hyundai",
        modelo: "Creta Attitude 1.6 16V Flex Aut.",
        ano_modelo: 2018,
        valor_fipe_centavos: 7_782_900,
      }),
    });

    const [cotacao] = await repositorio.listarPainel(autorA.id, 8);

    expect(cotacao).toMatchObject({
      cliente_nome: "Ana Cliente",
      marca: "Hyundai",
      modelo: "Creta Attitude 1.6 16V Flex Aut.",
      ano_modelo: 2018,
      plano_pendente: true,
    });
    expect(cotacao?.regiao).toBeTruthy();
  });
});
