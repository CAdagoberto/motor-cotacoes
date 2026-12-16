import type { CatalogoFaixa, CatalogoTabela } from "../../models/types/catalogo";

export function faixasDaCategoria(
  tabela: CatalogoTabela,
  categoriaId: string,
): CatalogoFaixa[] {
  return tabela.faixas.filter((faixa) => faixa.categoria === categoriaId);
}

export function tetoDaCategoria(
  tabela: CatalogoTabela,
  categoriaId: string,
): number | undefined {
  const tetoPronto = tabela.teto_centavos[categoriaId];
  if (typeof tetoPronto === "number") {
    return tetoPronto;
  }

  const faixas = faixasDaCategoria(tabela, categoriaId);
  if (faixas.length === 0) {
    return undefined;
  }

  return Math.max(...faixas.map((faixa) => faixa.fipe_ate_centavos));
}

export function identificarFaixa(
  tabela: CatalogoTabela,
  categoriaId: string,
  valorFipeCentavos: number,
): CatalogoFaixa | undefined {
  return faixasDaCategoria(tabela, categoriaId).find(
    (faixa) =>
      faixa.fipe_de_centavos <= valorFipeCentavos &&
      valorFipeCentavos <= faixa.fipe_ate_centavos,
  );
}

export function adesaoDaFaixa(
  tabela: CatalogoTabela,
  faixa: CatalogoFaixa,
): number {
  return faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;
}
