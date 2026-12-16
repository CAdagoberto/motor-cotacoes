import { createAdminClient } from "@/lib/supabase/admin";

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
};

export type PlanoLeitura = {
  id: string;
  nome: string;
  tipo_veiculo: string;
  regionais: string[];
};

export type TabelaLeitura = {
  id: string;
  nome: string;
  regional_id: string;
  vigente_de: string;
  vigente_ate: string | null;
  faixas: number;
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
  const [{ data: regionais, error }, { data: ufs, error: ufsError }] = await Promise.all([
    client.from("regionais").select("id, nome").order("nome"),
    client.from("regional_ufs").select("regional_id, uf").order("uf"),
  ]);

  if (error || ufsError) {
    throw new Error("Falha ao ler as regionais.");
  }

  return (regionais ?? []).map((regional) => ({
    id: regional.id,
    nome: regional.nome,
    ufs: (ufs ?? [])
      .filter((item) => item.regional_id === regional.id)
      .map((item) => item.uf),
  }));
}

export async function listarBases(): Promise<BaseLeitura[]> {
  const client = admin();
  const [{ data: bases, error }, { data: vinculos, error: vinculoError }] = await Promise.all([
    client.from("bases").select("id, nome, publico").order("nome"),
    client.from("base_regionais").select("base_id, regional_id"),
  ]);

  if (error || vinculoError) {
    throw new Error("Falha ao ler as bases.");
  }

  return (bases ?? []).map((base) => ({
    id: base.id,
    nome: base.nome,
    publico: base.publico,
    regionais: (vinculos ?? [])
      .filter((item) => item.base_id === base.id)
      .map((item) => item.regional_id),
  }));
}

export async function listarServicos(): Promise<ServicoLeitura[]> {
  const { data, error } = await admin()
    .from("servicos")
    .select("id, nome, tipo, descricao")
    .order("nome");

  if (error) {
    throw new Error("Falha ao ler os serviços.");
  }

  return data ?? [];
}

export async function listarAdicionais(): Promise<AdicionalLeitura[]> {
  const { data, error } = await admin()
    .from("adicionais")
    .select("id, nome, preco_centavos")
    .order("nome");

  if (error) {
    throw new Error("Falha ao ler os adicionais.");
  }

  return data ?? [];
}

export async function listarPlanos(): Promise<PlanoLeitura[]> {
  const client = admin();
  const [{ data: planos, error }, { data: vinculos, error: vinculoError }] = await Promise.all([
    client.from("planos").select("id, nome, tipo_veiculo, ordem").order("ordem"),
    client.from("plano_regionais").select("plano_id, regional_id"),
  ]);

  if (error || vinculoError) {
    throw new Error("Falha ao ler os planos.");
  }

  return (planos ?? []).map((plano) => ({
    id: plano.id,
    nome: plano.nome,
    tipo_veiculo: plano.tipo_veiculo,
    regionais: (vinculos ?? [])
      .filter((item) => item.plano_id === plano.id)
      .map((item) => item.regional_id),
  }));
}

export async function listarTabelas(): Promise<TabelaLeitura[]> {
  const client = admin();
  const [{ data: tabelas, error }, { data: faixas, error: faixaError }] = await Promise.all([
    client
      .from("tabelas_preco")
      .select("id, nome, regional_id, vigente_de, vigente_ate")
      .order("vigente_de", { ascending: false }),
    client.from("faixas").select("tabela_id"),
  ]);

  if (error || faixaError) {
    throw new Error("Falha ao ler as tabelas de preço.");
  }

  return (tabelas ?? []).map((tabela) => ({
    id: tabela.id,
    nome: tabela.nome,
    regional_id: tabela.regional_id,
    vigente_de: tabela.vigente_de,
    vigente_ate: tabela.vigente_ate,
    faixas: (faixas ?? []).filter((faixa) => faixa.tabela_id === tabela.id).length,
  }));
}

export async function listarUfs(): Promise<string[]> {
  const { data, error } = await admin().from("regional_ufs").select("uf").order("uf");
  if (error) {
    throw new Error("Falha ao ler os estados.");
  }
  return (data ?? []).map((item) => item.uf);
}

export async function listarUsuarios(): Promise<UsuarioLeitura[]> {
  const { data, error } = await admin().auth.admin.listUsers({ perPage: 100 });
  if (error) {
    throw new Error("Falha ao ler os usuários.");
  }

  return data.users.map((usuario) => ({
    id: usuario.id,
    email: usuario.email ?? usuario.id,
    perfil:
      usuario.app_metadata?.perfil === "administrador" || usuario.app_metadata?.role === "admin"
        ? "administrador"
        : "vendedor",
  }));
}
