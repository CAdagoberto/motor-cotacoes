export function formatarReaisDigitando(bruto: string): string {
  const limpo = bruto.replace(/[^\d,]/g, "");
  if (!limpo) {
    return "";
  }

  const temVirgula = limpo.includes(",");
  const [inteiroBruto = "", ...resto] = limpo.split(",");
  const inteiro = inteiroBruto.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  if (!temVirgula) {
    return inteiro;
  }

  const decimais = resto.join("").slice(0, 2);
  return `${inteiro || "0"},${decimais}`;
}

export function reaisParaCentavos(valor: string): number | null {
  const normalizado = valor.replace(/\./g, "").replace(",", ".").trim();
  if (!normalizado || normalizado === ".") {
    return null;
  }

  const reais = Number(normalizado);
  if (!Number.isFinite(reais) || reais < 0) {
    return null;
  }

  return Math.round(reais * 100);
}

export function formatarCelularDigitando(bruto: string): string {
  const digitos = bruto.replace(/\D/g, "").slice(0, 11);
  if (!digitos) {
    return "";
  }

  const ddd = digitos.slice(0, 2);
  if (digitos.length <= 2) {
    return `(${ddd}`;
  }

  const resto = digitos.slice(2);
  if (resto.length <= 4) {
    return `(${ddd}) ${resto}`;
  }

  if (digitos.length <= 10) {
    return `(${ddd}) ${resto.slice(0, 4)}-${resto.slice(4)}`;
  }

  return `(${ddd}) ${resto.slice(0, 5)}-${resto.slice(5)}`;
}

export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function dataComercialHoje(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
}

export function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
}
