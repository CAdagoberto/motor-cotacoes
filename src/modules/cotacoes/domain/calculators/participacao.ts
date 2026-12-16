import type { CatalogoFaixa } from "../../models/types/catalogo";
import type { ParticipacaoCalculada } from "../../models/types/cotacao";
import { percentualDe } from "./arredondar";

export function calcularParticipacao(
  faixa: CatalogoFaixa,
  valorFipeCentavos: number,
): ParticipacaoCalculada {
  if (faixa.participacao.tipo === "fixa") {
    return {
      tipo: "fixa",
      bps: null,
      valor_centavos: faixa.participacao.centavos,
    };
  }

  return {
    tipo: "percentual",
    bps: faixa.participacao.bps,
    valor_centavos: percentualDe(valorFipeCentavos, faixa.participacao.bps),
  };
}
