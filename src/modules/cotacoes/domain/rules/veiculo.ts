import type {
  CatalogoCategoria,
  CatalogoLista,
  CatalogoMarca,
  TipoVeiculo,
} from "../../models/types/catalogo";
import { normalizarTexto } from "./normalizar";

export type CorrespondenciaVeiculo = {
  categoria: CatalogoCategoria;
  marca: CatalogoMarca;
  tipo: "versao" | "familia";
  familia?: string;
};

export function categoriasDoTipo(
  categorias: CatalogoCategoria[],
  tipo: TipoVeiculo,
): CatalogoCategoria[] {
  if (tipo === "caminhao") {
    return categorias.filter((categoria) => categoria.id === "caminhao");
  }

  if (tipo === "moto") {
    return categorias.filter((categoria) => categoria.id === "moto");
  }

  return categorias.filter((categoria) =>
    ["carro", "importado", "caminhonete_especial", "van"].includes(categoria.id),
  );
}

function marcasDaCategoria(
  lista: CatalogoLista | undefined,
  categoriaId: string,
  marcaNormalizada: string,
): CatalogoMarca[] {
  const marcas = lista?.[categoriaId] ?? [];
  return marcas.filter((item) => normalizarTexto(item.marca) === marcaNormalizada);
}

export function identificarVeiculo(
  lista: CatalogoLista | undefined,
  categorias: CatalogoCategoria[],
  tipo: TipoVeiculo,
  marca: string,
  modelo: string,
): CorrespondenciaVeiculo | { categoria: CatalogoCategoria; tipo: "tipo" } | undefined {
  if (tipo === "caminhao") {
    const categoria = categorias.find((item) => item.id === "caminhao");
    return categoria ? { categoria, tipo: "tipo" } : undefined;
  }

  const candidatas = categoriasDoTipo(categorias, tipo);
  const marcaNormalizada = normalizarTexto(marca);
  const modeloNormalizado = normalizarTexto(modelo);

  const versoes: CorrespondenciaVeiculo[] = [];
  const familias: Array<CorrespondenciaVeiculo & { tamanho: number }> = [];

  for (const categoria of candidatas) {
    for (const marcaCatalogo of marcasDaCategoria(lista, categoria.id, marcaNormalizada)) {
      const versaoIgual = marcaCatalogo.versoes.some(
        (versao) => normalizarTexto(versao) === modeloNormalizado,
      );
      if (versaoIgual) {
        versoes.push({ categoria, marca: marcaCatalogo, tipo: "versao" });
        continue;
      }

      const familiasCompativeis = marcaCatalogo.familias
        .map((familia) => ({ familia, normalizada: normalizarTexto(familia) }))
        .filter((item) => item.normalizada.length > 0 && modeloNormalizado.startsWith(item.normalizada))
        .sort((a, b) => b.normalizada.length - a.normalizada.length);

      const melhor = familiasCompativeis[0];
      if (melhor) {
        familias.push({
          categoria,
          marca: marcaCatalogo,
          tipo: "familia",
          familia: melhor.familia,
          tamanho: melhor.normalizada.length,
        });
      }
    }
  }

  if (versoes.length > 0) {
    return [...versoes].sort((a, b) => a.categoria.desempate - b.categoria.desempate)[0];
  }

  if (familias.length === 0) {
    return undefined;
  }

  const maiorTamanho = Math.max(...familias.map((item) => item.tamanho));
  return familias
    .filter((item) => item.tamanho === maiorTamanho)
    .sort((a, b) => a.categoria.desempate - b.categoria.desempate)[0];
}

export function anoNaoCoberto(
  marca: CatalogoMarca | undefined,
  anoModelo?: number,
): number | undefined {
  if (!marca || marca.ano_minimo === null || anoModelo === undefined) {
    return undefined;
  }

  return anoModelo < marca.ano_minimo ? marca.ano_minimo : undefined;
}
