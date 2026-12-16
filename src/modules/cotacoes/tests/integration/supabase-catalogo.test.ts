import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { cotar } from "../../domain/cotar";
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

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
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

  it("grava um snapshot sequencial e consegue lê-lo depois", async () => {
    const client = createClient(url!, secret!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const catalogo = await new SupabaseCatalogoRepository(client).carregar();
    const resultado = cotar(
      {
        data: "2026-12-14",
        base: "ligados-007",
        uf: "SC",
        tipo: "carro",
        marca: "BYD",
        modelo: "Dolphin Mini GS (Elétrico)",
        ano_modelo: 2027,
        valor_fipe_centavos: 11_597_500,
      },
      catalogo,
    );

    const repositorio = new SupabaseCotacaoRepository(client);
    const snapshot = await repositorio.confirmar({
      autor: "teste.integracao",
      resultado,
    });
    const lido = await repositorio.buscarPorNumero(snapshot.numero);

    expect(snapshot.numero).toBeGreaterThan(0);
    expect(lido?.resultado.status).toBe("fora_da_tabela");
    expect(lido?.autor).toBe("teste.integracao");
  });
});
