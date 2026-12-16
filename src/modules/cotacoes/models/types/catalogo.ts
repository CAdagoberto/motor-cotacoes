export type TipoVeiculo = "carro" | "moto" | "caminhao";

export type ParticipacaoCatalogo =
  | { tipo: "fixa"; centavos: number }
  | { tipo: "percentual"; bps: number };

export type CatalogoRegional = {
  id: string;
  nome: string;
  ufs: string[];
};

export type CatalogoBase = {
  id: string;
  nome: string;
  publico: string;
  regionais: string[];
};

export type CatalogoCategoria = {
  id: string;
  nome: string;
  tipo_veiculo: TipoVeiculo;
  desempate: number;
};

export type CatalogoServico = {
  id: string;
  nome: string;
  tipo: string;
  descricao?: string;
};

export type CatalogoAdicional = {
  id: string;
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
};

export type CatalogoComposicaoServico = {
  servico: string;
  detalhe?: string;
};

export type CatalogoComposicaoAdicional = {
  adicional: string;
  preco_centavos: number;
};

export type CatalogoComposicao = {
  servicos: CatalogoComposicaoServico[];
  adicionais: CatalogoComposicaoAdicional[];
};

export type CatalogoPlano = {
  id: string;
  nome: string;
  descricao?: string;
  tipo_veiculo: TipoVeiculo;
  ordem: number;
  regionais: string[];
  composicao: Record<string, CatalogoComposicao>;
};

export type CatalogoFaixa = {
  categoria: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao: ParticipacaoCatalogo;
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
};

export type CatalogoTabela = {
  id: string;
  regional: string;
  nome: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  lista_de_veiculos: string;
  teto_centavos: Record<string, number>;
  faixas: CatalogoFaixa[];
};

export type CatalogoMarca = {
  marca: string;
  ano_minimo: number | null;
  familias: string[];
  versoes: string[];
};

export type CatalogoLista = Record<string, CatalogoMarca[]>;

export type Catalogo = {
  versao: string;
  regionais: CatalogoRegional[];
  bases: CatalogoBase[];
  categorias: CatalogoCategoria[];
  servicos: CatalogoServico[];
  adicionais: CatalogoAdicional[];
  planos: CatalogoPlano[];
  tabelas: CatalogoTabela[];
  listas_de_veiculos: Record<string, CatalogoLista>;
};
