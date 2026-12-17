import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
import { montarSnapshotPersistido } from "../../domain/persistencia";
import { parseCotacaoInput } from "../../models/schemas/cotacao-input";
import { SupabaseCatalogoRepository } from "../../repositories/supabase-catalogo.repository";
import { SupabaseCotacaoRepository } from "../../repositories/supabase-cotacao.repository";

function loadEnvFile(fileName: string) {
  try {
    const content = readFileSync(resolve(process.cwd(), fileName), "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const separator = trimmed.indexOf("=");
      if (separator <= 0) {
        continue;
      }
      const key = trimmed.slice(0, separator).trim();
      const value = trimmed.slice(separator + 1).trim();
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch {
    // O teste de integração é pulado quando o ambiente não está disponível.
  }
}

loadEnvFile(".env");
loadEnvFile(".env.local");

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const podeIntegrar = Boolean(url && secret);

describe.skipIf(!podeIntegrar)("integração com o Supabase", () => {
  it("carrega o catálogo e reproduz o caso oficial P01", async () => {
    const client = createClient(url!, secret!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const catalogo = await new SupabaseCatalogoRepository(client).carregar();
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-internos",
        uf: "SP",
        tipo: "carro",
        marca: "Hyundai",
        modelo: "Creta Attitude 1.6 16V Flex Aut.",
        ano_modelo: 2018,
        valor_fipe_centavos: 7_782_900,
        plano: "principal",
      },
      catalogo,
    );

    expect(resultado.status).toBe("ok");
    if (resultado.status === "ok") {
      expect(resultado.dados.regional.id).toBe("sudeste");
      expect(resultado.dados.participacao.valor_centavos).toBe(544_803);
    }
  });

  it("grava snapshot com id único, número sequencial e recupera sem recalcular", async () => {
    const client = createClient(url!, secret!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const catalogo = await new SupabaseCatalogoRepository(client).carregar();
    const entrada = {
      data: "2026-12-14",
      base: "ligados-007",
      uf: "SC",
      tipo: "carro" as const,
      marca: "BYD",
      modelo: "Dolphin Mini GS (Elétrico)",
      ano_modelo: 2027,
      valor_fipe_centavos: 11_597_500,
    };
    const parsed = parseCotacaoInput(entrada);
    if (!parsed.ok) {
      throw new Error(parsed.mensagem);
    }

    const resultado = cotar(parsed.value, catalogo);
    const repositorio = new SupabaseCotacaoRepository(client);
    const autorId = "11111111-1111-4111-8111-111111111111";
    const primeira = await repositorio.confirmar({
      autor: { id: autorId, nome: "teste.integracao" },
      dataComercial: parsed.value.data,
      snapshot: montarSnapshotPersistido(parsed.value, resultado),
    });
    const segunda = await repositorio.confirmar({
      autor: { id: autorId, nome: "teste.integracao" },
      dataComercial: parsed.value.data,
      snapshot: montarSnapshotPersistido(parsed.value, resultado),
    });

    const porId = await repositorio.buscarPorId(primeira.id);
    const porNumero = await repositorio.buscarPorNumero(primeira.numero);
    const porResponsavel = await repositorio.listar({ responsavelId: autorId });
    const foraDaTabela = await repositorio.listar({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });

    expect(primeira.id).not.toBe(segunda.id);
    expect(segunda.numero).toBeGreaterThan(primeira.numero);
    expect(porId?.snapshot.entrada.marca).toBe("BYD");
    expect(porNumero?.id).toBe(primeira.id);
    expect(porResponsavel.some((item) => item.id === primeira.id)).toBe(true);
    expect(foraDaTabela.some((item) => item.motivo === "nao_coberto")).toBe(true);
    expect(primeira.criado_em).toBeTruthy();
    expect(primeira.data_comercial).toBe("2026-12-14");
  });

  it("grava cotação válida oficial e preserva o snapshot", async () => {
    const client = createClient(url!, secret!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const catalogo = await new SupabaseCatalogoRepository(client).carregar();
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
    const parsed = parseCotacaoInput(entrada);
    if (!parsed.ok) {
      throw new Error(parsed.mensagem);
    }

    const resultado = cotar(parsed.value, catalogo);
    const repositorio = new SupabaseCotacaoRepository(client);
    const gravada = await repositorio.confirmar({
      autor: { id: "11111111-1111-4111-8111-111111111111", nome: "teste.integracao" },
      dataComercial: parsed.value.data,
      snapshot: montarSnapshotPersistido(parsed.value, resultado),
    });
    const lida = await repositorio.buscarPorId(gravada.id);

    expect(gravada.status).toBe("ok");
    expect(lida?.snapshot.resultado.status).toBe("ok");
    if (lida?.snapshot.resultado.status === "ok") {
      expect(lida.snapshot.resultado.dados.participacao.valor_centavos).toBe(544_803);
    }
  });

  it("não duplica cotação quando a mesma chave de idempotência é reenviada", async () => {
    const client = createClient(url!, secret!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const catalogo = await new SupabaseCatalogoRepository(client).carregar();
    const entrada = {
      data: "2026-12-14",
      base: "ligados-007",
      uf: "SC",
      tipo: "carro" as const,
      marca: "BYD",
      modelo: "Dolphin Mini GS (Elétrico)",
      ano_modelo: 2027,
      valor_fipe_centavos: 11_597_500,
    };
    const parsed = parseCotacaoInput(entrada);
    if (!parsed.ok) {
      throw new Error(parsed.mensagem);
    }

    const snapshot = montarSnapshotPersistido(parsed.value, cotar(parsed.value, catalogo));
    const repositorio = new SupabaseCotacaoRepository(client);
    const chave = `idem-${Date.now()}`;
    const autor = { id: "11111111-1111-4111-8111-111111111111", nome: "teste.integracao" };

    const primeira = await repositorio.confirmar({
      autor,
      dataComercial: parsed.value.data,
      snapshot,
      chaveIdempotencia: chave,
    });
    const segunda = await repositorio.confirmar({
      autor,
      dataComercial: parsed.value.data,
      snapshot,
      chaveIdempotencia: chave,
    });

    expect(segunda.id).toBe(primeira.id);
    expect(segunda.numero).toBe(primeira.numero);
  });

  it("gera números distintos em confirmações simultâneas", async () => {
    const client = createClient(url!, secret!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const catalogo = await new SupabaseCatalogoRepository(client).carregar();
    const entrada = {
      data: "2026-12-14",
      base: "ligados-007",
      uf: "SC",
      tipo: "carro" as const,
      marca: "BYD",
      modelo: "Dolphin Mini GS (Elétrico)",
      ano_modelo: 2027,
      valor_fipe_centavos: 11_597_500,
    };
    const parsed = parseCotacaoInput(entrada);
    if (!parsed.ok) {
      throw new Error(parsed.mensagem);
    }

    const snapshot = montarSnapshotPersistido(parsed.value, cotar(parsed.value, catalogo));
    const repositorio = new SupabaseCotacaoRepository(client);
    const autor = { id: "11111111-1111-4111-8111-111111111111", nome: "teste.integracao" };

    const [primeira, segunda] = await Promise.all([
      repositorio.confirmar({
        autor,
        dataComercial: parsed.value.data,
        snapshot,
      }),
      repositorio.confirmar({
        autor,
        dataComercial: parsed.value.data,
        snapshot,
      }),
    ]);

    expect(primeira.numero).not.toBe(segunda.numero);
    expect(primeira.id).not.toBe(segunda.id);
  });

  it("impede alteração de snapshot já confirmado", async () => {
    const client = createClient(url!, secret!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const catalogo = await new SupabaseCatalogoRepository(client).carregar();
    const entrada = {
      data: "2026-12-14",
      base: "ligados-007",
      uf: "SC",
      tipo: "carro" as const,
      marca: "BYD",
      modelo: "Dolphin Mini GS (Elétrico)",
      ano_modelo: 2027,
      valor_fipe_centavos: 11_597_500,
    };
    const parsed = parseCotacaoInput(entrada);
    if (!parsed.ok) {
      throw new Error(parsed.mensagem);
    }

    const repositorio = new SupabaseCotacaoRepository(client);
    const gravada = await repositorio.confirmar({
      autor: { id: "11111111-1111-4111-8111-111111111111", nome: "teste.integracao" },
      dataComercial: parsed.value.data,
      snapshot: montarSnapshotPersistido(parsed.value, cotar(parsed.value, catalogo)),
    });

    const { error } = await client
      .from("cotacoes")
      .update({ status: "ok" })
      .eq("id", gravada.id);

    expect(error).toBeTruthy();
    const lida = await repositorio.buscarPorId(gravada.id);
    expect(lida?.status).toBe("fora_da_tabela");
  });
});
