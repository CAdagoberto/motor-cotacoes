-- Cadastro de clientes reutilizáveis e etapas persistidas do funil.

create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  celular text not null,
  email text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint clientes_nome_preenchido check (char_length(trim(nome)) > 0),
  constraint clientes_celular_preenchido check (char_length(trim(celular)) > 0),
  constraint clientes_email_preenchido check (char_length(trim(email)) > 0)
);

create index if not exists clientes_usuario_nome_idx
  on public.clientes (usuario_id, lower(nome));
create index if not exists clientes_usuario_email_idx
  on public.clientes (usuario_id, lower(email));
create index if not exists clientes_usuario_celular_idx
  on public.clientes (usuario_id, celular);

create table if not exists public.negociacoes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  cliente_id uuid references public.clientes(id),
  etapa text not null default 'novo_lead',
  placa text,
  tipo text,
  marca text,
  modelo text,
  ano_modelo smallint,
  valor_fipe_centavos bigint,
  base text,
  uf char(2),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint negociacoes_etapa_valida
    check (etapa in ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida')),
  constraint negociacoes_tipo_valido
    check (tipo is null or tipo in ('carro', 'moto', 'caminhao')),
  constraint negociacoes_ano_valido
    check (ano_modelo is null or ano_modelo between 1900 and 2100),
  constraint negociacoes_fipe_nao_negativa
    check (valor_fipe_centavos is null or valor_fipe_centavos >= 0)
);

create index if not exists negociacoes_usuario_etapa_atualizacao_idx
  on public.negociacoes (usuario_id, etapa, atualizado_em desc);
create index if not exists negociacoes_cliente_idx
  on public.negociacoes (cliente_id);

alter table public.cotacoes
  add column if not exists negociacao_id uuid;

-- Migra o histórico anterior sem mesclar clientes automaticamente.
drop trigger if exists cotacoes_imutaveis_update on public.cotacoes;

insert into public.clientes (id, usuario_id, nome, celular, email, criado_em, atualizado_em)
select
  cotacao.id,
  cotacao.autor_id,
  trim(cotacao.snapshot -> 'entrada' -> 'cliente' ->> 'nome'),
  trim(cotacao.snapshot -> 'entrada' -> 'cliente' ->> 'celular'),
  trim(cotacao.snapshot -> 'entrada' -> 'cliente' ->> 'email'),
  cotacao.criado_em,
  cotacao.criado_em
from public.cotacoes as cotacao
where cotacao.autor_id is not null
  and exists (select 1 from auth.users as usuario where usuario.id = cotacao.autor_id)
  and jsonb_typeof(cotacao.snapshot -> 'entrada' -> 'cliente') = 'object'
  and nullif(trim(cotacao.snapshot -> 'entrada' -> 'cliente' ->> 'nome'), '') is not null
  and nullif(trim(cotacao.snapshot -> 'entrada' -> 'cliente' ->> 'celular'), '') is not null
  and nullif(trim(cotacao.snapshot -> 'entrada' -> 'cliente' ->> 'email'), '') is not null
on conflict (id) do nothing;

insert into public.negociacoes (
  id,
  usuario_id,
  cliente_id,
  etapa,
  placa,
  tipo,
  marca,
  modelo,
  ano_modelo,
  valor_fipe_centavos,
  base,
  uf,
  criado_em,
  atualizado_em
)
select
  cotacao.id,
  cotacao.autor_id,
  cliente.id,
  'cotacao',
  nullif(upper(regexp_replace(coalesce(cotacao.snapshot -> 'entrada' ->> 'placa', ''), '[[:space:]-]', '', 'g')), ''),
  case
    when cotacao.snapshot -> 'entrada' ->> 'tipo' in ('carro', 'moto', 'caminhao')
      then cotacao.snapshot -> 'entrada' ->> 'tipo'
    else null
  end,
  nullif(cotacao.snapshot -> 'entrada' ->> 'marca', ''),
  nullif(cotacao.snapshot -> 'entrada' ->> 'modelo', ''),
  case
    when cotacao.snapshot -> 'entrada' ->> 'ano_modelo' ~ '^[0-9]{4}$'
      then (cotacao.snapshot -> 'entrada' ->> 'ano_modelo')::smallint
    else null
  end,
  case
    when cotacao.snapshot -> 'entrada' ->> 'valor_fipe_centavos' ~ '^[0-9]+$'
      then (cotacao.snapshot -> 'entrada' ->> 'valor_fipe_centavos')::bigint
    else null
  end,
  nullif(cotacao.snapshot -> 'entrada' ->> 'base', ''),
  case
    when cotacao.snapshot -> 'entrada' ->> 'uf' ~ '^[A-Za-z]{2}$'
      then upper(cotacao.snapshot -> 'entrada' ->> 'uf')::char(2)
    else null
  end,
  cotacao.criado_em,
  cotacao.criado_em
from public.cotacoes as cotacao
left join public.clientes as cliente on cliente.id = cotacao.id
where cotacao.autor_id is not null
  and exists (select 1 from auth.users as usuario where usuario.id = cotacao.autor_id)
on conflict (id) do nothing;

update public.cotacoes as cotacao
set
  cliente_id = cliente.id,
  negociacao_id = negociacao.id
from public.negociacoes as negociacao
left join public.clientes as cliente on cliente.id = negociacao.id
where negociacao.id = cotacao.id
  and negociacao.usuario_id = cotacao.autor_id;

update public.cotacoes
set cliente_id = null, negociacao_id = null
where id not in (select id from public.negociacoes);

create trigger cotacoes_imutaveis_update
before update on public.cotacoes
for each row
execute function public.impedir_alteracao_cotacao();

alter table public.cotacoes
  drop constraint if exists cotacoes_cliente_id_fkey,
  drop constraint if exists cotacoes_negociacao_id_fkey;

alter table public.cotacoes
  add constraint cotacoes_cliente_id_fkey
    foreign key (cliente_id) references public.clientes(id) not valid,
  add constraint cotacoes_negociacao_id_fkey
    foreign key (negociacao_id) references public.negociacoes(id) not valid;

alter table public.cotacoes
  validate constraint cotacoes_cliente_id_fkey,
  validate constraint cotacoes_negociacao_id_fkey;

create index if not exists cotacoes_negociacao_id_idx
  on public.cotacoes (negociacao_id);

alter table public.clientes enable row level security;
alter table public.negociacoes enable row level security;

drop policy if exists clientes_leitura_propria on public.clientes;
create policy clientes_leitura_propria
  on public.clientes for select to authenticated
  using (usuario_id = auth.uid());
drop policy if exists negociacoes_leitura_propria on public.negociacoes;
create policy negociacoes_leitura_propria
  on public.negociacoes for select to authenticated
  using (usuario_id = auth.uid());

grant select on public.clientes, public.negociacoes to authenticated;
grant select on public.clientes, public.negociacoes to service_role;
grant insert, update, delete on public.clientes, public.negociacoes to service_role;

create or replace function public.buscar_clientes(p_usuario_id uuid, p_busca text)
returns table (id uuid, nome text, celular text, email text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select cliente.id, cliente.nome, cliente.celular, cliente.email
  from public.clientes as cliente
  where cliente.usuario_id = p_usuario_id
    and char_length(trim(coalesce(p_busca, ''))) >= 2
    and (
      cliente.nome ilike '%' || trim(p_busca) || '%'
      or cliente.email ilike '%' || trim(p_busca) || '%'
      or (
        regexp_replace(trim(p_busca), '[^0-9]', '', 'g') <> ''
        and regexp_replace(cliente.celular, '[^0-9]', '', 'g')
          like '%' || regexp_replace(trim(p_busca), '[^0-9]', '', 'g') || '%'
      )
    )
  order by cliente.atualizado_em desc, cliente.nome
  limit 10;
$$;

create or replace function public.criar_negociacao(
  p_usuario_id uuid,
  p_cliente_id uuid,
  p_cliente_nome text,
  p_cliente_celular text,
  p_cliente_email text,
  p_placa text,
  p_tipo text,
  p_marca text,
  p_modelo text,
  p_ano_modelo integer,
  p_valor_fipe_centavos bigint,
  p_base text,
  p_uf text
)
returns public.negociacoes
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  registro public.negociacoes;
  cliente_id_final uuid;
begin
  if p_usuario_id is null then
    raise exception 'O usuário autenticado é obrigatório.';
  end if;
  if p_cliente_id is not null then
    select cliente.id into cliente_id_final
    from public.clientes as cliente
    where cliente.id = p_cliente_id
      and cliente.usuario_id = p_usuario_id;
    if cliente_id_final is null then
      raise exception 'O cliente selecionado não pertence ao usuário autenticado.';
    end if;
  else
    if nullif(trim(p_cliente_nome), '') is null
      or nullif(trim(p_cliente_celular), '') is null
      or nullif(trim(p_cliente_email), '') is null then
      raise exception 'Nome, celular e e-mail do cliente são obrigatórios.';
    end if;
    insert into public.clientes (usuario_id, nome, celular, email)
    values (p_usuario_id, trim(p_cliente_nome), trim(p_cliente_celular), lower(trim(p_cliente_email)))
    returning id into cliente_id_final;
  end if;

  if p_placa is null or p_placa !~ '^([A-Z]{3}[0-9]{4}|[A-Z]{3}[0-9][A-Z0-9][0-9]{2})$' then
    raise exception 'A placa do veículo é inválida.';
  end if;
  if p_tipo is null or p_tipo not in ('carro', 'moto', 'caminhao')
    or nullif(trim(p_marca), '') is null
    or nullif(trim(p_modelo), '') is null then
    raise exception 'Os dados do veículo são obrigatórios.';
  end if;
  if p_ano_modelo is null or p_ano_modelo not between 1900 and 2100 then
    raise exception 'O ano-modelo do veículo é inválido.';
  end if;
  if p_valor_fipe_centavos is null or p_valor_fipe_centavos < 0 then
    raise exception 'O valor FIPE é inválido.';
  end if;
  if nullif(trim(p_base), '') is null or p_uf is null or p_uf !~ '^[A-Z]{2}$' then
    raise exception 'A base e a UF são obrigatórias.';
  end if;

  insert into public.negociacoes (
    usuario_id,
    cliente_id,
    etapa,
    placa,
    tipo,
    marca,
    modelo,
    ano_modelo,
    valor_fipe_centavos,
    base,
    uf
  )
  values (
    p_usuario_id,
    cliente_id_final,
    'novo_lead',
    p_placa,
    p_tipo,
    trim(p_marca),
    trim(p_modelo),
    p_ano_modelo,
    p_valor_fipe_centavos,
    trim(p_base),
    p_uf
  )
  returning * into registro;

  return registro;
end;
$$;

create or replace function public.atualizar_negociacao_lead(
  p_usuario_id uuid,
  p_negociacao_id uuid,
  p_cliente_id uuid,
  p_cliente_nome text,
  p_cliente_celular text,
  p_cliente_email text,
  p_placa text,
  p_tipo text,
  p_marca text,
  p_modelo text,
  p_ano_modelo integer,
  p_valor_fipe_centavos bigint,
  p_base text,
  p_uf text
)
returns public.negociacoes
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  registro public.negociacoes;
  cliente_id_final uuid;
begin
  select * into registro
  from public.negociacoes
  where id = p_negociacao_id
    and usuario_id = p_usuario_id;
  if not found or exists (
    select 1 from public.cotacoes
    where negociacao_id = p_negociacao_id
  ) then
    raise exception 'Somente negociações sem cotação podem ser atualizadas.';
  end if;

  if p_cliente_id is not null then
    select cliente.id into cliente_id_final
    from public.clientes as cliente
    where cliente.id = p_cliente_id
      and cliente.usuario_id = p_usuario_id;
    if cliente_id_final is null then
      raise exception 'O cliente selecionado não pertence ao usuário autenticado.';
    end if;
  else
    if nullif(trim(p_cliente_nome), '') is null
      or nullif(trim(p_cliente_celular), '') is null
      or nullif(trim(p_cliente_email), '') is null then
      raise exception 'Nome, celular e e-mail do cliente são obrigatórios.';
    end if;
    insert into public.clientes (usuario_id, nome, celular, email)
    values (p_usuario_id, trim(p_cliente_nome), trim(p_cliente_celular), lower(trim(p_cliente_email)))
    returning id into cliente_id_final;
  end if;

  if p_placa is null or p_placa !~ '^([A-Z]{3}[0-9]{4}|[A-Z]{3}[0-9][A-Z0-9][0-9]{2})$'
    or p_tipo is null or p_tipo not in ('carro', 'moto', 'caminhao')
    or nullif(trim(p_marca), '') is null
    or nullif(trim(p_modelo), '') is null
    or p_ano_modelo is null or p_ano_modelo not between 1900 and 2100
    or p_valor_fipe_centavos is null or p_valor_fipe_centavos < 0
    or nullif(trim(p_base), '') is null or p_uf is null or p_uf !~ '^[A-Z]{2}$' then
    raise exception 'Os dados do veículo ou da cotação são inválidos.';
  end if;

  update public.negociacoes
  set
    cliente_id = cliente_id_final,
    placa = p_placa,
    tipo = p_tipo,
    marca = trim(p_marca),
    modelo = trim(p_modelo),
    ano_modelo = p_ano_modelo,
    valor_fipe_centavos = p_valor_fipe_centavos,
    base = trim(p_base),
    uf = p_uf,
    atualizado_em = now()
  where id = p_negociacao_id
    and usuario_id = p_usuario_id
  returning * into registro;

  return registro;
end;
$$;

drop function if exists public.confirmar_cotacao(uuid, text, date, uuid, jsonb, text);

create or replace function public.confirmar_cotacao(
  p_autor_id uuid,
  p_autor_nome text,
  p_data_comercial date,
  p_cliente_id uuid,
  p_snapshot jsonb,
  p_chave_idempotencia text default null,
  p_negociacao_id uuid default null
)
returns public.cotacoes
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  registro public.cotacoes;
  status_snapshot text;
  motivo_snapshot text;
  chave text;
begin
  if p_autor_id is null then
    raise exception 'O responsável autenticado é obrigatório.';
  end if;
  if p_autor_nome is null or char_length(trim(p_autor_nome)) = 0 then
    raise exception 'O nome do responsável é obrigatório.';
  end if;
  if p_cliente_id is not null and not exists (
    select 1 from public.clientes
    where id = p_cliente_id
      and usuario_id = p_autor_id
  ) then
    raise exception 'O cliente não pertence ao responsável autenticado.';
  end if;
  if p_negociacao_id is not null and not exists (
    select 1 from public.negociacoes
    where id = p_negociacao_id
      and usuario_id = p_autor_id
      and cliente_id is not distinct from p_cliente_id
  ) then
    raise exception 'A negociação não pertence ao responsável autenticado.';
  end if;

  chave := nullif(trim(p_chave_idempotencia), '');
  if chave is not null then
    select * into registro
    from public.cotacoes
    where chave_idempotencia = chave
      and autor_id = p_autor_id;
    if found then
      if p_negociacao_id is not null
        and registro.negociacao_id is distinct from p_negociacao_id then
        raise exception 'A chave de idempotência já foi usada em outra negociação.';
      end if;
      return registro;
    end if;
  end if;

  status_snapshot := coalesce(p_snapshot -> 'resultado' ->> 'status', p_snapshot ->> 'status');
  if status_snapshot not in ('ok', 'fora_da_tabela') then
    raise exception 'Somente cotações calculadas podem ser confirmadas.';
  end if;
  motivo_snapshot := coalesce(p_snapshot -> 'resultado' ->> 'motivo', p_snapshot ->> 'motivo');

  begin
    insert into public.cotacoes (
      autor,
      autor_id,
      autor_nome,
      data_comercial,
      cliente_id,
      negociacao_id,
      status,
      motivo,
      snapshot,
      chave_idempotencia
    )
    values (
      trim(p_autor_nome),
      p_autor_id,
      trim(p_autor_nome),
      p_data_comercial,
      p_cliente_id,
      p_negociacao_id,
      status_snapshot,
      motivo_snapshot,
      p_snapshot,
      chave
    )
    returning * into registro;
  exception
    when unique_violation then
      select * into registro
      from public.cotacoes
      where chave_idempotencia = chave
        and autor_id = p_autor_id;
      if not found then
        raise;
      end if;
      if p_negociacao_id is not null
        and registro.negociacao_id is distinct from p_negociacao_id then
        raise exception 'A chave de idempotência já foi usada em outra negociação.';
      end if;
  end;

  if p_negociacao_id is not null then
    update public.negociacoes
    set
      etapa = case when etapa = 'novo_lead' then 'cotacao' else etapa end,
      atualizado_em = now()
    where id = p_negociacao_id
      and usuario_id = p_autor_id;
  end if;

  return registro;
end;
$$;

revoke all on function public.buscar_clientes(uuid, text) from public, anon, authenticated;
revoke all on function public.criar_negociacao(uuid, uuid, text, text, text, text, text, text, text, integer, bigint, text, text) from public, anon, authenticated;
revoke all on function public.atualizar_negociacao_lead(uuid, uuid, uuid, text, text, text, text, text, text, text, integer, bigint, text, text) from public, anon, authenticated;
revoke all on function public.confirmar_cotacao(uuid, text, date, uuid, jsonb, text, uuid) from public, anon, authenticated;

grant execute on function public.buscar_clientes(uuid, text) to service_role;
grant execute on function public.criar_negociacao(uuid, uuid, text, text, text, text, text, text, text, integer, bigint, text, text) to service_role;
grant execute on function public.atualizar_negociacao_lead(uuid, uuid, uuid, text, text, text, text, text, text, text, integer, bigint, text, text) to service_role;
grant execute on function public.confirmar_cotacao(uuid, text, date, uuid, jsonb, text, uuid) to service_role;

notify pgrst, 'reload schema';
