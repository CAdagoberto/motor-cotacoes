import { describe, expect, it } from "vitest";
import dados from "../../../../../dados.json";
import { cotar } from "../../domain/cotar";
import { montarSnapshotPersistido } from "../../domain/persistencia";
import { parseCotacaoInput } from "../../models/schemas/cotacao-input";
import { MemoriaCatalogoRepository } from "../../repositories/memoria-catalogo.repository";
import { MemoriaCotacaoRepository } from "../../repositories/memoria-cotacao.repository";
import { CotacaoHistoryService } from "../../services/cotacao-history.service";
import { CotacaoService } from "../../services/cotacao.service";
import { clonarCatalogo } from "../fixtures/catalogo-oficial";

describe("regressão do snapshot oficial", () => {
  it("recupera P01 original depois que a tabela comercial muda", async () => {
    const caso = dados.casos_de_conferencia.casos.find((item) => item.id === "P01");
    if (!caso) {
      throw new Error("Caso oficial P01 ausente.");
    }

    const catalogo = clonarCatalogo();
    const cotacoes = new MemoriaCotacaoRepository();
    const service = new CotacaoService(new MemoriaCatalogoRepository(catalogo), cotacoes);
    const autor = { id: "user-a", nome: "Ana" };
    const entrada = {
      ...caso.entrada,
      placa: "ABC1D23",
      cliente: {
        nome: "Ana Silva",
        celular: "(11) 99999-1234",
        email: "ana@example.com",
      },
    };

    const confirmacao = await service.confirmar(entrada, autor);
    expect(confirmacao.registro).not.toBeNull();
    if (!confirmacao.registro || confirmacao.resultado.status !== "ok") {
      throw new Error("P01 deveria ter sido persistido.");
    }

    const mensalidadeOriginal = confirmacao.registro.snapshot.resultado.status === "ok"
      ? confirmacao.registro.snapshot.resultado.dados.planos.find((plano) => plano.plano === "principal")
          ?.mensalidade_original_centavos
      : undefined;
    const textos = confirmacao.registro.snapshot.resultado.status === "ok"
      ? confirmacao.registro.snapshot.resultado.dados.planos[0]?.servicos.map((item) => item.texto)
      : [];

    const tabela = catalogo.tabelas.find((item) => item.id === "sudeste-2026-09-30");
    const faixa = tabela?.faixas.find(
      (item) => item.categoria === "carro" && item.fipe_de_centavos === 7_000_001,
    );
    if (!faixa) {
      throw new Error("Faixa do P01 ausente.");
    }
    faixa.mensalidades.principal = 1;
    catalogo.servicos[0].nome = "Serviço alterado";

    const parsed = parseCotacaoInput(entrada);
    if (!parsed.ok) {
      throw new Error(parsed.mensagem);
    }
    const recalculado = cotar(parsed.value, catalogo);
    expect(recalculado.status).toBe("ok");

    const historico = new CotacaoHistoryService(cotacoes);
    const recuperada = await historico.buscarPorId(autor.id, confirmacao.registro.id);

    expect(recuperada.snapshot.resultado.status).toBe("ok");
    if (recuperada.snapshot.resultado.status === "ok") {
      expect(
        recuperada.snapshot.resultado.dados.planos.find((plano) => plano.plano === "principal")
          ?.mensalidade_original_centavos,
      ).toBe(mensalidadeOriginal);
      expect(recuperada.snapshot.resultado.dados.planos[0]?.servicos.map((item) => item.texto)).toEqual(
        textos,
      );
      expect(recuperada.snapshot.resultado.dados.planos[0]?.servicos[0]?.texto).not.toBe(
        "Serviço alterado",
      );
    }

    expect(montarSnapshotPersistido(parsed.value, confirmacao.resultado)).toEqual(
      confirmacao.registro.snapshot,
    );
  });
});
