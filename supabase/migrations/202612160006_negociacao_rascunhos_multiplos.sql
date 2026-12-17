alter table public.negociacao_rascunhos
  drop constraint if exists negociacao_rascunhos_pkey;

alter table public.negociacao_rascunhos
  drop constraint if exists negociacao_rascunhos_id_key;

alter table public.negociacao_rascunhos
  add constraint negociacao_rascunhos_pkey primary key (id);

create index if not exists negociacao_rascunhos_usuario_atualizado_idx
  on public.negociacao_rascunhos (usuario_id, atualizado_em desc);
