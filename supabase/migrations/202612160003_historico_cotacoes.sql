-- Etapa 3: identificação única, responsável autenticado, data comercial
-- e histórico filtrável no banco. Snapshots continuam imutáveis.

drop trigger if exists cotacoes_imutaveis_update on public.cotacoes;
drop trigger if exists cotacoes_imutaveis_delete on public.cotacoes;

alter table public.cotacoes
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists autor_id uuid,
  add column if not exists autor_nome text,
  add column if not exists data_comercial date,
  add column if not exists cliente_id uuid,
  add column if not exists motivo text;

update public.cotacoes
set
  id = coalesce(id, gen_random_uuid()),
  autor_nome = coalesce(autor_nome, autor, 'legado'),
  data_comercial = coalesce(
    data_comercial,
    nullif(snapshot -> 'entrada' ->> 'data', '')::date,
    nullif(snapshot -> 'dados' ->> 'data', '')::date,
    nullif(snapshot ->> 'data', '')::date,
    criado_em::date
  ),
  motivo = coalesce(motivo, snapshot ->> 'motivo', snapshot -> 'resultado' ->> 'motivo'),
  snapshot = case
    when snapshot ? 'resultado' then snapshot
    else jsonb_build_object('entrada', '{}'::jsonb, 'resultado', snapshot)
  end
where true;

alter table public.cotacoes
  alter column id set not null,
  alter column autor_nome set not null,
  alter column data_comercial set not null;

alter table public.cotacoes drop constraint if exists cotacoes_pkey;
alter table public.cotacoes add constraint cotacoes_pkey primary key (id);
alter table public.cotacoes drop constraint if exists cotacoes_numero_unico;
alter table public.cotacoes add constraint cotacoes_numero_unico unique (numero);

alter table public.cotacoes drop constraint if exists cotacoes_motivo_valido;
alter table public.cotacoes
  add constraint cotacoes_motivo_valido check (
    motivo is null
    or motivo in ('nao_coberto', 'ano_nao_coberto', 'sem_faixa', 'acima_do_teto')
  );

create index if not exists cotacoes_autor_id_idx on public.cotacoes (autor_id, criado_em desc);
create index if not exists cotacoes_cliente_id_idx on public.cotacoes (cliente_id);
create index if not exists cotacoes_criado_em_idx on public.cotacoes (criado_em desc);
create index if not exists cotacoes_status_motivo_idx on public.cotacoes (status, motivo);

create trigger cotacoes_imutaveis_update
before update on public.cotacoes
for each row
execute function public.impedir_alteracao_cotacao();

create trigger cotacoes_imutaveis_delete
before delete on public.cotacoes
for each row
execute function public.impedir_alteracao_cotacao();

drop function if exists public.confirmar_cotacao(text, jsonb);

create or replace function public.confirmar_cotacao(
  p_autor_id uuid,
  p_autor_nome text,
  p_data_comercial date,
  p_cliente_id uuid,
  p_snapshot jsonb
)
returns public.cotacoes
language plpgsql
security definer
set search_path = public
as $$
declare
  registro public.cotacoes;
  status_snapshot text;
  motivo_snapshot text;
begin
  if p_autor_id is null then
    raise exception 'O responsável autenticado é obrigatório.';
  end if;

  if p_autor_nome is null or char_length(trim(p_autor_nome)) = 0 then
    raise exception 'O nome do responsável é obrigatório.';
  end if;

  status_snapshot := coalesce(p_snapshot -> 'resultado' ->> 'status', p_snapshot ->> 'status');
  if status_snapshot not in ('ok', 'fora_da_tabela') then
    raise exception 'Somente cotações calculadas podem ser confirmadas.';
  end if;

  motivo_snapshot := coalesce(p_snapshot -> 'resultado' ->> 'motivo', p_snapshot ->> 'motivo');

  insert into public.cotacoes (
    autor,
    autor_id,
    autor_nome,
    data_comercial,
    cliente_id,
    status,
    motivo,
    snapshot
  )
  values (
    trim(p_autor_nome),
    p_autor_id,
    trim(p_autor_nome),
    p_data_comercial,
    p_cliente_id,
    status_snapshot,
    motivo_snapshot,
    p_snapshot
  )
  returning * into registro;

  return registro;
end;
$$;

grant execute on function public.confirmar_cotacao(uuid, text, date, uuid, jsonb) to service_role;

notify pgrst, 'reload schema';
