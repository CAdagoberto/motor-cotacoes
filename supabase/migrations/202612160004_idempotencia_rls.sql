-- Etapa 3: chave de idempotência e leitura restrita ao responsável.
-- A numeração continua na sequence e o insert permanece na função transacional.

alter table public.cotacoes
  add column if not exists chave_idempotencia text;

create unique index if not exists cotacoes_chave_idempotencia_unica
  on public.cotacoes (chave_idempotencia)
  where chave_idempotencia is not null;

drop function if exists public.confirmar_cotacao(uuid, text, date, uuid, jsonb);

create or replace function public.confirmar_cotacao(
  p_autor_id uuid,
  p_autor_nome text,
  p_data_comercial date,
  p_cliente_id uuid,
  p_snapshot jsonb,
  p_chave_idempotencia text default null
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
  chave text;
begin
  if p_autor_id is null then
    raise exception 'O responsável autenticado é obrigatório.';
  end if;

  if p_autor_nome is null or char_length(trim(p_autor_nome)) = 0 then
    raise exception 'O nome do responsável é obrigatório.';
  end if;

  chave := nullif(trim(p_chave_idempotencia), '');

  if chave is not null then
    select * into registro
    from public.cotacoes
    where chave_idempotencia = chave;

    if found then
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
      where chave_idempotencia = chave;

      if not found then
        raise;
      end if;
  end;

  return registro;
end;
$$;

drop policy if exists cotacoes_leitura_autenticada on public.cotacoes;
drop policy if exists cotacoes_leitura_propria on public.cotacoes;
create policy cotacoes_leitura_propria
  on public.cotacoes
  for select
  to authenticated
  using (autor_id = auth.uid());

grant execute on function public.confirmar_cotacao(uuid, text, date, uuid, jsonb, text) to service_role;

notify pgrst, 'reload schema';
