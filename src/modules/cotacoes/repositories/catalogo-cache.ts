import type { Catalogo } from "../models/types/catalogo";
import type { CatalogoRepository } from "./catalogo.repository";

let catalogoEmCache: Catalogo | null = null;
let carregamento: Promise<Catalogo> | null = null;

export class CatalogoCacheRepository implements CatalogoRepository {
  constructor(private readonly origem: CatalogoRepository) {}

  async carregar(): Promise<Catalogo> {
    if (catalogoEmCache) {
      return catalogoEmCache;
    }

    if (!carregamento) {
      carregamento = this.origem.carregar().then((catalogo) => {
        catalogoEmCache = catalogo;
        return catalogo;
      });
    }

    return carregamento;
  }
}
