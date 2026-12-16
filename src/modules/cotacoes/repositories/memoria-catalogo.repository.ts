import type { Catalogo } from "../models/types/catalogo";
import type { CatalogoRepository } from "./catalogo.repository";

export class MemoriaCatalogoRepository implements CatalogoRepository {
  constructor(private readonly catalogo: Catalogo) {}

  async carregar(): Promise<Catalogo> {
    return this.catalogo;
  }
}
