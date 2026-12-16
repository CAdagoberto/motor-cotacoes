import type { MotivoForaDaTabela } from "../types/cotacao";
import type { FiltroHistorico } from "../types/historico";

const MOTIVOS: MotivoForaDaTabela[] = [
  "nao_coberto",
  "ano_nao_coberto",
  "sem_faixa",
  "acima_do_teto",
];

export function parseFiltroHistorico(params: URLSearchParams): FiltroHistorico {
  const filtro: FiltroHistorico = {};
  const responsavel = params.get("responsavel");
  const cliente = params.get("cliente");
  const status = params.get("status");
  const motivo = params.get("motivo");
  const de = params.get("de");
  const ate = params.get("ate");
  const limite = params.get("limite");
  const offset = params.get("offset");

  if (responsavel) {
    filtro.responsavelId = responsavel;
  }
  if (cliente) {
    filtro.clienteId = cliente;
  }
  if (status === "ok" || status === "fora_da_tabela") {
    filtro.status = status;
  }
  if (motivo && MOTIVOS.includes(motivo as MotivoForaDaTabela)) {
    filtro.motivo = motivo as MotivoForaDaTabela;
  }
  if (de) {
    filtro.de = de;
  }
  if (ate) {
    filtro.ate = ate;
  }
  if (limite && Number.isInteger(Number(limite))) {
    filtro.limite = Math.min(Math.max(Number(limite), 1), 100);
  }
  if (offset && Number.isInteger(Number(offset))) {
    filtro.offset = Math.max(Number(offset), 0);
  }

  return filtro;
}
