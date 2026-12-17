export function ehAnoZeroKm(ano: string): boolean {
  return /^(32000|zero\s*km)\b/i.test(ano.trim());
}

export function rotuloAnoFipe(nome: string): string {
  const zeroKm = nome.trim().match(/^32000(?:\s+(.*))?$/i);
  if (!zeroKm) {
    return nome;
  }

  return zeroKm[1] ? `Zero km ${zeroKm[1]}` : "Zero km";
}

export function resolverAnoModelo(ano: string, dataCotacao: string): number | undefined {
  const texto = ano.trim();
  if (!texto) {
    return undefined;
  }

  if (ehAnoZeroKm(texto)) {
    const anoDaCotacao = Number(dataCotacao.slice(0, 4));
    return anoDaCotacao >= 1900 && anoDaCotacao <= 2100 ? anoDaCotacao : undefined;
  }

  const quatroDigitos = texto.match(/^(\d{4})\b/)?.[1];
  if (!quatroDigitos) {
    return undefined;
  }

  const anoModelo = Number(quatroDigitos);
  return anoModelo >= 1900 && anoModelo <= 2100 ? anoModelo : undefined;
}
