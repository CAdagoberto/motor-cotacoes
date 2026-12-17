import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { montarSnapshotPersistido } from "../../domain/persistencia";
import { parseCotacaoInput } from "../../models/schemas/cotacao-input";
import { MemoriaCotacaoRepository } from "../../repositories/memoria-cotacao.repository";
import { catalogoOficial, clonarCatalogo } from "../fixtures/catalogo-oficial";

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

const autor = { id: "vendedor.teste", nome: "vendedor.teste" };

describe("R26 snapshot imutável", () => {
  it("valida e preserva os dados do cliente no snapshot", () => {
    const cliente = {
      nome: " Ana Silva ",
      celular: "(11) 99999-1234",
      email: " ana@example.com ",
    };
    const parsed = parseCotacaoInput(
      { ...entrada, cliente },
      { clienteObrigatorio: true },
    );

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }

    const snapshot = montarSnapshotPersistido(
      parsed.value,
      cotar(parsed.value, catalogoOficial),
    );

    expect(snapshot.entrada.cliente).toEqual({
      nome: "Ana Silva",
      celular: "(11) 99999-1234",
      email: "ana@example.com",
    });
  });

  it("exige dados válidos do cliente ao confirmar uma cotação", () => {
    expect(parseCotacaoInput(entrada, { clienteObrigatorio: true })).toMatchObject({
      ok: false,
      mensagem: "Informe nome, celular e e-mail do cliente.",
    });
    expect(
      parseCotacaoInput(
        {
          ...entrada,
          cliente: {
            nome: "Ana Silva",
            celular: "(11) 123",
            email: "email-inválido",
          },
        },
        { clienteObrigatorio: true },
      ),
    ).toMatchObject({
      ok: false,
      mensagem: "Informe um celular válido para o cliente.",
    });
  });

  it("normaliza placas antigas e Mercosul, mas exige placa e ano-modelo ao confirmar", () => {
    const cliente = {
      nome: "Ana Silva",
      celular: "(11) 99999-1234",
      email: "ana@example.com",
    };
    const opcoes = {
      clienteObrigatorio: true,
      identificacaoVeiculoObrigatoria: true,
    };

    expect(
      parseCotacaoInput({ ...entrada, cliente, placa: "abc-1234" }, opcoes),
    ).toMatchObject({ ok: true, value: { placa: "ABC1234", ano_modelo: 2018 } });
    expect(
      parseCotacaoInput({ ...entrada, cliente, placa: "abc-1d23" }, opcoes),
    ).toMatchObject({ ok: true, value: { placa: "ABC1D23" } });
    expect(parseCotacaoInput({ ...entrada, cliente, placa: "" }, opcoes)).toMatchObject({
      ok: false,
      mensagem: "A placa do veículo é obrigatória.",
    });
    expect(
      parseCotacaoInput(
        { ...entrada, cliente, placa: "ABC1D23", ano_modelo: undefined },
        opcoes,
      ),
    ).toMatchObject({
      ok: false,
      mensagem: "O ano do modelo é obrigatório.",
    });
  });

  it("preserva a cotação mesmo depois que a tabela comercial muda", async () => {
    const catalogo = clonarCatalogo();
    const parsed = parseCotacaoInput(entrada);
    if (!parsed.ok) {
      throw new Error(parsed.mensagem);
    }

    const resultadoOriginal = cotar(parsed.value, catalogo);
    const repositorio = new MemoriaCotacaoRepository();
    const registro = await repositorio.confirmar({
      autor,
      dataComercial: parsed.value.data,
      snapshot: montarSnapshotPersistido(parsed.value, resultadoOriginal),
    });

    const tabela = catalogo.tabelas.find((item) => item.id === "sudeste-2026-09-30");
    const faixa = tabela?.faixas.find(
      (item) =>
        item.categoria === "carro" &&
        item.fipe_de_centavos === 7_000_001 &&
        item.fipe_ate_centavos === 8_000_000,
    );
    if (!faixa) {
      throw new Error("Faixa do caso P01 ausente.");
    }
    faixa.mensalidades.principal = 1;

    const persistido = await repositorio.buscarPorNumero(registro.numero);

    expect(persistido?.snapshot.resultado.status).toBe("ok");
    if (persistido?.snapshot.resultado.status === "ok") {
      expect(
        persistido.snapshot.resultado.dados.planos.find((plano) => plano.plano === "principal")
          ?.mensalidade_original_centavos,
      ).toBe(32_905);
    }
  });

  it("grava veículo fora da tabela sem planos e com o motivo", async () => {
    const entradaFora = {
      data: "2026-12-14",
      base: "ligados-007",
      uf: "SC",
      tipo: "carro" as const,
      marca: "BYD",
      modelo: "Dolphin Mini GS (Elétrico)",
      ano_modelo: 2027,
      valor_fipe_centavos: 11_597_500,
    };
    const parsed = parseCotacaoInput(entradaFora);
    if (!parsed.ok) {
      throw new Error(parsed.mensagem);
    }

    const resultado = cotar(parsed.value, catalogoOficial);
    const repositorio = new MemoriaCotacaoRepository();
    const registro = await repositorio.confirmar({
      autor,
      dataComercial: parsed.value.data,
      snapshot: montarSnapshotPersistido(parsed.value, resultado),
    });

    expect(registro.snapshot.resultado).toMatchObject({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });
    expect(registro.snapshot.entrada.marca).toBe("BYD");
    expect(registro.numero).toBe(1);
    expect(registro.autor.nome).toBe("vendedor.teste");
  });
});
