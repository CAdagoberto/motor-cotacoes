create table if not exists public.negociacao_rascunhos (
  id uuid not null default gen_random_uuid() unique,
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  dados jsonb not null,
  atualizado_em timestamptz not null default now(),
  constraint negociacao_rascunhos_dados_objeto check (jsonb_typeof(dados) = 'object')
);

alter table public.negociacao_rascunhos enable row level security;

drop policy if exists negociacao_rascunhos_leitura_propria on public.negociacao_rascunhos;
create policy negociacao_rascunhos_leitura_propria
  on public.negociacao_rascunhos
  for select
  to authenticated
  using (usuario_id = auth.uid());

drop policy if exists negociacao_rascunhos_insercao_propria on public.negociacao_rascunhos;
create policy negociacao_rascunhos_insercao_propria
  on public.negociacao_rascunhos
  for insert
  to authenticated
  with check (usuario_id = auth.uid());

drop policy if exists negociacao_rascunhos_atualizacao_propria on public.negociacao_rascunhos;
create policy negociacao_rascunhos_atualizacao_propria
  on public.negociacao_rascunhos
  for update
  to authenticated
  using (usuario_id = auth.uid())
  with check (usuario_id = auth.uid());

drop policy if exists negociacao_rascunhos_exclusao_propria on public.negociacao_rascunhos;
create policy negociacao_rascunhos_exclusao_propria
  on public.negociacao_rascunhos
  for delete
  to authenticated
  using (usuario_id = auth.uid());

grant select, insert, update, delete on public.negociacao_rascunhos to authenticated;
grant all on public.negociacao_rascunhos to service_role;
