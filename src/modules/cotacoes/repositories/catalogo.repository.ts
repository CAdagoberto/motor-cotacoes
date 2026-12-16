import type { Catalogo } from "../models/types/catalogo";

export interface CatalogoRepository {
  carregar(): Promise<Catalogo>;
}
