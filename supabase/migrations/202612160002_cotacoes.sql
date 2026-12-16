-- Snapshots imutáveis das cotações (R26).
-- Numeração sequencial transacional. Alterações posteriores na tabela comercial
-- não podem modificar uma cotação já registrada.

create sequence if not exists public.cotacoes_numero_seq;

create table if not exists public.cotacoes (
  numero bigint primary key default nextval('public.cotacoes_numero_seq'),
  criado_em timestamptz not null default now(),
  autor text not null,
  status text not null,
  snapshot jsonb not null,
  constraint cotacoes_autor_preenchido check (char_length(trim(autor)) > 0),
  constraint cotacoes_status_valido check (status in ('ok', 'fora_da_tabela'))
);

create or replace function public.impedir_alteracao_cotacao()
returns trigger
language plpgsql
as $$
begin
  raise exception 'O snapshot da cotação é imutável.';
end;
$$;

drop trigger if exists cotacoes_imutaveis_update on public.cotacoes;
create trigger cotacoes_imutaveis_update
before update on public.cotacoes
for each row
execute function public.impedir_alteracao_cotacao();

drop trigger if exists cotacoes_imutaveis_delete on public.cotacoes;
create trigger cotacoes_imutaveis_delete
before delete on public.cotacoes
for each row
execute function public.impedir_alteracao_cotacao();

create or replace function public.confirmar_cotacao(p_autor text, p_snapshot jsonb)
returns public.cotacoes
language plpgsql
security definer
set search_path = public
as $$
declare
  registro public.cotacoes;
  status_snapshot text;
begin
  if p_autor is null or char_length(trim(p_autor)) = 0 then
    raise exception 'O autor da cotação é obrigatório.';
  end if;

  status_snapshot := p_snapshot ->> 'status';
  if status_snapshot not in ('ok', 'fora_da_tabela') then
    raise exception 'Somente cotações calculadas podem ser confirmadas.';
  end if;

  insert into public.cotacoes (autor, status, snapshot)
  values (trim(p_autor), status_snapshot, p_snapshot)
  returning * into registro;

  return registro;
end;
$$;

alter table public.cotacoes enable row level security;

drop policy if exists cotacoes_leitura_autenticada on public.cotacoes;
create policy cotacoes_leitura_autenticada
  on public.cotacoes
  for select
  to authenticated
  using (true);

grant select on table public.cotacoes to authenticated;
grant select, insert on table public.cotacoes to service_role;
grant usage, select on sequence public.cotacoes_numero_seq to service_role;
grant execute on function public.confirmar_cotacao(text, jsonb) to service_role;

notify pgrst, 'reload schema';
