import type { TipoVeiculo } from "@/modules/cotacoes/models/types/catalogo";

export type EtapaNegociacao = "dados" | "planos";
export type CupomNegociacao = "" | "5" | "10" | "15";

export type DadosNegociacaoRascunho = {
  clienteNome: string;
  clienteCelular: string;
  clienteEmail: string;
  clienteId: string;
  negociacaoId: string;
  placa: string;
  data: string;
  base: string;
  uf: string;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano: string;
  valor: string;
  etapa: EtapaNegociacao;
  reabrindoCotacao: boolean;
  planoSelecionado: string;
  adicionaisSelecionados: Record<string, string[]>;
  cupomSelecionado: CupomNegociacao;
  adesoes: Record<string, string>;
};

export type NegociacaoRascunho = {
  id: string;
  dados: DadosNegociacaoRascunho;
  atualizadoEm: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, maximumLength = 200): value is string {
  return typeof value === "string" && value.length <= maximumLength;
}

function parseAdicionais(value: unknown): Record<string, string[]> | null {
  if (!isRecord(value) || Object.keys(value).length > 100) {
    return null;
  }

  const adicionais: Record<string, string[]> = {};
  for (const [plano, ids] of Object.entries(value)) {
    if (
      !isText(plano, 120) ||
      !Array.isArray(ids) ||
      ids.length > 100 ||
      ids.some((id) => !isText(id, 120))
    ) {
      return null;
    }
    adicionais[plano] = ids;
  }

  return adicionais;
}

function parseAdesoes(value: unknown): Record<string, string> | null {
  if (!isRecord(value) || Object.keys(value).length > 100) {
    return null;
  }

  const adesoes: Record<string, string> = {};
  for (const [plano, valor] of Object.entries(value)) {
    if (!isText(plano, 120) || !isText(valor, 32)) {
      return null;
    }
    adesoes[plano] = valor;
  }

  return adesoes;
}

export function parseNegociacaoRascunho(value: unknown): DadosNegociacaoRascunho | null {
  if (!isRecord(value)) {
    return null;
  }

  const tipos: TipoVeiculo[] = ["carro", "moto", "caminhao"];
  const etapas: EtapaNegociacao[] = ["dados", "planos"];
  const cupons: CupomNegociacao[] = ["", "5", "10", "15"];
  const adicionaisSelecionados = parseAdicionais(value.adicionaisSelecionados);
  const adesoes = parseAdesoes(value.adesoes);
  const clienteNome = value.clienteNome ?? "";
  const clienteCelular = value.clienteCelular ?? "";
  const clienteEmail = value.clienteEmail ?? "";
  const clienteId = value.clienteId ?? "";
  const negociacaoId = value.negociacaoId ?? "";
  const placa = value.placa ?? "";
  const reabrindoCotacao = value.reabrindoCotacao ?? false;

  if (
    !isText(clienteNome, 120) ||
    !isText(clienteCelular, 30) ||
    !isText(clienteEmail, 254) ||
    !isText(clienteId, 36) ||
    !isText(negociacaoId, 36) ||
    !isText(placa, 7) ||
    !isText(value.data, 20) ||
    !isText(value.base, 120) ||
    !isText(value.uf, 4) ||
    typeof value.tipo !== "string" ||
    !tipos.includes(value.tipo as TipoVeiculo) ||
    !isText(value.marca) ||
    !isText(value.modelo) ||
    !isText(value.ano, 20) ||
    !isText(value.valor, 32) ||
    typeof reabrindoCotacao !== "boolean" ||
    typeof value.etapa !== "string" ||
    !etapas.includes(value.etapa as EtapaNegociacao) ||
    !isText(value.planoSelecionado, 120) ||
    !cupons.includes(value.cupomSelecionado as CupomNegociacao) ||
    !adicionaisSelecionados ||
    !adesoes
  ) {
    return null;
  }

  return {
    clienteNome,
    clienteCelular,
    clienteEmail,
    clienteId,
    negociacaoId,
    placa,
    data: value.data,
    base: value.base,
    uf: value.uf,
    tipo: value.tipo as TipoVeiculo,
    marca: value.marca,
    modelo: value.modelo,
    ano: value.ano,
    valor: value.valor,
    etapa: value.etapa as EtapaNegociacao,
    reabrindoCotacao,
    planoSelecionado: value.planoSelecionado,
    adicionaisSelecionados,
    cupomSelecionado: value.cupomSelecionado as CupomNegociacao,
    adesoes,
  };
}
