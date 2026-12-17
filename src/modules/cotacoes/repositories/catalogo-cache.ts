import type { Catalogo } from "../models/types/catalogo";
import type { CatalogoRepository } from "./catalogo.repository";

let catalogoEmCache: Catalogo | null = null;
let carregamento: Promise<Catalogo> | null = null;
let geracao = 0;

export function invalidarCatalogoCache(): void {
  geracao += 1;
  catalogoEmCache = null;
  carregamento = null;
}

export class CatalogoCacheRepository implements CatalogoRepository {
  constructor(private readonly origem: CatalogoRepository) {}

  async carregar(): Promise<Catalogo> {
    if (catalogoEmCache) {
      return catalogoEmCache;
    }

    if (!carregamento) {
      const atual = geracao;
      carregamento = this.origem
        .carregar()
        .then((catalogo) => {
          if (atual === geracao) {
            catalogoEmCache = catalogo;
          }
          return catalogo;
        })
        .finally(() => {
          if (atual === geracao) {
            carregamento = null;
          }
        });
    }

    return carregamento;
  }
}
