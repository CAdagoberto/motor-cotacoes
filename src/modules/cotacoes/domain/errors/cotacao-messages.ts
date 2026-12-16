import type { CodigoErroCotacao, MotivoForaDaTabela } from "../../models/types/cotacao";

export const MENSAGENS_ERRO: Record<CodigoErroCotacao, string> = {
  entrada_invalida: "A solicitação de cotação é inválida.",
  uf_sem_regional: "O estado informado não pertence a nenhuma regional.",
  uf_obrigatoria: "Escolha o estado de circulação.",
  base_inexistente: "A base informada não existe.",
  regional_fora_da_base: "A base não atende a regional identificada.",
  sem_tabela_vigente: "Não há tabela vigente para a regional na data informada.",
  sem_plano_na_faixa: "Não há plano disponível para a faixa identificada.",
  plano_indisponivel: "O plano escolhido não está disponível para esta cotação.",
  adicionais_conflitantes: "Há adicionais incompatíveis selecionados no mesmo plano.",
};

export function mensagemForaDaTabela(
  motivo: MotivoForaDaTabela,
  extras?: { teto_centavos?: number; cobre_desde?: number },
): string {
  if (motivo === "nao_coberto") {
    return "Sem plano disponível para esse veículo.";
  }

  if (motivo === "ano_nao_coberto") {
    return `O veículo é coberto a partir de ${extras?.cobre_desde}.`;
  }

  if (motivo === "acima_do_teto") {
    return `O valor FIPE ultrapassa o teto de ${extras?.teto_centavos} centavos.`;
  }

  return "A categoria identificada não possui faixa de preço nesta tabela.";
}
