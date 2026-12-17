import type { CotacaoInput, CotacaoResult, MotivoForaDaTabela } from "./cotacao";

export type ResponsavelCotacao = {
  id: string;
  nome: string;
};

export type SnapshotCotacaoPersistido = {
  entrada: CotacaoInput;
  resultado: Exclude<CotacaoResult, { status: "erro" }>;
};

export type CotacaoPersistida = {
  id: string;
  numero: number;
  criado_em: string;
  data_comercial: string;
  autor: ResponsavelCotacao;
  cliente_id: string | null;
  negociacao_id?: string | null;
  status: "ok" | "fora_da_tabela";
  motivo: MotivoForaDaTabela | null;
  snapshot: SnapshotCotacaoPersistido;
};

export type CotacaoResumo = Omit<CotacaoPersistida, "snapshot">;

export type CotacaoPainelResumo = CotacaoResumo & {
  cliente_nome: string | null;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  regiao: string | null;
  plano_pendente: boolean;
};

export type FiltroHistorico = {
  responsavelId?: string;
  clienteId?: string;
  status?: "ok" | "fora_da_tabela";
  motivo?: MotivoForaDaTabela;
  de?: string;
  ate?: string;
  dataInicial?: string;
  dataFinal?: string;
  limite?: number;
  offset?: number;
  pagina?: number;
};

export type NovaCotacaoPersistida = {
  autor: ResponsavelCotacao;
  clienteId?: string | null;
  negociacaoId?: string | null;
  dataComercial: string;
  snapshot: SnapshotCotacaoPersistido;
  chaveIdempotencia?: string;
};
