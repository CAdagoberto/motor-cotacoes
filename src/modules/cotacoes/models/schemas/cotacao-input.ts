import type { ClienteCotacao, CupomPercentual, CotacaoInput } from "../types/cotacao";
import type { TipoVeiculo } from "../types/catalogo";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIPOS: TipoVeiculo[] = ["carro", "moto", "caminhao"];
const CUPONS: CupomPercentual[] = [5, 10, 15];

export type ParseInputResult =
  | { ok: true; value: CotacaoInput }
  | { ok: false; mensagem: string };

type ClienteParseResult =
  | { ok: true; value?: ClienteCotacao }
  | { ok: false; mensagem: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

function parseCliente(value: unknown, obrigatorio: boolean): ClienteParseResult {
  if (value === undefined) {
    return obrigatorio
      ? { ok: false, mensagem: "Informe nome, celular e e-mail do cliente." }
      : { ok: true };
  }

  if (!isRecord(value)) {
    return { ok: false, mensagem: "Os dados do cliente são inválidos." };
  }

  if (
    !isNonEmptyString(value.nome) ||
    !isNonEmptyString(value.celular) ||
    !isNonEmptyString(value.email)
  ) {
    return { ok: false, mensagem: "Informe nome, celular e e-mail do cliente." };
  }

  const nome = value.nome.trim();
  const celular = value.celular.trim();
  const email = value.email.trim();
  const digitosCelular = celular.replace(/\D/g, "");

  if (nome.length > 120) {
    return { ok: false, mensagem: "O nome do cliente deve ter até 120 caracteres." };
  }
  if (celular.length > 30 || digitosCelular.length < 10 || digitosCelular.length > 15) {
    return { ok: false, mensagem: "Informe um celular válido para o cliente." };
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, mensagem: "Informe um e-mail válido para o cliente." };
  }

  return { ok: true, value: { nome, celular, email } };
}

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseAdicionais(
  value: unknown,
): { ok: true; value?: Record<string, string[]> } | { ok: false; mensagem: string } {
  if (value === undefined) {
    return { ok: true };
  }

  if (!isRecord(value)) {
    return { ok: false, mensagem: "O campo adicionais precisa ser um objeto por plano." };
  }

  const adicionais: Record<string, string[]> = {};
  for (const [planoId, ids] of Object.entries(value)) {
    if (!Array.isArray(ids) || ids.some((item) => typeof item !== "string")) {
      return {
        ok: false,
        mensagem: "Cada plano em adicionais precisa listar identificadores.",
      };
    }
    adicionais[planoId] = ids;
  }

  return { ok: true, value: adicionais };
}

function parseAdesoes(
  value: unknown,
): { ok: true; value?: Record<string, number> } | { ok: false; mensagem: string } {
  if (value === undefined) {
    return { ok: true };
  }

  if (!isRecord(value)) {
    return { ok: false, mensagem: "O campo adesoes precisa ser um objeto por plano." };
  }

  const adesoes: Record<string, number> = {};
  for (const [planoId, valor] of Object.entries(value)) {
    if (!isInteger(valor) || valor < 0) {
      return {
        ok: false,
        mensagem: "A adesão combinada precisa ser um inteiro maior ou igual a zero.",
      };
    }
    adesoes[planoId] = valor;
  }

  return { ok: true, value: adesoes };
}

export function parseCotacaoInput(
  raw: unknown,
  options: { clienteObrigatorio?: boolean; identificacaoVeiculoObrigatoria?: boolean } = {},
): ParseInputResult {
  if (!isRecord(raw)) {
    return { ok: false, mensagem: "A solicitação precisa ser um objeto." };
  }

  const cliente = parseCliente(raw.cliente, options.clienteObrigatorio ?? false);
  if (!cliente.ok) {
    return cliente;
  }

  if (options.identificacaoVeiculoObrigatoria && !isNonEmptyString(raw.placa)) {
    return { ok: false, mensagem: "A placa do veículo é obrigatória." };
  }

  let placa: string | undefined;
  if (raw.placa !== undefined && raw.placa !== null) {
    if (typeof raw.placa !== "string") {
      return { ok: false, mensagem: "A placa do veículo é inválida." };
    }
    if (raw.placa.trim()) {
      placa = raw.placa.replace(/[\s-]/g, "").toUpperCase();
      if (!/^(?:[A-Z]{3}\d{4}|[A-Z]{3}\d[A-Z0-9]\d{2})$/.test(placa)) {
        return { ok: false, mensagem: "Informe uma placa válida, no formato ABC1D23." };
      }
    }
  }

  if (typeof raw.data !== "string" || !isValidDate(raw.data)) {
    return { ok: false, mensagem: "A data precisa estar no formato AAAA-MM-DD." };
  }

  if (!isNonEmptyString(raw.base)) {
    return { ok: false, mensagem: "A base é obrigatória." };
  }

  if (raw.uf !== undefined && raw.uf !== null) {
    if (typeof raw.uf !== "string") {
      return { ok: false, mensagem: "A UF precisa ser um texto." };
    }
  }

  if (typeof raw.tipo !== "string" || !TIPOS.includes(raw.tipo as TipoVeiculo)) {
    return { ok: false, mensagem: "O tipo do veículo precisa ser carro, moto ou caminhao." };
  }

  if (!isNonEmptyString(raw.marca) || !isNonEmptyString(raw.modelo)) {
    return { ok: false, mensagem: "Marca e modelo são obrigatórios." };
  }

  if (
    options.identificacaoVeiculoObrigatoria &&
    (raw.ano_modelo === undefined || raw.ano_modelo === null)
  ) {
    return { ok: false, mensagem: "O ano do modelo é obrigatório." };
  }

  if (raw.ano_modelo !== undefined && raw.ano_modelo !== null) {
    if (!isInteger(raw.ano_modelo) || raw.ano_modelo < 1900 || raw.ano_modelo > 2100) {
      return { ok: false, mensagem: "O ano do modelo é inválido." };
    }
  }

  if (!isInteger(raw.valor_fipe_centavos) || raw.valor_fipe_centavos < 0) {
    return {
      ok: false,
      mensagem: "O valor FIPE precisa ser um inteiro em centavos maior ou igual a zero.",
    };
  }

  if (raw.plano !== undefined && raw.plano !== null && typeof raw.plano !== "string") {
    return { ok: false, mensagem: "O plano escolhido é inválido." };
  }

  if (raw.cupom_pct !== undefined && raw.cupom_pct !== null) {
    if (!isInteger(raw.cupom_pct) || !CUPONS.includes(raw.cupom_pct as CupomPercentual)) {
      return { ok: false, mensagem: "O cupom precisa ser 5, 10 ou 15." };
    }
  }

  const adicionais = parseAdicionais(raw.adicionais);
  if (!adicionais.ok) {
    return adicionais;
  }

  const adesoes = parseAdesoes(raw.adesoes);
  if (!adesoes.ok) {
    return adesoes;
  }

  const uf =
    typeof raw.uf === "string" && raw.uf.trim().length > 0
      ? raw.uf.trim().toUpperCase()
      : undefined;

  return {
    ok: true,
    value: {
      ...(cliente.value ? { cliente: cliente.value } : {}),
      ...(placa ? { placa } : {}),
      data: raw.data,
      base: raw.base.trim(),
      uf,
      tipo: raw.tipo as TipoVeiculo,
      marca: raw.marca.trim(),
      modelo: raw.modelo.trim(),
      ano_modelo: typeof raw.ano_modelo === "number" ? raw.ano_modelo : undefined,
      valor_fipe_centavos: raw.valor_fipe_centavos,
      plano: typeof raw.plano === "string" && raw.plano.trim() ? raw.plano.trim() : undefined,
      adicionais: adicionais.value,
      adesoes: adesoes.value,
      cupom_pct:
        typeof raw.cupom_pct === "number" ? (raw.cupom_pct as CupomPercentual) : undefined,
    },
  };
}
