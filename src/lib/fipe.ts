import { rotuloAnoFipe } from "@/lib/ano-modelo";

export type TipoVeiculoFipe = "cars" | "motorcycles" | "trucks";

export type OpcaoFipe = {
  code: string;
  name: string;
};

type ValorFipe = {
  price: string;
};

const API_FIPE = "https://fipe.parallelum.com.br/api/v2";
const TEMPO_LIMITE_FIPE_MS = 10_000;
const respostasFipe = new Map<string, Promise<unknown>>();

function isOpcaoFipe(valor: unknown): valor is OpcaoFipe {
  return (
    typeof valor === "object" &&
    valor !== null &&
    "code" in valor &&
    typeof valor.code === "string" &&
    "name" in valor &&
    typeof valor.name === "string"
  );
}

function isValorFipe(valor: unknown): valor is ValorFipe {
  return (
    typeof valor === "object" &&
    valor !== null &&
    "price" in valor &&
    typeof valor.price === "string"
  );
}

function consultarFipe(caminho: string): Promise<unknown> {
  const respostaEmCache = respostasFipe.get(caminho);
  if (respostaEmCache) {
    return respostaEmCache;
  }

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TEMPO_LIMITE_FIPE_MS);
  const resposta = fetch(`${API_FIPE}${caminho}`, { signal: controlador.signal })
    .then(async (resultado) => {
      if (!resultado.ok) {
        throw new Error(`Consulta FIPE falhou (HTTP ${resultado.status}).`);
      }
      return (await resultado.json()) as unknown;
    })
    .catch((erro: unknown) => {
      respostasFipe.delete(caminho);
      if (controlador.signal.aborted) {
        throw new Error(
          "A consulta à FIPE excedeu o tempo limite. Verifique sua conexão e tente novamente.",
          { cause: erro },
        );
      }
      throw erro;
    })
    .finally(() => clearTimeout(temporizador));

  respostasFipe.set(caminho, resposta);
  return resposta;
}

async function consultarOpcoes(caminho: string): Promise<OpcaoFipe[]> {
  const resposta = await consultarFipe(caminho);
  if (!Array.isArray(resposta) || !resposta.every(isOpcaoFipe)) {
    throw new Error("A FIPE retornou uma lista inválida.");
  }
  return resposta.filter(isOpcaoFipe);
}

export function listarMarcasFipe(tipo: TipoVeiculoFipe): Promise<OpcaoFipe[]> {
  return consultarOpcoes(`/${tipo}/brands`);
}

export function listarModelosFipe(
  tipo: TipoVeiculoFipe,
  codigoMarca: string,
): Promise<OpcaoFipe[]> {
  return consultarOpcoes(`/${tipo}/brands/${encodeURIComponent(codigoMarca)}/models`);
}

export async function listarAnosFipe(
  tipo: TipoVeiculoFipe,
  codigoMarca: string,
  codigoModelo: string,
): Promise<OpcaoFipe[]> {
  const anos = await consultarOpcoes(
    `/${tipo}/brands/${encodeURIComponent(codigoMarca)}/models/${encodeURIComponent(codigoModelo)}/years`,
  );
  return anos.map((ano) => ({ ...ano, name: rotuloAnoFipe(ano.name) }));
}

export async function buscarValorFipe(
  tipo: TipoVeiculoFipe,
  codigoMarca: string,
  codigoModelo: string,
  codigoAno: string,
): Promise<ValorFipe> {
  const resposta = await consultarFipe(
    `/${tipo}/brands/${encodeURIComponent(codigoMarca)}/models/${encodeURIComponent(codigoModelo)}/years/${encodeURIComponent(codigoAno)}`,
  );
  if (!isValorFipe(resposta)) {
    throw new Error("A FIPE retornou um valor inválido.");
  }
  return resposta;
}
