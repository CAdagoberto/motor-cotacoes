const IDENTIFICADOR_CATALOGO = /^[a-zA-Z0-9_-]+$/;
const IDENTIFICADOR_FAIXA = /^[a-zA-Z0-9_:-]+$/;

export function identificadorCatalogoValido(id: string): boolean {
  return IDENTIFICADOR_CATALOGO.test(id);
}

export function identificadorFaixaValido(id: string): boolean {
  return IDENTIFICADOR_FAIXA.test(id);
}
