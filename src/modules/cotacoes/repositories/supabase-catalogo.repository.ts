import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Catalogo,
  CatalogoFaixa,
  CatalogoLista,
  CatalogoMarca,
  CatalogoPlano,
  CatalogoTabela,
  ParticipacaoCatalogo,
  TipoVeiculo,
} from "../models/types/catalogo";
import type { CatalogoRepository } from "./catalogo.repository";

async function selectAll<T>(client: SupabaseClient, table: string): Promise<T[]> {
  const pageSize = 1000;
  const { count, error: countError } = await client
    .from(table)
    .select("*", { count: "exact", head: true });

  if (countError) {
    throw new Error(`Falha ao ler ${table}.`);
  }

  const total = count ?? 0;
  if (total === 0) {
    return [];
  }

  const pages = Math.ceil(total / pageSize);
  const resultados = await Promise.all(
    Array.from({ length: pages }, async (_, index) => {
      const from = index * pageSize;
      const { data, error } = await client.from(table).select("*").range(from, from + pageSize - 1);
      if (error) {
        throw new Error(`Falha ao ler ${table}.`);
      }
      return (data ?? []) as T[];
    }),
  );

  return resultados.flat();
}

export class SupabaseCatalogoRepository implements CatalogoRepository {
  constructor(private readonly client: SupabaseClient) {}

  async carregar(): Promise<Catalogo> {
    const [
      carga,
      regionais,
      regionalUfs,
      bases,
      baseRegionais,
      categorias,
      servicos,
      adicionais,
      conflitos,
      planos,
      planoRegionais,
      composicaoServicos,
      composicaoAdicionais,
      tabelas,
      tetos,
      faixas,
      mensalidades,
      marcas,
      familias,
      versoes,
    ] = await Promise.all([
      selectAll<{ versao: string }>(this.client, "dados_carga"),
      selectAll<{ id: string; nome: string }>(this.client, "regionais"),
      selectAll<{ regional_id: string; uf: string }>(this.client, "regional_ufs"),
      selectAll<{ id: string; nome: string; publico: string }>(this.client, "bases"),
      selectAll<{ base_id: string; regional_id: string }>(this.client, "base_regionais"),
      selectAll<{
        id: string;
        nome: string;
        tipo_veiculo: TipoVeiculo;
        desempate: number;
      }>(this.client, "categorias"),
      selectAll<{ id: string; nome: string; tipo: string; descricao: string | null }>(
        this.client,
        "servicos",
      ),
      selectAll<{ id: string; nome: string; preco_centavos: number }>(this.client, "adicionais"),
      selectAll<{ adicional_id: string; conflita_com_id: string }>(
        this.client,
        "adicional_conflitos",
      ),
      selectAll<{
        id: string;
        nome: string;
        descricao: string | null;
        tipo_veiculo: TipoVeiculo;
        ordem: number;
      }>(this.client, "planos"),
      selectAll<{ plano_id: string; regional_id: string }>(this.client, "plano_regionais"),
      selectAll<{
        plano_id: string;
        regional_id: string;
        servico_id: string;
        detalhe: string | null;
        ordem: number;
      }>(this.client, "plano_composicao_servicos"),
      selectAll<{
        plano_id: string;
        regional_id: string;
        adicional_id: string;
        preco_centavos: number;
      }>(this.client, "plano_composicao_adicionais"),
      selectAll<{
        id: string;
        regional_id: string;
        nome: string;
        vigente_de: string;
        vigente_ate: string | null;
        adesao_padrao_centavos: number;
        lista_veiculos_id: string;
      }>(this.client, "tabelas_preco"),
      selectAll<{ tabela_id: string; categoria_id: string; teto_centavos: number }>(
        this.client,
        "tabela_tetos",
      ),
      selectAll<{
        id: string;
        tabela_id: string;
        categoria_id: string;
        fipe_de_centavos: number;
        fipe_ate_centavos: number;
        adesao_centavos: number | null;
        participacao_tipo: "fixa" | "percentual";
        participacao_centavos: number | null;
        participacao_bps: number | null;
        cobra_rastreador: boolean;
      }>(this.client, "faixas"),
      selectAll<{ faixa_id: string; plano_id: string; mensalidade_centavos: number }>(
        this.client,
        "faixa_mensalidades",
      ),
      selectAll<{
        id: string;
        lista_id: string;
        categoria_id: string;
        marca: string;
        ano_minimo: number | null;
      }>(this.client, "lista_veiculo_marcas"),
      selectAll<{ marca_id: string; familia: string }>(this.client, "lista_veiculo_familias"),
      selectAll<{ marca_id: string; versao: string }>(this.client, "lista_veiculo_versoes"),
    ]);

    const ufsPorRegional = groupBy(regionalUfs, (item) => item.regional_id);
    const regionaisPorBase = groupBy(baseRegionais, (item) => item.base_id);
    const conflitosPorAdicional = groupBy(conflitos, (item) => item.adicional_id);
    const regionaisPorPlano = groupBy(planoRegionais, (item) => item.plano_id);
    const servicosPorPlano = groupBy(
      composicaoServicos,
      (item) => `${item.plano_id}|${item.regional_id}`,
    );
    const adicionaisPorPlano = groupBy(
      composicaoAdicionais,
      (item) => `${item.plano_id}|${item.regional_id}`,
    );
    const tetosPorTabela = groupBy(tetos, (item) => item.tabela_id);
    const faixasPorTabela = groupBy(faixas, (item) => item.tabela_id);
    const mensalidadesPorFaixa = groupBy(mensalidades, (item) => item.faixa_id);
    const familiasPorMarca = groupBy(familias, (item) => item.marca_id);
    const versoesPorMarca = groupBy(versoes, (item) => item.marca_id);

    const listas: Record<string, CatalogoLista> = {};
    for (const marca of marcas) {
      listas[marca.lista_id] ??= {};
      listas[marca.lista_id][marca.categoria_id] ??= [];
      const item: CatalogoMarca = {
        marca: marca.marca,
        ano_minimo: marca.ano_minimo,
        familias: (familiasPorMarca.get(marca.id) ?? []).map((familia) => familia.familia),
        versoes: (versoesPorMarca.get(marca.id) ?? []).map((versao) => versao.versao),
      };
      listas[marca.lista_id][marca.categoria_id].push(item);
    }

    const planosCatalogo: CatalogoPlano[] = planos.map((plano) => {
      const composicao: CatalogoPlano["composicao"] = {};
      for (const regional of regionaisPorPlano.get(plano.id) ?? []) {
        const chave = `${plano.id}|${regional.regional_id}`;
        composicao[regional.regional_id] = {
          servicos: [...(servicosPorPlano.get(chave) ?? [])]
            .sort((a, b) => a.ordem - b.ordem)
            .map((item) => ({
              servico: item.servico_id,
              detalhe: item.detalhe ?? undefined,
            })),
          adicionais: (adicionaisPorPlano.get(chave) ?? []).map((item) => ({
            adicional: item.adicional_id,
            preco_centavos: item.preco_centavos,
          })),
        };
      }

      return {
        id: plano.id,
        nome: plano.nome,
        descricao: plano.descricao ?? undefined,
        tipo_veiculo: plano.tipo_veiculo,
        ordem: plano.ordem,
        regionais: (regionaisPorPlano.get(plano.id) ?? []).map((item) => item.regional_id),
        composicao,
      };
    });

    const tabelasCatalogo: CatalogoTabela[] = tabelas.map((tabela) => {
      const faixasTabela: CatalogoFaixa[] = (faixasPorTabela.get(tabela.id) ?? []).map((faixa) => {
        const participacao: ParticipacaoCatalogo =
          faixa.participacao_tipo === "fixa"
            ? { tipo: "fixa", centavos: faixa.participacao_centavos ?? 0 }
            : { tipo: "percentual", bps: faixa.participacao_bps ?? 0 };

        return {
          categoria: faixa.categoria_id,
          fipe_de_centavos: faixa.fipe_de_centavos,
          fipe_ate_centavos: faixa.fipe_ate_centavos,
          adesao_centavos: faixa.adesao_centavos,
          participacao,
          cobra_rastreador: faixa.cobra_rastreador,
          mensalidades: Object.fromEntries(
            (mensalidadesPorFaixa.get(faixa.id) ?? []).map((item) => [
              item.plano_id,
              item.mensalidade_centavos,
            ]),
          ),
        };
      });

      return {
        id: tabela.id,
        regional: tabela.regional_id,
        nome: tabela.nome,
        vigente_de: asDate(tabela.vigente_de),
        vigente_ate: tabela.vigente_ate ? asDate(tabela.vigente_ate) : null,
        adesao_padrao_centavos: tabela.adesao_padrao_centavos,
        lista_de_veiculos: tabela.lista_veiculos_id,
        teto_centavos: Object.fromEntries(
          (tetosPorTabela.get(tabela.id) ?? []).map((item) => [
            item.categoria_id,
            item.teto_centavos,
          ]),
        ),
        faixas: faixasTabela,
      };
    });

    return {
      versao: carga[0]?.versao ?? "desconhecida",
      regionais: regionais.map((regional) => ({
        id: regional.id,
        nome: regional.nome,
        ufs: (ufsPorRegional.get(regional.id) ?? []).map((item) => item.uf),
      })),
      bases: bases.map((base) => ({
        id: base.id,
        nome: base.nome,
        publico: base.publico,
        regionais: (regionaisPorBase.get(base.id) ?? []).map((item) => item.regional_id),
      })),
      categorias,
      servicos: servicos.map((servico) => ({
        id: servico.id,
        nome: servico.nome,
        tipo: servico.tipo,
        descricao: servico.descricao ?? undefined,
      })),
      adicionais: adicionais.map((adicional) => ({
        id: adicional.id,
        nome: adicional.nome,
        preco_centavos: adicional.preco_centavos,
        conflita_com: (conflitosPorAdicional.get(adicional.id) ?? []).map(
          (item) => item.conflita_com_id,
        ),
      })),
      planos: planosCatalogo,
      tabelas: tabelasCatalogo,
      listas_de_veiculos: listas,
    };
  }
}

function asDate(value: string): string {
  return value.slice(0, 10);
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const groupKey = key(item);
    const current = groups.get(groupKey) ?? [];
    current.push(item);
    groups.set(groupKey, current);
  }
  return groups;
}
