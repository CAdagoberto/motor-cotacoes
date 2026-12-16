import type { Catalogo, CatalogoBase, CatalogoRegional } from "../../models/types/catalogo";
import type { CodigoErroCotacao } from "../../models/types/cotacao";

export type ResolucaoRegional =
  | { ok: true; regional: CatalogoRegional; base: CatalogoBase }
  | { ok: false; codigo: CodigoErroCotacao };

export function identificarRegionalPorUf(
  catalogo: Catalogo,
  uf: string,
): CatalogoRegional | undefined {
  const ufNormalizada = uf.trim().toUpperCase();
  return catalogo.regionais.find((regional) =>
    regional.ufs.some((item) => item.toUpperCase() === ufNormalizada),
  );
}

export function resolverRegionalEBase(
  catalogo: Catalogo,
  baseId: string,
  uf?: string,
): ResolucaoRegional {
  const base = catalogo.bases.find((item) => item.id === baseId);
  if (!base) {
    return { ok: false, codigo: "base_inexistente" };
  }

  let regional: CatalogoRegional | undefined;

  if (uf) {
    regional = identificarRegionalPorUf(catalogo, uf);
    if (!regional) {
      return { ok: false, codigo: "uf_sem_regional" };
    }
  } else if (base.regionais.length === 1) {
    regional = catalogo.regionais.find((item) => item.id === base.regionais[0]);
    if (!regional) {
      return { ok: false, codigo: "uf_sem_regional" };
    }
  } else {
    return { ok: false, codigo: "uf_obrigatoria" };
  }

  if (!base.regionais.includes(regional.id)) {
    return { ok: false, codigo: "regional_fora_da_base" };
  }

  return { ok: true, regional, base };
}
