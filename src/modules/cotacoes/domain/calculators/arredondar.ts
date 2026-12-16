export function dividirArredondandoMeioParaCima(
  numerador: number,
  denominador: number,
): number {
  if (!Number.isInteger(numerador) || !Number.isInteger(denominador) || denominador <= 0) {
    throw new Error("O arredondamento exige inteiros e denominador positivo.");
  }

  const quociente = Math.trunc(numerador / denominador);
  const resto = numerador % denominador;
  return resto * 2 >= denominador ? quociente + 1 : quociente;
}

export function percentualDe(valorCentavos: number, bps: number): number {
  return dividirArredondandoMeioParaCima(valorCentavos * bps, 10_000);
}

export function aplicarCupom(valorCentavos: number, cupomPct: number): number {
  return dividirArredondandoMeioParaCima(valorCentavos * (100 - cupomPct), 100);
}
