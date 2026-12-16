import type { CotacaoResult, SnapshotCotacao } from "../models/types/cotacao";

export function montarSnapshot(params: {
  numero: number;
  criadoEm: string;
  autor: string;
  resultado: CotacaoResult;
}): SnapshotCotacao {
  return {
    numero: params.numero,
    criado_em: params.criadoEm,
    autor: params.autor,
    resultado: structuredClone(params.resultado),
  };
}
