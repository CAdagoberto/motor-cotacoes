import { createAdminClient } from "@/lib/supabase/admin";
import { selectAll } from "@/lib/supabase/select-all";
import { resolverPerfil } from "@/modules/auth/domain/perfil";
import type { TipoVeiculo } from "@/modules/cotacoes/models/types/catalogo";

export type RegionalLeitura = {
  id: string;
  nome: string;
  ufs: string[];
};

export type BaseLeitura = {
  id: string;
  nome: string;
  publico: string;
  regionais: string[];
};

export type ServicoLeitura = {
  id: string;
  nome: string;
  tipo: string;
  descricao: string | null;
};

export type AdicionalLeitura = {
  id: string;
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
};

export type ComposicaoPlanoLeitura = {
  servicos: { servico: string; detalhe: string | null }[];
  adicionais: { adicional: string; preco_centavos: number }[];
};

export type PlanoLeitura = {
  id: string;
  nome: string;
  descricao: string | null;
  tipo_veiculo: TipoVeiculo;
  ordem: number;
  regionais: string[];
  composicao: Record<string, ComposicaoPlanoLeitura>;
};

export type FaixaPrecoLeitura = {
  id: string;
  categoria_id: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao_tipo: "fixa" | "percentual";
  participacao_centavos: number | null;
  participacao_bps: number | null;
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
};

export type TabelaLeitura = {
  id: string;
  nome: string;
  regional_id: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  lista_veiculos_id: string;
  teto_centavos: Record<string, number>;
  faixas: FaixaPrecoLeitura[];
};

export type CategoriaLeitura = {
  id: string;
  nome: string;
};

export type ListaVeiculosLeitura = {
  id: string;
};

export type UsuarioLeitura = {
  id: string;
  email: string;
  perfil: string;
};

function admin() {
  return createAdminClient();
}

export async function listarRegionais(): Promise<RegionalLeitura[]> {
  const client = admin();
  const [regionais, ufs] = await Promise.all([
    selectAll<{ id: string; nome: string }>(client, "regionais", "id, nome"),
    selectAll<{ regional_id: string; uf: string }>(
      client,
      "regional_ufs",
      "regional_id, uf",
    ),
  ]);

  return regionais.sort((a, b) => a.nome.localeCompare(b.nome)).map((regional) => ({
    id: regional.id,
    nome: regional.nome,
    ufs: ufs
      .filter((item) => item.regional_id === regional.id)
      .map((item) => item.uf)
      .sort(),
  }));
}

export async function listarBases(): Promise<BaseLeitura[]> {
  const client = admin();
  const [bases, vinculos] = await Promise.all([
    selectAll<{ id: string; nome: string; publico: string }>(
      client,
      "bases",
      "id, nome, publico",
    ),
    selectAll<{ base_id: string; regional_id: string }>(
      client,
      "base_regionais",
      "base_id, regional_id",
    ),
  ]);

  return bases.sort((a, b) => a.nome.localeCompare(b.nome)).map((base) => ({
    id: base.id,
    nome: base.nome,
    publico: base.publico,
    regionais: vinculos
      .filter((item) => item.base_id === base.id)
      .map((item) => item.regional_id),
  }));
}

export async function listarServicos(): Promise<ServicoLeitura[]> {
  return (
    await selectAll<ServicoLeitura>(
      admin(),
      "servicos",
      "id, nome, tipo, descricao",
    )
  ).sort((a, b) => a.nome.localeCompare(b.nome));
}

export async function listarAdicionais(): Promise<AdicionalLeitura[]> {
  const client = admin();
  const [adicionais, conflitos] = await Promise.all([
    selectAll<{ id: string; nome: string; preco_centavos: number }>(
      client,
      "adicionais",
      "id, nome, preco_centavos",
    ),
    selectAll<{ adicional_id: string; conflita_com_id: string }>(
      client,
      "adicional_conflitos",
      "adicional_id, conflita_com_id",
    ),
  ]);

  return adicionais.sort((a, b) => a.nome.localeCompare(b.nome)).map((adicional) => ({
    ...adicional,
    conflita_com: conflitos
      .filter((conflito) => conflito.adicional_id === adicional.id)
      .map((conflito) => conflito.conflita_com_id),
  }));
}

export async function listarPlanos(): Promise<PlanoLeitura[]> {
  const client = admin();
  const [planos, vinculos, servicos, adicionais] = await Promise.all([
    selectAll<{
      id: string;
      nome: string;
      descricao: string | null;
      tipo_veiculo: TipoVeiculo;
      ordem: number;
    }>(client, "planos", "id, nome, descricao, tipo_veiculo, ordem"),
    selectAll<{ plano_id: string; regional_id: string }>(
      client,
      "plano_regionais",
      "plano_id, regional_id",
    ),
    selectAll<{
      plano_id: string;
      regional_id: string;
      servico_id: string;
      detalhe: string | null;
      ordem: number;
    }>(client, "plano_composicao_servicos", "plano_id, regional_id, servico_id, detalhe, ordem"),
    selectAll<{
      plano_id: string;
      regional_id: string;
      adicional_id: string;
      preco_centavos: number;
    }>(
      client,
      "plano_composicao_adicionais",
      "plano_id, regional_id, adicional_id, preco_centavos",
    ),
  ]);

  return planos.sort((a, b) => a.ordem - b.ordem).map((plano) => ({
    id: plano.id,
    nome: plano.nome,
    descricao: plano.descricao,
    tipo_veiculo: plano.tipo_veiculo,
    ordem: plano.ordem,
    regionais: vinculos
      .filter((item) => item.plano_id === plano.id)
      .map((item) => item.regional_id),
    composicao: Object.fromEntries(
      vinculos
        .filter((item) => item.plano_id === plano.id)
        .map(({ regional_id }) => [
          regional_id,
          {
            servicos: servicos
              .filter(
                (item) => item.plano_id === plano.id && item.regional_id === regional_id,
              )
              .sort((a, b) => a.ordem - b.ordem)
              .map((item) => ({
                servico: item.servico_id,
                detalhe: item.detalhe,
              })),
            adicionais: adicionais
              .filter(
                (item) => item.plano_id === plano.id && item.regional_id === regional_id,
              )
              .map((item) => ({
                adicional: item.adicional_id,
                preco_centavos: item.preco_centavos,
              })),
          },
        ]),
    ),
  }));
}

export async function listarTabelas(): Promise<TabelaLeitura[]> {
  const client = admin();
  const [tabelas, faixas, tetos, mensalidades] = await Promise.all([
    selectAll<{
      id: string;
      nome: string;
      regional_id: string;
      vigente_de: string;
      vigente_ate: string | null;
      adesao_padrao_centavos: number;
      lista_veiculos_id: string;
    }>(
      client,
      "tabelas_preco",
      "id, nome, regional_id, vigente_de, vigente_ate, adesao_padrao_centavos, lista_veiculos_id",
    ),
    selectAll<FaixaPrecoLeitura & { tabela_id: string }>(
      client,
      "faixas",
      "id, tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos, adesao_centavos, participacao_tipo, participacao_centavos, participacao_bps, cobra_rastreador",
    ),
    selectAll<{ tabela_id: string; categoria_id: string; teto_centavos: number }>(
      client,
      "tabela_tetos",
      "tabela_id, categoria_id, teto_centavos",
    ),
    selectAll<{ faixa_id: string; plano_id: string; mensalidade_centavos: number }>(
      client,
      "faixa_mensalidades",
      "faixa_id, plano_id, mensalidade_centavos",
    ),
  ]);

  return tabelas.sort((a, b) => b.vigente_de.localeCompare(a.vigente_de)).map((tabela) => ({
    id: tabela.id,
    nome: tabela.nome,
    regional_id: tabela.regional_id,
    vigente_de: tabela.vigente_de,
    vigente_ate: tabela.vigente_ate,
    adesao_padrao_centavos: tabela.adesao_padrao_centavos,
    lista_veiculos_id: tabela.lista_veiculos_id,
    teto_centavos: Object.fromEntries(
      tetos
        .filter((teto) => teto.tabela_id === tabela.id)
        .map((teto) => [teto.categoria_id, teto.teto_centavos]),
    ),
    faixas: faixas
      .filter((faixa) => faixa.tabela_id === tabela.id)
      .sort((a, b) => a.fipe_de_centavos - b.fipe_de_centavos)
      .map((faixa) => ({
        id: faixa.id,
        categoria_id: faixa.categoria_id,
        fipe_de_centavos: faixa.fipe_de_centavos,
        fipe_ate_centavos: faixa.fipe_ate_centavos,
        adesao_centavos: faixa.adesao_centavos,
        participacao_tipo: faixa.participacao_tipo,
        participacao_centavos: faixa.participacao_centavos,
        participacao_bps: faixa.participacao_bps,
        cobra_rastreador: faixa.cobra_rastreador,
        mensalidades: Object.fromEntries(
          mensalidades
            .filter((mensalidade) => mensalidade.faixa_id === faixa.id)
            .map((mensalidade) => [
              mensalidade.plano_id,
              mensalidade.mensalidade_centavos,
            ]),
        ),
      })),
  }));
}

export async function listarCategorias(): Promise<CategoriaLeitura[]> {
  const client = admin();
  const categorias = await selectAll<CategoriaLeitura & { desempate: number }>(
    client,
    "categorias",
    "id, nome, desempate",
  );
  return categorias.sort((a, b) => a.desempate - b.desempate);
}

export async function listarListasVeiculos(): Promise<ListaVeiculosLeitura[]> {
  return (await selectAll<ListaVeiculosLeitura>(admin(), "listas_veiculos", "id")).sort((a, b) =>
    a.id.localeCompare(b.id),
  );
}

export async function listarUfs(): Promise<string[]> {
  const ufs = await selectAll<{ uf: string }>(admin(), "regional_ufs", "uf");
  return ufs.map((item) => item.uf).sort();
}

export async function listarUsuarios(): Promise<UsuarioLeitura[]> {
  const { data, error } = await admin().auth.admin.listUsers({ perPage: 100 });
  if (error) {
    throw new Error("Falha ao ler os usuários.");
  }

  return data.users.map((usuario) => ({
    id: usuario.id,
    email: usuario.email ?? usuario.id,
    perfil: resolverPerfil(usuario.app_metadata?.perfil ?? usuario.app_metadata?.role),
  }));
}
