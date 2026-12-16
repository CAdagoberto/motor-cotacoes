import type { CotacaoInput, CotacaoResult } from "../models/types/cotacao";
import type { SnapshotCotacaoPersistido } from "../models/types/historico";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function valoresEmCentavosInteiros(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.every(valoresEmCentavosInteiros);
  }

  if (!isRecord(value)) {
    return true;
  }

  for (const [chave, nested] of Object.entries(value)) {
    if (chave.endsWith("centavos") && nested !== null && nested !== undefined) {
      if (typeof nested !== "number" || !Number.isInteger(nested)) {
        return false;
      }
    }

    if (!valoresEmCentavosInteiros(nested)) {
      return false;
    }
  }

  return true;
}

export function montarSnapshotPersistido(
  entrada: CotacaoInput,
  resultado: CotacaoResult,
): SnapshotCotacaoPersistido {
  if (resultado.status === "erro") {
    throw new Error("Somente cotações calculadas podem ser persistidas.");
  }

  const snapshot: SnapshotCotacaoPersistido = {
    entrada: structuredClone(entrada),
    resultado: structuredClone(resultado),
  };

  if (!valoresEmCentavosInteiros(snapshot)) {
    throw new Error("Os valores financeiros precisam ser persistidos em centavos inteiros.");
  }

  return snapshot;
}

export function motivoDoResultado(
  resultado: Exclude<CotacaoResult, { status: "erro" }>,
): string | null {
  return resultado.status === "fora_da_tabela" ? resultado.motivo : null;
}
