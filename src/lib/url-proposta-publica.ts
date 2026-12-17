export const ORIGEM_APP_PUBLICADO = "https://motor-cotacoes-vert.vercel.app";

export function urlCompletaPropostaPublica(caminhoOuUrl: string): string {
  const valor = caminhoOuUrl.trim();
  if (!valor) {
    return valor;
  }

  const url = new URL(valor, `${ORIGEM_APP_PUBLICADO}/`);
  return `${ORIGEM_APP_PUBLICADO}${url.pathname}${url.search}${url.hash}`;
}

export function caminhoPropostaPublica(caminhoOuUrl: string): string {
  const valor = caminhoOuUrl.trim();
  if (!valor) {
    return valor;
  }

  const url = new URL(valor, `${ORIGEM_APP_PUBLICADO}/`);
  return `${url.pathname}${url.search}${url.hash}`;
}
