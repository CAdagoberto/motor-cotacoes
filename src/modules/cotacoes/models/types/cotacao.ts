import type { TipoVeiculo } from "./catalogo";

export type CupomPercentual = 5 | 10 | 15;

export type ClienteCotacao = {
  nome: string;
  celular: string;
  email: string;
};

export type CotacaoInput = {
  cliente?: ClienteCotacao;
  placa?: string;
  data: string;
  base: string;
  uf?: string;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo?: number;
  valor_fipe_centavos: number;
  plano?: string;
  adicionais?: Record<string, string[]>;
  adesoes?: Record<string, number>;
  cupom_pct?: CupomPercentual;
};

export type MotivoForaDaTabela =
  | "nao_coberto"
  | "ano_nao_coberto"
  | "sem_faixa"
  | "acima_do_teto";

export type CodigoErroCotacao =
  | "entrada_invalida"
  | "uf_sem_regional"
  | "uf_obrigatoria"
  | "base_inexistente"
  | "regional_fora_da_base"
  | "sem_tabela_vigente"
  | "sem_plano_na_faixa"
  | "plano_indisponivel"
  | "adicionais_conflitantes";

export type ParticipacaoCalculada = {
  tipo: "fixa" | "percentual";
  bps: number | null;
  valor_centavos: number;
};

export type ServicoCotado = {
  id: string;
  nome: string;
  detalhe: string | null;
  texto: string;
};

export type AdicionalCotado = {
  id: string;
  nome: string;
  preco_centavos: number;
  marcado: boolean;
};

export type PlanoCotado = {
  plano: string;
  nome: string;
  selecionado: boolean;
  servicos: ServicoCotado[];
  adicionais: AdicionalCotado[];
  adicionais_marcados: string[];
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  cupom_pct: CupomPercentual | null;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
};

export type VeiculoIdentificado = {
  marca: string;
  modelo: string;
  marca_normalizada: string;
  modelo_normalizado: string;
  correspondencia: "versao" | "familia" | "tipo";
};

export type CotacaoCalculada = {
  regional: { id: string; nome: string };
  base: { id: string; nome: string };
  tabela: { id: string; nome: string; vigente_de: string; vigente_ate: string | null };
  categoria: { id: string; nome: string };
  veiculo: VeiculoIdentificado;
  ano_modelo: number | null;
  valor_fipe_centavos: number;
  faixa: { de_centavos: number; ate_centavos: number };
  participacao: ParticipacaoCalculada;
  cobra_rastreador: boolean;
  planos: PlanoCotado[];
  plano_escolhido: string | null;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
  cupom_pct: CupomPercentual | null;
  data: string;
  valida_ate: string;
};

export type CotacaoForaDaTabela = {
  status: "fora_da_tabela";
  motivo: MotivoForaDaTabela;
  codigo: MotivoForaDaTabela;
  mensagem: string;
  regional: string;
  tabela: string;
  categoria: string | null;
  teto_centavos: number | null;
  cobre_desde: number | null;
  data: string;
  valida_ate: string;
};

export type CotacaoErro = {
  status: "erro";
  codigo: CodigoErroCotacao;
  mensagem: string;
};

export type CotacaoOk = {
  status: "ok";
  dados: CotacaoCalculada;
};

export type CotacaoResult = CotacaoErro | CotacaoForaDaTabela | CotacaoOk;

export type SnapshotCotacao = {
  numero: number;
  criado_em: string;
  autor: string;
  resultado: CotacaoResult;
};
