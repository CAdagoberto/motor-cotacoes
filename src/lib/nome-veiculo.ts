import { normalizarTexto } from "@/modules/cotacoes/domain/rules/normalizar";

const FAMILIAS_COMPOSTAS = [
  "RANGE ROVER EVOQUE",
  "RANGE ROVER VOGUE",
  "COROLLA CROSS",
  "C4 CACTUS",
  "CLASSE A",
  "CLASSE B",
  "CLASSE R",
  "SANTA FE",
  "XC 40",
  "XC 60",
  "XC 90",
  "A 200",
  "A 250",
  "A 35",
];

function formatarTrecho(trecho: string, siglaCurta: boolean): string {
  return trecho
    .split("-")
    .map((parte) => {
      if (!parte) {
        return parte;
      }
      if (/\d/.test(parte) || parte.length <= 2 || (siglaCurta && parte.length <= 3)) {
        return parte.toLocaleUpperCase("pt-BR");
      }
      return parte.charAt(0).toLocaleUpperCase("pt-BR") + parte.slice(1).toLocaleLowerCase("pt-BR");
    })
    .join("-");
}

function formatarNome(nome: string, siglaCurta = false): string {
  return nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((parte) => formatarTrecho(parte, siglaCurta))
    .join(" ");
}

export function nomeMarcaCurto(marca: string): string {
  const [curta] = marca.split(" - ");
  return formatarNome(curta || marca, true);
}

export function nomeModeloEnxuto(modelo: string): string {
  const modeloLimpo = modelo.trim();
  if (!modeloLimpo) {
    return "";
  }

  const normalizado = normalizarTexto(modeloLimpo);
  const familia = FAMILIAS_COMPOSTAS.map((item) => ({
    item,
    normalizada: normalizarTexto(item),
  }))
    .filter((item) => item.normalizada.length > 0 && normalizado.startsWith(item.normalizada))
    .sort((a, b) => b.normalizada.length - a.normalizada.length)[0];

  if (familia) {
    return formatarNome(familia.item);
  }

  const [inicio] = modeloLimpo.split(/\s+/);
  return formatarNome(inicio || modeloLimpo);
}

export function nomeVeiculoEnxuto(marca: string | null, modelo: string | null): string {
  const partes = [
    marca?.trim() ? nomeMarcaCurto(marca) : "",
    modelo?.trim() ? nomeModeloEnxuto(modelo) : "",
  ].filter(Boolean);

  return partes.join(" ") || "Veículo sem identificação";
}
