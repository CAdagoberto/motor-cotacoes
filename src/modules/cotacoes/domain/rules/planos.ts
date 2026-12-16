import type {
  Catalogo,
  CatalogoFaixa,
  CatalogoPlano,
} from "../../models/types/catalogo";
import type { AdicionalCotado, ServicoCotado } from "../../models/types/cotacao";

export function planosDisponiveis(
  catalogo: Catalogo,
  faixa: CatalogoFaixa,
  regionalId: string,
): CatalogoPlano[] {
  return catalogo.planos
    .filter(
      (plano) =>
        faixa.mensalidades[plano.id] !== undefined && plano.regionais.includes(regionalId),
    )
    .sort((a, b) => a.ordem - b.ordem);
}

export function servicosDoPlano(
  catalogo: Catalogo,
  plano: CatalogoPlano,
  regionalId: string,
): ServicoCotado[] {
  const composicao = plano.composicao[regionalId];
  if (!composicao) {
    return [];
  }

  return composicao.servicos.flatMap((item) => {
    const servico = catalogo.servicos.find((atual) => atual.id === item.servico);
    if (!servico) {
      return [];
    }

    const detalhe = item.detalhe ?? null;
    return [
      {
        id: servico.id,
        nome: servico.nome,
        detalhe,
        texto: detalhe ? `${servico.nome} — ${detalhe}` : servico.nome,
      },
    ];
  });
}

export function adicionaisOfertados(
  catalogo: Catalogo,
  plano: CatalogoPlano,
  regionalId: string,
  marcados: string[],
): AdicionalCotado[] {
  const composicao = plano.composicao[regionalId];
  if (!composicao) {
    return [];
  }

  const marcadosUnicos = new Set(marcados);

  return composicao.adicionais.flatMap((item) => {
    const adicional = catalogo.adicionais.find((atual) => atual.id === item.adicional);
    if (!adicional) {
      return [];
    }

    return [
      {
        id: adicional.id,
        nome: adicional.nome,
        preco_centavos: item.preco_centavos,
        marcado: marcadosUnicos.has(adicional.id),
      },
    ];
  });
}

export function adicionaisConflitantes(
  catalogo: Catalogo,
  marcados: string[],
): boolean {
  const ids = [...new Set(marcados)];
  for (let i = 0; i < ids.length; i += 1) {
    const atual = catalogo.adicionais.find((item) => item.id === ids[i]);
    if (!atual) {
      continue;
    }

    for (let j = i + 1; j < ids.length; j += 1) {
      const outro = ids[j];
      const outroCatalogo = catalogo.adicionais.find((item) => item.id === outro);
      if (atual.conflita_com.includes(outro) || outroCatalogo?.conflita_com.includes(atual.id)) {
        return true;
      }
    }
  }

  return false;
}
