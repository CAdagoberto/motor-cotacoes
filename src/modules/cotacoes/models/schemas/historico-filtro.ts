import type { MotivoForaDaTabela } from "../types/cotacao";
import type { FiltroHistorico } from "../types/historico";

const MOTIVOS: MotivoForaDaTabela[] = [
  "nao_coberto",
  "ano_nao_coberto",
  "sem_faixa",
  "acima_do_teto",
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseFiltroHistorico(params: URLSearchParams): FiltroHistorico {
  const filtro: FiltroHistorico = {};
  const responsavel = params.get("responsavel");
  const cliente = params.get("cliente");
  const status = params.get("status");
  const motivo = params.get("motivo");
  const de = params.get("de");
  const ate = params.get("ate");
  const dataInicial = params.get("data_inicial") ?? params.get("dataInicial");
  const dataFinal = params.get("data_final") ?? params.get("dataFinal");
  const limite = params.get("limite");
  const offset = params.get("offset");
  const pagina = params.get("pagina");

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
  if (dataInicial && DATE_RE.test(dataInicial)) {
    filtro.dataInicial = dataInicial;
  }
  if (dataFinal && DATE_RE.test(dataFinal)) {
    filtro.dataFinal = dataFinal;
  }
  if (limite && Number.isInteger(Number(limite))) {
    filtro.limite = Math.min(Math.max(Number(limite), 1), 100);
  }
  if (pagina && Number.isInteger(Number(pagina)) && Number(pagina) > 0) {
    filtro.pagina = Number(pagina);
    const tamanho = filtro.limite ?? 50;
    filtro.offset = (filtro.pagina - 1) * tamanho;
  } else if (offset && Number.isInteger(Number(offset))) {
    filtro.offset = Math.max(Number(offset), 0);
  }

  return filtro;
}
