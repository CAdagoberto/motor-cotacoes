import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { AppError } from "@/lib/errors/app-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { obterAdministradorAutenticado } from "@/modules/auth";
import {
  identificadorCatalogoValido,
  identificadorFaixaValido,
} from "@/modules/configuracoes/domain/identificador";
import { invalidarCatalogoCache } from "@/modules/cotacoes/repositories/catalogo-cache";

type RecursoConfiguracao =
  | "regional"
  | "base"
  | "servico"
  | "adicional"
  | "plano"
  | "tabela";

type Registro = Record<string, unknown>;

const RECURSOS: RecursoConfiguracao[] = [
  "regional",
  "base",
  "servico",
  "adicional",
  "plano",
  "tabela",
];

function isRecord(value: unknown): value is Registro {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function string(value: unknown, campo: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError("VALIDATION_ERROR", `Informe ${campo}.`, 400);
  }
  return value.trim();
}

function nullableString(value: unknown, campo: string): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  return string(value, campo);
}

function dataIso(value: unknown, campo: string): string {
  const data = string(value, campo);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    throw new AppError("VALIDATION_ERROR", `A data ${campo} é inválida.`, 400);
  }
  const [ano, mes, dia] = data.split("-").map(Number);
  const validada = new Date(0);
  validada.setUTCFullYear(ano, mes - 1, dia);
  validada.setUTCHours(0, 0, 0, 0);
  if (
    validada.getUTCFullYear() !== ano ||
    validada.getUTCMonth() !== mes - 1 ||
    validada.getUTCDate() !== dia
  ) {
    throw new AppError("VALIDATION_ERROR", `A data ${campo} é inválida.`, 400);
  }
  return data;
}

function inteiro(value: unknown, campo: string, minimo = 0): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimo) {
    throw new AppError("VALIDATION_ERROR", `O campo ${campo} deve ser um número inteiro válido.`, 400);
  }
  return value;
}

function listaStrings(value: unknown, campo: string): string[] {
  if (!Array.isArray(value)) {
    throw new AppError("VALIDATION_ERROR", `A lista ${campo} é inválida.`, 400);
  }
  const itens = value.map((item) => {
    if (typeof item !== "string" || !item.trim()) {
      throw new AppError("VALIDATION_ERROR", `A lista ${campo} é inválida.`, 400);
    }
    return item.trim();
  });
  return [...new Set(itens)];
}

function recurso(value: unknown): RecursoConfiguracao {
  const encontrado = RECURSOS.find((item) => item === value);
  if (!encontrado) {
    throw new AppError("VALIDATION_ERROR", "O tipo de configuração é inválido.", 400);
  }
  return encontrado;
}

function identificador(value: unknown): string {
  const id = string(value, "um código");
  if (!identificadorCatalogoValido(id)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "O código só pode conter letras, números, hífen e sublinhado.",
      400,
    );
  }
  return id;
}

function identificadorFaixa(value: unknown): string {
  const id = string(value, "um código");
  if (!identificadorFaixaValido(id)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "O código da faixa só pode conter letras, números, hífen, sublinhado e dois-pontos.",
      400,
    );
  }
  return id;
}

function parseComposicao(value: unknown, regionais: string[]): Registro {
  if (!isRecord(value)) {
    throw new AppError("VALIDATION_ERROR", "A composição do plano é inválida.", 400);
  }
  const composicao: Registro = {};
  for (const regionalId of regionais) {
    const item = value[regionalId];
    if (!isRecord(item) || !Array.isArray(item.servicos) || !Array.isArray(item.adicionais)) {
      throw new AppError(
        "VALIDATION_ERROR",
        `Informe serviços e adicionais para a regional ${regionalId}.`,
        400,
      );
    }

    composicao[regionalId] = {
      servicos: item.servicos.map((servico) => {
        if (!isRecord(servico)) {
          throw new AppError("VALIDATION_ERROR", "Um serviço do plano é inválido.", 400);
        }
        return {
          servico: string(servico.servico, "o serviço"),
          detalhe: nullableString(servico.detalhe, "o detalhe do serviço"),
        };
      }),
      adicionais: item.adicionais.map((adicional) => {
        if (!isRecord(adicional)) {
          throw new AppError("VALIDATION_ERROR", "Um adicional do plano é inválido.", 400);
        }
        return {
          adicional: string(adicional.adicional, "o adicional"),
          preco_centavos: inteiro(adicional.preco_centavos, "preço do adicional"),
        };
      }),
    };
  }
  return composicao;
}

function parseFaixas(value: unknown): Registro[] {
  if (!Array.isArray(value)) {
    throw new AppError("VALIDATION_ERROR", "A lista de faixas é inválida.", 400);
  }

  const ids = new Set<string>();
  return value.map((item) => {
    if (!isRecord(item)) {
      throw new AppError("VALIDATION_ERROR", "Uma faixa de preço é inválida.", 400);
    }
    const id = identificadorFaixa(item.id);
    if (ids.has(id)) {
      throw new AppError("VALIDATION_ERROR", "As faixas não podem repetir o código.", 400);
    }
    ids.add(id);

    const fipeDe = inteiro(item.fipe_de_centavos, "início da faixa FIPE");
    const fipeAte = inteiro(item.fipe_ate_centavos, "fim da faixa FIPE");
    if (fipeAte < fipeDe) {
      throw new AppError("VALIDATION_ERROR", "O fim da faixa FIPE deve ser maior que o início.", 400);
    }

    const tipo = item.participacao_tipo;
    if (tipo !== "fixa" && tipo !== "percentual") {
      throw new AppError("VALIDATION_ERROR", "O tipo de participação da faixa é inválido.", 400);
    }

    const participacaoCentavos =
      item.participacao_centavos === null
        ? null
        : inteiro(item.participacao_centavos, "participação fixa");
    const participacaoBps =
      item.participacao_bps === null ? null : inteiro(item.participacao_bps, "participação percentual");
    if (
      (tipo === "fixa" && (participacaoCentavos === null || participacaoBps !== null)) ||
      (tipo === "percentual" && (participacaoBps === null || participacaoCentavos !== null))
    ) {
      throw new AppError("VALIDATION_ERROR", "Informe apenas o valor correspondente ao tipo de participação.", 400);
    }

    if (typeof item.cobra_rastreador !== "boolean" || !isRecord(item.mensalidades)) {
      throw new AppError("VALIDATION_ERROR", "Os valores da faixa são inválidos.", 400);
    }

    const mensalidades: Record<string, number> = {};
    for (const [planoId, valor] of Object.entries(item.mensalidades)) {
      mensalidades[identificador(planoId)] = inteiro(valor, "mensalidade");
    }

    return {
      id,
      categoria_id: string(item.categoria_id, "a categoria da faixa"),
      fipe_de_centavos: fipeDe,
      fipe_ate_centavos: fipeAte,
      adesao_centavos:
        item.adesao_centavos === null ? null : inteiro(item.adesao_centavos, "adesão da faixa"),
      participacao_tipo: tipo,
      participacao_centavos: participacaoCentavos,
      participacao_bps: participacaoBps,
      cobra_rastreador: item.cobra_rastreador,
      mensalidades,
    };
  });
}

function parseTetos(value: unknown): Record<string, number> {
  if (!isRecord(value)) {
    throw new AppError("VALIDATION_ERROR", "Os tetos por categoria são inválidos.", 400);
  }
  return Object.fromEntries(
    Object.entries(value).map(([categoria, teto]) => [
      identificador(categoria),
      inteiro(teto, "teto da categoria"),
    ]),
  );
}

function parseDados(tipo: RecursoConfiguracao, value: unknown): Registro {
  if (!isRecord(value)) {
    throw new AppError("VALIDATION_ERROR", "Os dados de configuração são inválidos.", 400);
  }

  const dados: Registro = { id: identificador(value.id) };
  switch (tipo) {
    case "regional":
      dados.nome = string(value.nome, "o nome da regional");
      const ufs = listaStrings(value.ufs, "UFs").map((uf) => {
        const estado = uf.toUpperCase();
        if (!/^[A-Z]{2}$/.test(estado)) {
          throw new AppError("VALIDATION_ERROR", `A UF "${uf}" é inválida.`, 400);
        }
        return estado;
      });
      if (ufs.length === 0) {
        throw new AppError("VALIDATION_ERROR", "Selecione ao menos um estado para a regional.", 400);
      }
      dados.ufs = ufs;
      break;
    case "base":
      dados.nome = string(value.nome, "o nome da base");
      if (value.publico !== "interno" && value.publico !== "externo") {
        throw new AppError("VALIDATION_ERROR", "O público da base é inválido.", 400);
      }
      dados.publico = value.publico;
      const regionaisBase = listaStrings(value.regionais, "regionais");
      if (regionaisBase.length === 0) {
        throw new AppError("VALIDATION_ERROR", "Selecione ao menos uma regional para a base.", 400);
      }
      dados.regionais = regionaisBase;
      break;
    case "servico":
      dados.nome = string(value.nome, "o nome do serviço");
      dados.tipo = string(value.tipo, "o tipo do serviço");
      dados.descricao = nullableString(value.descricao, "a descrição do serviço");
      break;
    case "adicional":
      dados.nome = string(value.nome, "o nome do adicional");
      dados.preco_centavos = inteiro(value.preco_centavos, "preço do adicional");
      break;
    case "plano": {
      dados.nome = string(value.nome, "o nome do plano");
      dados.descricao = nullableString(value.descricao, "a descrição do plano");
      if (value.tipo_veiculo !== "carro" && value.tipo_veiculo !== "moto" && value.tipo_veiculo !== "caminhao") {
        throw new AppError("VALIDATION_ERROR", "O tipo de veículo do plano é inválido.", 400);
      }
      dados.tipo_veiculo = value.tipo_veiculo;
      dados.ordem = inteiro(value.ordem, "ordem do plano", 1);
      const regionais = listaStrings(value.regionais, "regionais do plano");
      if (regionais.length === 0) {
        throw new AppError("VALIDATION_ERROR", "Selecione ao menos uma regional para o plano.", 400);
      }
      dados.regionais = regionais;
      dados.composicao = parseComposicao(value.composicao, regionais);
      break;
    }
    case "tabela": {
      dados.nome = string(value.nome, "o nome da tabela");
      dados.regional_id = string(value.regional_id, "a regional da tabela");
      const vigenteDe = dataIso(value.vigente_de, "de início da vigência");
      dados.vigente_de = vigenteDe;
      const vigenteAte =
        value.vigente_ate === null || value.vigente_ate === ""
          ? null
          : dataIso(value.vigente_ate, "final da vigência");
      if (vigenteAte !== null && vigenteAte < vigenteDe) {
        throw new AppError("VALIDATION_ERROR", "A data final deve ser igual ou posterior à inicial.", 400);
      }
      dados.vigente_ate = vigenteAte;
      dados.adesao_padrao_centavos = inteiro(value.adesao_padrao_centavos, "adesão padrão");
      dados.lista_veiculos_id = string(value.lista_veiculos_id, "a lista de veículos");
      const tetos = parseTetos(value.teto_centavos);
      const faixas = parseFaixas(value.faixas);
      if (
        faixas.some(
          (faixa) =>
            typeof faixa.categoria_id === "string" &&
            !Object.hasOwn(tetos, faixa.categoria_id),
        )
      ) {
        throw new AppError(
          "VALIDATION_ERROR",
          "Informe um teto para cada categoria que possui faixas de preço.",
          400,
        );
      }
      dados.teto_centavos = tetos;
      dados.faixas = faixas;
      break;
    }
  }
  return dados;
}

async function lerJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch (error) {
    throw new AppError("VALIDATION_ERROR", "O corpo da solicitação precisa ser JSON.", 400, {
      cause: error,
    });
  }
}

function erroBanco(error: { code?: string; message?: string }): Error {
  if (error.code === "23503" || error.code === "23505" || error.code === "23514") {
    const mensagem =
      error.code === "23505"
        ? "Já existe um registro com esse código ou combinação."
        : error.code === "23514"
          ? "Os dados não atendem às regras de configuração."
          : "A alteração referencia dados inexistentes ou vinculados a outros registros.";
    return new AppError(
      "VALIDATION_ERROR",
      mensagem,
      409,
    );
  }
  if (error.code === "22023" || error.code === "22P02") {
    return new AppError("VALIDATION_ERROR", error.message || "Os dados enviados são inválidos.", 400);
  }
  if (error.code === "P0002") {
    return new AppError("NOT_FOUND", error.message || "O item não foi encontrado.", 404);
  }
  if (error.code === "P0001") {
    return new AppError("VALIDATION_ERROR", error.message || "A alteração não pode ser aplicada.", 409);
  }
  return new Error("Falha ao persistir a configuração.", { cause: error });
}

export async function POST(request: Request) {
  await connection();
  try {
    await obterAdministradorAutenticado();
    const body = await lerJson(request);
    if (!isRecord(body)) {
      throw new AppError("VALIDATION_ERROR", "Os dados da solicitação são inválidos.", 400);
    }
    const tipo = recurso(body.recurso);
    const dados = parseDados(tipo, body.dados);
    const { error } = await createAdminClient().rpc("salvar_configuracao_catalogo", {
      p_recurso: tipo,
      p_dados: dados,
    });
    if (error) {
      throw erroBanco(error);
    }
    invalidarCatalogoCache();
    return Response.json({ salvo: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  await connection();
  try {
    await obterAdministradorAutenticado();
    const body = await lerJson(request);
    if (!isRecord(body)) {
      throw new AppError("VALIDATION_ERROR", "Os dados da solicitação são inválidos.", 400);
    }
    const tipo = recurso(body.recurso);
    const id = identificador(body.id);
    const { error } = await createAdminClient().rpc("excluir_configuracao_catalogo", {
      p_recurso: tipo,
      p_id: id,
    });
    if (error) {
      throw erroBanco(error);
    }
    invalidarCatalogoCache();
    return Response.json({ excluido: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
