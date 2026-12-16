import dados from "../../../../../dados.json";
import type { Catalogo } from "../../models/types/catalogo";

export const catalogoOficial = dados as unknown as Catalogo;

export function clonarCatalogo(catalogo: Catalogo = catalogoOficial): Catalogo {
  return structuredClone(catalogo);
}
