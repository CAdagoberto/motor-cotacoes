export const ROTA_NEGOCIACAO = "/negociacao";
export const ROTA_SIMULACAO = "/negociacoes/nova";

const DESTINO_PADRAO = "/";

export function destinoAposLogin(valor: string | null | undefined): string {
  if (!valor) {
    return DESTINO_PADRAO;
  }

  const destino = valor.trim();
  if (!ehCaminhoInterno(destino)) {
    return DESTINO_PADRAO;
  }

  const caminho = destino.split("?")[0] ?? destino;
  if (caminho === "/login" || caminho.startsWith("/login/")) {
    return DESTINO_PADRAO;
  }

  if (caminho === ROTA_NEGOCIACAO || caminho === `${ROTA_NEGOCIACAO}/`) {
    const consulta = destino.includes("?") ? destino.slice(destino.indexOf("?")) : "";
    return `${ROTA_SIMULACAO}${consulta}`;
  }

  return destino;
}

export function proximoLogin(pathname: string, search: string): string | null {
  const destino = destinoAposLogin(`${pathname}${search}`);
  return destino === DESTINO_PADRAO ? null : destino;
}

export function ehEntradaSimulacao(destino: string): boolean {
  return destino === ROTA_SIMULACAO || destino.startsWith(`${ROTA_SIMULACAO}?`);
}

function ehCaminhoInterno(destino: string): boolean {
  return (
    destino.startsWith("/") &&
    !destino.startsWith("//") &&
    !destino.includes("\\") &&
    !destino.includes("://") &&
    !destino.includes("\n") &&
    !destino.includes("\r")
  );
}
