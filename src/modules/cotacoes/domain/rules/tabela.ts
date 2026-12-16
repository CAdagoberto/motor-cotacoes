import type { CatalogoTabela } from "../../models/types/catalogo";

function vigenciaContempla(tabela: CatalogoTabela, data: string): boolean {
  if (tabela.vigente_de > data) {
    return false;
  }

  if (tabela.vigente_ate !== null && tabela.vigente_ate < data) {
    return false;
  }

  return true;
}

export function selecionarTabelaVigente(
  tabelas: CatalogoTabela[],
  regionalId: string,
  data: string,
): CatalogoTabela | undefined {
  const vigentes = tabelas
    .filter((tabela) => tabela.regional === regionalId && vigenciaContempla(tabela, data))
    .sort((a, b) => b.vigente_de.localeCompare(a.vigente_de));

  return vigentes[0];
}
