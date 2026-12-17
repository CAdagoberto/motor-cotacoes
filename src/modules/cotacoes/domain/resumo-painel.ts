import type { CotacaoPainelResumo, CotacaoPersistida } from "../models/types/historico";

export function projetarCotacaoParaPainel(
  registro: CotacaoPersistida,
): CotacaoPainelResumo {
  const { snapshot, ...resumo } = registro;
  const { entrada, resultado } = snapshot;
  const cotacaoDisponivel = resultado.status === "ok";

  return {
    ...resumo,
    cliente_nome: entrada.cliente?.nome ?? null,
    marca: entrada.marca,
    modelo: entrada.modelo,
    ano_modelo: entrada.ano_modelo ?? null,
    regiao: cotacaoDisponivel ? resultado.dados.regional.nome : resultado.regional,
    plano_pendente:
      cotacaoDisponivel &&
      !resultado.dados.plano_escolhido &&
      !resultado.dados.planos.some((plano) => plano.selecionado),
  };
}
