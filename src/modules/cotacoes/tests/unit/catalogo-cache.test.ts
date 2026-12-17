import { describe, expect, it } from "vitest";
import type { Catalogo } from "../../models/types/catalogo";
import {
  CatalogoCacheRepository,
  invalidarCatalogoCache,
} from "../../repositories/catalogo-cache";
import type { CatalogoRepository } from "../../repositories/catalogo.repository";

function catalogo(nome: string): Catalogo {
  return { versao: nome } as Catalogo;
}

class CatalogoMemoria implements CatalogoRepository {
  leituras = 0;

  constructor(private atual: Catalogo) {}

  definir(proximo: Catalogo) {
    this.atual = proximo;
  }

  async carregar(): Promise<Catalogo> {
    this.leituras += 1;
    return this.atual;
  }
}

describe("cache do catálogo", () => {
  it("reusa a leitura até a invalidação", async () => {
    invalidarCatalogoCache();
    const origem = new CatalogoMemoria(catalogo("inicial"));
    const cache = new CatalogoCacheRepository(origem);

    expect((await cache.carregar()).versao).toBe("inicial");
    origem.definir(catalogo("atualizado"));
    expect((await cache.carregar()).versao).toBe("inicial");
    expect(origem.leituras).toBe(1);

    invalidarCatalogoCache();
    expect((await cache.carregar()).versao).toBe("atualizado");
    expect(origem.leituras).toBe(2);
  });
});
