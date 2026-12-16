import { parseCotacaoInput } from "../models/schemas/cotacao-input";
import type { Catalogo, CatalogoMarca } from "../models/types/catalogo";
import type {
  CotacaoForaDaTabela,
  CotacaoInput,
  CotacaoResult,
  CupomPercentual,
  MotivoForaDaTabela,
  PlanoCotado,
} from "../models/types/cotacao";
import { calcularMensalidadeFinal, somarAdicionais } from "./calculators/mensalidade";
import { calcularParticipacao } from "./calculators/participacao";
import { MENSAGENS_ERRO, mensagemForaDaTabela } from "./errors/cotacao-messages";
import { adesaoDaFaixa, faixasDaCategoria, identificarFaixa, tetoDaCategoria } from "./rules/faixa";
import { normalizarTexto } from "./rules/normalizar";
import {
  adicionaisConflitantes,
  adicionaisOfertados,
  planosDisponiveis,
  servicosDoPlano,
} from "./rules/planos";
import { resolverRegionalEBase } from "./rules/regional";
import { selecionarTabelaVigente } from "./rules/tabela";
import { calcularValidade } from "./rules/validade";
import { anoNaoCoberto, identificarVeiculo } from "./rules/veiculo";

function erro(codigo: keyof typeof MENSAGENS_ERRO): CotacaoResult {
  return {
    status: "erro",
    codigo,
    mensagem: MENSAGENS_ERRO[codigo],
  };
}

function foraDaTabela(params: {
  motivo: MotivoForaDaTabela;
  regional: string;
  tabela: string;
  categoria: string | null;
  teto_centavos?: number | null;
  cobre_desde?: number | null;
  data: string;
}): CotacaoForaDaTabela {
  return {
    status: "fora_da_tabela",
    motivo: params.motivo,
    codigo: params.motivo,
    mensagem: mensagemForaDaTabela(params.motivo, {
      teto_centavos: params.teto_centavos ?? undefined,
      cobre_desde: params.cobre_desde ?? undefined,
    }),
    regional: params.regional,
    tabela: params.tabela,
    categoria: params.categoria,
    teto_centavos: params.teto_centavos ?? null,
    cobre_desde: params.cobre_desde ?? null,
    data: params.data,
    valida_ate: calcularValidade(params.data),
  };
}

function marcadosOfertados(ofertados: string[], pedidos: string[] | undefined): string[] {
  const oferta = new Set(ofertados);
  return [...new Set(pedidos ?? [])].filter((id) => oferta.has(id)).sort();
}

export function cotar(rawInput: unknown, catalogo: Catalogo): CotacaoResult {
  const parsed = parseCotacaoInput(rawInput);
  if (!parsed.ok) {
    return {
      status: "erro",
      codigo: "entrada_invalida",
      mensagem: parsed.mensagem,
    };
  }

  return cotarValidado(parsed.value, catalogo);
}

export function cotarValidado(input: CotacaoInput, catalogo: Catalogo): CotacaoResult {
  const contexto = resolverRegionalEBase(catalogo, input.base, input.uf);
  if (!contexto.ok) {
    return erro(contexto.codigo);
  }

  const tabela = selecionarTabelaVigente(catalogo.tabelas, contexto.regional.id, input.data);
  if (!tabela) {
    return erro("sem_tabela_vigente");
  }

  const lista = catalogo.listas_de_veiculos[tabela.lista_de_veiculos];
  const identificado = identificarVeiculo(
    lista,
    catalogo.categorias,
    input.tipo,
    input.marca,
    input.modelo,
  );

  if (!identificado) {
    return foraDaTabela({
      motivo: "nao_coberto",
      regional: contexto.regional.id,
      tabela: tabela.id,
      categoria: null,
      data: input.data,
    });
  }

  const marcaCatalogo: CatalogoMarca | undefined =
    "marca" in identificado ? identificado.marca : undefined;
  const cobreDesde = anoNaoCoberto(marcaCatalogo, input.ano_modelo);
  if (cobreDesde !== undefined) {
    return foraDaTabela({
      motivo: "ano_nao_coberto",
      regional: contexto.regional.id,
      tabela: tabela.id,
      categoria: identificado.categoria.id,
      cobre_desde: cobreDesde,
      data: input.data,
    });
  }

  const categoriaId = identificado.categoria.id;
  const faixas = faixasDaCategoria(tabela, categoriaId);
  if (faixas.length === 0) {
    return foraDaTabela({
      motivo: "sem_faixa",
      regional: contexto.regional.id,
      tabela: tabela.id,
      categoria: categoriaId,
      data: input.data,
    });
  }

  const teto = tetoDaCategoria(tabela, categoriaId);
  if (teto !== undefined && input.valor_fipe_centavos > teto) {
    return foraDaTabela({
      motivo: "acima_do_teto",
      regional: contexto.regional.id,
      tabela: tabela.id,
      categoria: categoriaId,
      teto_centavos: teto,
      data: input.data,
    });
  }

  const faixa = identificarFaixa(tabela, categoriaId, input.valor_fipe_centavos);
  if (!faixa) {
    return foraDaTabela({
      motivo: "sem_faixa",
      regional: contexto.regional.id,
      tabela: tabela.id,
      categoria: categoriaId,
      data: input.data,
    });
  }

  const planos = planosDisponiveis(catalogo, faixa, contexto.regional.id);
  if (planos.length === 0) {
    return erro("sem_plano_na_faixa");
  }

  if (input.plano && !planos.some((plano) => plano.id === input.plano)) {
    return erro("plano_indisponivel");
  }

  const adesaoOriginal = adesaoDaFaixa(tabela, faixa);
  const cupom = input.cupom_pct ?? null;
  const planosCotados: PlanoCotado[] = [];

  for (const plano of planos) {
    const ofertados = adicionaisOfertados(
      catalogo,
      plano,
      contexto.regional.id,
      input.adicionais?.[plano.id] ?? [],
    );
    const marcados = marcadosOfertados(
      ofertados.map((item) => item.id),
      input.adicionais?.[plano.id],
    );

    if (adicionaisConflitantes(catalogo, marcados)) {
      return erro("adicionais_conflitantes");
    }

    const adicionaisMarcados = ofertados.filter((item) => marcados.includes(item.id));
    const adicionaisCentavos = somarAdicionais(
      adicionaisMarcados.map((item) => item.preco_centavos),
    );
    const mensalidadeOriginal = faixa.mensalidades[plano.id];
    const adesaoFinal = input.adesoes?.[plano.id] ?? adesaoOriginal;

    planosCotados.push({
      plano: plano.id,
      nome: plano.nome,
      selecionado: input.plano === plano.id,
      servicos: servicosDoPlano(catalogo, plano, contexto.regional.id),
      adicionais: ofertados.map((item) => ({
        ...item,
        marcado: marcados.includes(item.id),
      })),
      adicionais_marcados: marcados,
      mensalidade_original_centavos: mensalidadeOriginal,
      adicionais_centavos: adicionaisCentavos,
      cupom_pct: cupom,
      mensalidade_final_centavos: calcularMensalidadeFinal(
        mensalidadeOriginal,
        adicionaisCentavos,
        cupom ?? undefined,
      ),
      adesao_original_centavos: adesaoOriginal,
      adesao_final_centavos: adesaoFinal,
    });
  }

  const planoEscolhido = input.plano ?? null;
  const planoDaAdesao = planosCotados.find((plano) => plano.plano === planoEscolhido);
  const adesaoFinalCotacao = planoDaAdesao?.adesao_final_centavos ?? adesaoOriginal;

  return {
    status: "ok",
    dados: {
      regional: { id: contexto.regional.id, nome: contexto.regional.nome },
      base: { id: contexto.base.id, nome: contexto.base.nome },
      tabela: {
        id: tabela.id,
        nome: tabela.nome,
        vigente_de: tabela.vigente_de,
        vigente_ate: tabela.vigente_ate,
      },
      categoria: { id: identificado.categoria.id, nome: identificado.categoria.nome },
      veiculo: {
        marca: input.marca,
        modelo: input.modelo,
        marca_normalizada: normalizarTexto(input.marca),
        modelo_normalizado: normalizarTexto(input.modelo),
        correspondencia: identificado.tipo,
      },
      ano_modelo: input.ano_modelo ?? null,
      valor_fipe_centavos: input.valor_fipe_centavos,
      faixa: {
        de_centavos: faixa.fipe_de_centavos,
        ate_centavos: faixa.fipe_ate_centavos,
      },
      participacao: calcularParticipacao(faixa, input.valor_fipe_centavos),
      cobra_rastreador: faixa.cobra_rastreador,
      planos: planosCotados,
      plano_escolhido: planoEscolhido,
      adesao_original_centavos: adesaoOriginal,
      adesao_final_centavos: adesaoFinalCotacao,
      cupom_pct: cupom as CupomPercentual | null,
      data: input.data,
      valida_ate: calcularValidade(input.data),
    },
  };
}
