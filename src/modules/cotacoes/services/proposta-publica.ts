import { createHmac, timingSafeEqual } from "node:crypto";
import { getSupabaseSecretKey } from "@/config/env";
import type { PlanoCotado } from "../models/types/cotacao";
import type { CotacaoPersistida } from "../models/types/historico";

const PADRAO_CODIGO = /^(\d{8})-(\d{6,})$/;
const PADRAO_TOKEN = /^[A-Za-z0-9_-]{43}$/;

type ResultadoProposta = {
  status: "ok";
  dados: {
    planos: PlanoCotado[];
    plano_escolhido: string | null;
  };
} | {
  status: "fora_da_tabela";
};

export type CodigoProposta = {
  data: string;
  numero: number;
};

export function obterPlanoSelecionadoParaProposta(
  resultado: ResultadoProposta,
): PlanoCotado | null {
  if (resultado.status !== "ok") {
    return null;
  }

  const plano =
    resultado.dados.planos.find(
      (item) => item.plano === resultado.dados.plano_escolhido,
    ) ?? resultado.dados.planos.find((item) => item.selecionado);

  return plano ? { ...plano, selecionado: true } : null;
}

function dataLocalDaCriacao(criadoEm: string): string {
  const data = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date(criadoEm));
  return data.replace(/-/g, "");
}

export function gerarCodigoProposta(registro: Pick<CotacaoPersistida, "criado_em" | "numero">) {
  return `${dataLocalDaCriacao(registro.criado_em)}-${String(registro.numero).padStart(6, "0")}`;
}

export function analisarCodigoProposta(codigo: string): CodigoProposta | null {
  const partes = PADRAO_CODIGO.exec(codigo);
  if (!partes) {
    return null;
  }

  const [, data, numeroBruto] = partes;
  const numero = Number(numeroBruto);
  const dataFormatada = `${data.slice(0, 4)}-${data.slice(4, 6)}-${data.slice(6, 8)}`;
  const dataValidada = new Date(`${dataFormatada}T12:00:00.000Z`);

  if (
    !Number.isSafeInteger(numero) ||
    numero < 1 ||
    Number.isNaN(dataValidada.getTime()) ||
    dataValidada.toISOString().slice(0, 10) !== dataFormatada ||
    codigo !== `${data}-${String(numero).padStart(6, "0")}`
  ) {
    return null;
  }

  return { data, numero };
}

export function gerarTokenProposta(codigo: string): string {
  return createHmac("sha256", getSupabaseSecretKey())
    .update(`virelo:proposta-publica:v1:${codigo}`)
    .digest("base64url");
}

export function validarTokenProposta(codigo: string, token: string): boolean {
  if (!PADRAO_TOKEN.test(token)) {
    return false;
  }

  const esperado = Buffer.from(gerarTokenProposta(codigo));
  const recebido = Buffer.from(token);
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}

export function gerarCaminhoPropostaPublica(
  registro: Pick<CotacaoPersistida, "criado_em" | "numero">,
): string {
  const codigo = gerarCodigoProposta(registro);
  const token = gerarTokenProposta(codigo);
  return `/proposta/${codigo}/${token}`;
}
