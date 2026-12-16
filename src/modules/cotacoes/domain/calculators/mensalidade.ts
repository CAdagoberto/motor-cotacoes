import type { CupomPercentual } from "../../models/types/cotacao";
import { aplicarCupom } from "./arredondar";

export function somarAdicionais(precos: number[]): number {
  return precos.reduce((total, preco) => total + preco, 0);
}

export function calcularMensalidadeFinal(
  mensalidadeOriginal: number,
  adicionaisCentavos: number,
  cupomPct?: CupomPercentual,
): number {
  const comAdicionais = mensalidadeOriginal + adicionaisCentavos;
  if (!cupomPct) {
    return comAdicionais;
  }

  return aplicarCupom(comAdicionais, cupomPct);
}
