-- Catálogo operacional do motor de cotações.
-- Dinheiro em centavos inteiros. Datas AAAA-MM-DD.
-- RLS permanece ativo em todas as tabelas.

create extension if not exists pgcrypto;

create table if not exists public.dados_carga (
  versao text primary key,
  moeda text not null,
  notas jsonb not null default '[]'::jsonb,
  carregado_em timestamptz not null default now()
);

create table if not exists public.regionais (
  id text primary key,
  nome text not null
);

create table if not exists public.regional_ufs (
  regional_id text not null references public.regionais (id) on delete cascade,
  uf char(2) not null,
  primary key (regional_id, uf),
  constraint regional_ufs_uf_unica unique (uf),
  constraint regional_ufs_uf_formato check (uf ~ '^[A-Z]{2}$')
);

create table if not exists public.bases (
  id text primary key,
  nome text not null,
  publico text not null,
  constraint bases_publico_valido check (publico in ('interno', 'externo'))
);

create table if not exists public.base_regionais (
  base_id text not null references public.bases (id) on delete cascade,
  regional_id text not null references public.regionais (id) on delete cascade,
  primary key (base_id, regional_id)
);

create table if not exists public.categorias (
  id text primary key,
  nome text not null,
  tipo_veiculo text not null,
  desempate integer not null,
  constraint categorias_tipo_valido check (tipo_veiculo in ('carro', 'moto', 'caminhao'))
);

create table if not exists public.servicos (
  id text primary key,
  nome text not null,
  tipo text not null,
  descricao text
);

create table if not exists public.adicionais (
  id text primary key,
  nome text not null,
  preco_centavos integer not null,
  constraint adicionais_preco_nao_negativo check (preco_centavos >= 0)
);

create table if not exists public.adicional_conflitos (
  adicional_id text not null references public.adicionais (id) on delete cascade,
  conflita_com_id text not null references public.adicionais (id) on delete cascade,
  primary key (adicional_id, conflita_com_id),
  constraint adicional_conflitos_diferentes check (adicional_id <> conflita_com_id)
);

create table if not exists public.planos (
  id text primary key,
  nome text not null,
  descricao text,
  tipo_veiculo text not null,
  ordem integer not null,
  constraint planos_tipo_valido check (tipo_veiculo in ('carro', 'moto', 'caminhao'))
);

create table if not exists public.plano_regionais (
  plano_id text not null references public.planos (id) on delete cascade,
  regional_id text not null references public.regionais (id) on delete cascade,
  primary key (plano_id, regional_id)
);

create table if not exists public.plano_composicao_servicos (
  plano_id text not null references public.planos (id) on delete cascade,
  regional_id text not null references public.regionais (id) on delete cascade,
  servico_id text not null references public.servicos (id),
  detalhe text,
  ordem integer not null,
  primary key (plano_id, regional_id, ordem)
);

create table if not exists public.plano_composicao_adicionais (
  plano_id text not null references public.planos (id) on delete cascade,
  regional_id text not null references public.regionais (id) on delete cascade,
  adicional_id text not null references public.adicionais (id),
  preco_centavos integer not null,
  primary key (plano_id, regional_id, adicional_id),
  constraint plano_adicionais_preco_nao_negativo check (preco_centavos >= 0)
);

create table if not exists public.listas_veiculos (
  id text primary key
);

create table if not exists public.tabelas_preco (
  id text primary key,
  regional_id text not null references public.regionais (id),
  nome text not null,
  vigente_de date not null,
  vigente_ate date,
  adesao_padrao_centavos integer not null,
  lista_veiculos_id text not null references public.listas_veiculos (id),
  constraint tabelas_preco_adesao_nao_negativa check (adesao_padrao_centavos >= 0),
  constraint tabelas_preco_vigencia check (vigente_ate is null or vigente_ate >= vigente_de)
);

create table if not exists public.tabela_tetos (
  tabela_id text not null references public.tabelas_preco (id) on delete cascade,
  categoria_id text not null references public.categorias (id),
  teto_centavos integer not null,
  primary key (tabela_id, categoria_id),
  constraint tabela_tetos_nao_negativo check (teto_centavos >= 0)
);

create table if not exists public.faixas (
  id text primary key,
  tabela_id text not null references public.tabelas_preco (id) on delete cascade,
  categoria_id text not null references public.categorias (id),
  fipe_de_centavos integer not null,
  fipe_ate_centavos integer not null,
  adesao_centavos integer,
  participacao_tipo text not null,
  participacao_centavos integer,
  participacao_bps integer,
  cobra_rastreador boolean not null default false,
  constraint faixas_intervalo check (
    fipe_de_centavos >= 0
    and fipe_ate_centavos >= fipe_de_centavos
  ),
  constraint faixas_adesao_nao_negativa check (adesao_centavos is null or adesao_centavos >= 0),
  constraint faixas_participacao_tipo check (participacao_tipo in ('fixa', 'percentual')),
  constraint faixas_participacao_valores check (
    (
      participacao_tipo = 'fixa'
      and participacao_centavos is not null
      and participacao_centavos >= 0
      and participacao_bps is null
    )
    or (
      participacao_tipo = 'percentual'
      and participacao_bps is not null
      and participacao_bps >= 0
      and participacao_centavos is null
    )
  )
);

create table if not exists public.faixa_mensalidades (
  faixa_id text not null references public.faixas (id) on delete cascade,
  plano_id text not null references public.planos (id),
  mensalidade_centavos integer not null,
  primary key (faixa_id, plano_id),
  constraint faixa_mensalidades_nao_negativa check (mensalidade_centavos >= 0)
);

create table if not exists public.lista_veiculo_marcas (
  id uuid primary key default gen_random_uuid(),
  lista_id text not null references public.listas_veiculos (id) on delete cascade,
  categoria_id text not null references public.categorias (id),
  marca text not null,
  ano_minimo integer,
  constraint lista_marcas_unicas unique (lista_id, categoria_id, marca)
);

create table if not exists public.lista_veiculo_familias (
  marca_id uuid not null references public.lista_veiculo_marcas (id) on delete cascade,
  familia text not null,
  primary key (marca_id, familia)
);

create table if not exists public.lista_veiculo_versoes (
  marca_id uuid not null references public.lista_veiculo_marcas (id) on delete cascade,
  versao text not null,
  primary key (marca_id, versao)
);

create table if not exists public.casos_conferencia (
  id text primary key,
  titulo text not null,
  regras text[] not null,
  entrada jsonb not null,
  esperado jsonb not null
);

create index if not exists faixas_tabela_categoria_idx
  on public.faixas (tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos);

create index if not exists tabelas_preco_regional_vigencia_idx
  on public.tabelas_preco (regional_id, vigente_de, vigente_ate);

create index if not exists lista_marcas_lista_categoria_idx
  on public.lista_veiculo_marcas (lista_id, categoria_id);

do $$
declare
  tabela text;
begin
  foreach tabela in array array[
    'dados_carga',
    'regionais',
    'regional_ufs',
    'bases',
    'base_regionais',
    'categorias',
    'servicos',
    'adicionais',
    'adicional_conflitos',
    'planos',
    'plano_regionais',
    'plano_composicao_servicos',
    'plano_composicao_adicionais',
    'listas_veiculos',
    'tabelas_preco',
    'tabela_tetos',
    'faixas',
    'faixa_mensalidades',
    'lista_veiculo_marcas',
    'lista_veiculo_familias',
    'lista_veiculo_versoes',
    'casos_conferencia'
  ]
  loop
    execute format('alter table public.%I enable row level security', tabela);
    execute format('drop policy if exists catalogo_leitura_autenticada on public.%I', tabela);
    execute format(
      'create policy catalogo_leitura_autenticada on public.%I for select to authenticated using (true)',
      tabela
    );
    execute format(
      'grant select on table public.%I to authenticated',
      tabela
    );
    execute format(
      'grant select, insert, update, delete on table public.%I to service_role',
      tabela
    );
  end loop;
end $$;

grant usage on schema public to authenticated, service_role;

notify pgrst, 'reload schema';
