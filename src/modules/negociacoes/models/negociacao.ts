import type { CotacaoInput } from "@/modules/cotacoes/models/types/cotacao";

export const ETAPAS_FUNIL = [
  "novo_lead",
  "cotacao",
  "em_negociacao",
  "venda",
  "perdida",
] as const;

export type EtapaFunil = (typeof ETAPAS_FUNIL)[number];

export type ClienteNegociacao = {
  id: string;
  nome: string;
  celular: string;
  email: string;
};

export type NegociacaoFunil = {
  id: string;
  etapa: EtapaFunil;
  cotacao_id: string | null;
  cotacao_numero?: number | null;
  cotacao_status?: "ok" | "fora_da_tabela" | null;
  placa: string | null;
  tipo: CotacaoInput["tipo"] | null;
  marca: string | null;
  modelo: string | null;
  ano_modelo: number | null;
  valor_fipe_centavos: number | null;
  base: string | null;
  uf: string | null;
  criado_em: string;
  atualizado_em: string;
  cliente: ClienteNegociacao | null;
  rascunho_id?: string | null;
  aguardando_plano?: boolean;
  plano_selecionado_pendente?: boolean;
};

export type DadosLeadNegociacao = {
  clienteId: string | null;
  entrada: CotacaoInput;
};
