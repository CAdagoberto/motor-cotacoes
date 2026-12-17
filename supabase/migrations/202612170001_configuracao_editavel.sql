create or replace function public.salvar_configuracao_catalogo(
  p_recurso text,
  p_dados jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id text := nullif(trim(p_dados ->> 'id'), '');
  v_regional_id text;
  v_composicao jsonb;
  v_faixa jsonb;
  v_mensalidade record;
  v_teto record;
  v_ordem bigint;
begin
  if v_id is null or jsonb_typeof(p_dados) is distinct from 'object' then
    raise exception using errcode = '22023', message = 'O identificador e os dados são obrigatórios.';
  end if;

  case p_recurso
    when 'regional' then
      if jsonb_typeof(p_dados -> 'ufs') is distinct from 'array' then
        raise exception using errcode = '22023', message = 'Informe os estados da regional.';
      end if;

      insert into public.regionais (id, nome)
      values (v_id, trim(p_dados ->> 'nome'))
      on conflict (id) do update set nome = excluded.nome;

      delete from public.regional_ufs where regional_id = v_id;
      insert into public.regional_ufs (regional_id, uf)
      select v_id, upper(trim(value))
      from jsonb_array_elements_text(p_dados -> 'ufs')
      on conflict (regional_id, uf) do nothing;

    when 'base' then
      if jsonb_typeof(p_dados -> 'regionais') is distinct from 'array' then
        raise exception using errcode = '22023', message = 'Informe as regionais atendidas pela base.';
      end if;

      insert into public.bases (id, nome, publico)
      values (v_id, trim(p_dados ->> 'nome'), p_dados ->> 'publico')
      on conflict (id) do update
      set nome = excluded.nome, publico = excluded.publico;

      delete from public.base_regionais where base_id = v_id;
      insert into public.base_regionais (base_id, regional_id)
      select v_id, value
      from jsonb_array_elements_text(p_dados -> 'regionais')
      on conflict (base_id, regional_id) do nothing;

    when 'servico' then
      insert into public.servicos (id, nome, tipo, descricao)
      values (
        v_id,
        trim(p_dados ->> 'nome'),
        trim(p_dados ->> 'tipo'),
        nullif(trim(p_dados ->> 'descricao'), '')
      )
      on conflict (id) do update
      set
        nome = excluded.nome,
        tipo = excluded.tipo,
        descricao = excluded.descricao;

    when 'adicional' then
      insert into public.adicionais (id, nome, preco_centavos)
      values (v_id, trim(p_dados ->> 'nome'), (p_dados ->> 'preco_centavos')::integer)
      on conflict (id) do update
      set nome = excluded.nome, preco_centavos = excluded.preco_centavos;

    when 'plano' then
      if jsonb_typeof(p_dados -> 'regionais') is distinct from 'array'
        or jsonb_typeof(p_dados -> 'composicao') is distinct from 'object' then
        raise exception using errcode = '22023', message = 'As regionais e a composição do plano são obrigatórias.';
      end if;

      insert into public.planos (id, nome, descricao, tipo_veiculo, ordem)
      values (
        v_id,
        trim(p_dados ->> 'nome'),
        nullif(trim(p_dados ->> 'descricao'), ''),
        p_dados ->> 'tipo_veiculo',
        (p_dados ->> 'ordem')::integer
      )
      on conflict (id) do update
      set
        nome = excluded.nome,
        descricao = excluded.descricao,
        tipo_veiculo = excluded.tipo_veiculo,
        ordem = excluded.ordem;

      delete from public.plano_composicao_servicos where plano_id = v_id;
      delete from public.plano_composicao_adicionais where plano_id = v_id;
      delete from public.plano_regionais where plano_id = v_id;

      for v_regional_id in
        select distinct value
        from jsonb_array_elements_text(p_dados -> 'regionais')
      loop
        insert into public.plano_regionais (plano_id, regional_id)
        values (v_id, v_regional_id);

        v_composicao := p_dados -> 'composicao' -> v_regional_id;
        if jsonb_typeof(v_composicao) is distinct from 'object' then
          raise exception using errcode = '22023', message = 'Informe a composição de cada regional do plano.';
        end if;
        if jsonb_typeof(v_composicao -> 'servicos') is distinct from 'array'
          or jsonb_typeof(v_composicao -> 'adicionais') is distinct from 'array' then
          raise exception using errcode = '22023', message = 'A composição regional do plano é inválida.';
        end if;

        for v_faixa, v_ordem in
          select value, ordinality
          from jsonb_array_elements(coalesce(v_composicao -> 'servicos', '[]'::jsonb))
            with ordinality
        loop
          insert into public.plano_composicao_servicos (
            plano_id, regional_id, servico_id, detalhe, ordem
          )
          values (
            v_id,
            v_regional_id,
            v_faixa ->> 'servico',
            nullif(trim(v_faixa ->> 'detalhe'), ''),
            v_ordem
          );
        end loop;

        for v_faixa in
          select value
          from jsonb_array_elements(coalesce(v_composicao -> 'adicionais', '[]'::jsonb))
        loop
          insert into public.plano_composicao_adicionais (
            plano_id, regional_id, adicional_id, preco_centavos
          )
          values (
            v_id,
            v_regional_id,
            v_faixa ->> 'adicional',
            (v_faixa ->> 'preco_centavos')::integer
          );
        end loop;
      end loop;

    when 'tabela' then
      if jsonb_typeof(p_dados -> 'faixas') is distinct from 'array'
        or jsonb_typeof(p_dados -> 'teto_centavos') is distinct from 'object' then
        raise exception using errcode = '22023', message = 'As faixas e os tetos da tabela são obrigatórios.';
      end if;
      if exists (
        select 1
        from jsonb_array_elements(p_dados -> 'faixas') as faixa(value)
        where not exists (
          select 1
          from jsonb_each(p_dados -> 'teto_centavos') as teto(key, value)
          where teto.key = faixa.value ->> 'categoria_id'
        )
      ) then
        raise exception using errcode = '22023', message = 'Informe um teto para cada categoria que possui faixas de preço.';
      end if;

      insert into public.tabelas_preco (
        id, regional_id, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_veiculos_id
      )
      values (
        v_id,
        p_dados ->> 'regional_id',
        trim(p_dados ->> 'nome'),
        (p_dados ->> 'vigente_de')::date,
        nullif(p_dados ->> 'vigente_ate', '')::date,
        (p_dados ->> 'adesao_padrao_centavos')::integer,
        p_dados ->> 'lista_veiculos_id'
      )
      on conflict (id) do update
      set
        regional_id = excluded.regional_id,
        nome = excluded.nome,
        vigente_de = excluded.vigente_de,
        vigente_ate = excluded.vigente_ate,
        adesao_padrao_centavos = excluded.adesao_padrao_centavos,
        lista_veiculos_id = excluded.lista_veiculos_id;

      delete from public.tabela_tetos where tabela_id = v_id;
      delete from public.faixas where tabela_id = v_id;

      for v_teto in select key, value from jsonb_each(p_dados -> 'teto_centavos')
      loop
        insert into public.tabela_tetos (tabela_id, categoria_id, teto_centavos)
        values (v_id, v_teto.key, (v_teto.value #>> '{}')::integer);
      end loop;

      for v_faixa in select value from jsonb_array_elements(p_dados -> 'faixas')
      loop
        insert into public.faixas (
          id,
          tabela_id,
          categoria_id,
          fipe_de_centavos,
          fipe_ate_centavos,
          adesao_centavos,
          participacao_tipo,
          participacao_centavos,
          participacao_bps,
          cobra_rastreador
        )
        values (
          v_faixa ->> 'id',
          v_id,
          v_faixa ->> 'categoria_id',
          (v_faixa ->> 'fipe_de_centavos')::integer,
          (v_faixa ->> 'fipe_ate_centavos')::integer,
          nullif(v_faixa ->> 'adesao_centavos', '')::integer,
          v_faixa ->> 'participacao_tipo',
          nullif(v_faixa ->> 'participacao_centavos', '')::integer,
          nullif(v_faixa ->> 'participacao_bps', '')::integer,
          coalesce((v_faixa ->> 'cobra_rastreador')::boolean, false)
        );

        for v_mensalidade in
          select key, value
          from jsonb_each(coalesce(v_faixa -> 'mensalidades', '{}'::jsonb))
        loop
          insert into public.faixa_mensalidades (faixa_id, plano_id, mensalidade_centavos)
          values (
            v_faixa ->> 'id',
            v_mensalidade.key,
            (v_mensalidade.value #>> '{}')::integer
          );
        end loop;
      end loop;

    else
      raise exception using errcode = '22023', message = 'Tipo de configuração desconhecido.';
  end case;
end;
$$;

create or replace function public.excluir_configuracao_catalogo(
  p_recurso text,
  p_id text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  case p_recurso
    when 'regional' then
      if exists (select 1 from public.base_regionais where regional_id = p_id)
        or exists (select 1 from public.plano_regionais where regional_id = p_id)
        or exists (select 1 from public.tabelas_preco where regional_id = p_id) then
        raise exception using errcode = 'P0001', message = 'A regional está vinculada a bases, planos ou tabelas.';
      end if;
      delete from public.regionais where id = p_id;

    when 'base' then
      if exists (select 1 from public.negociacoes where base = p_id) then
        raise exception using errcode = 'P0001', message = 'A base já está vinculada a negociações.';
      end if;
      delete from public.bases where id = p_id;

    when 'servico' then
      if exists (select 1 from public.plano_composicao_servicos where servico_id = p_id) then
        raise exception using errcode = 'P0001', message = 'O serviço faz parte da composição de planos.';
      end if;
      delete from public.servicos where id = p_id;

    when 'adicional' then
      if exists (select 1 from public.plano_composicao_adicionais where adicional_id = p_id) then
        raise exception using errcode = 'P0001', message = 'O adicional é oferecido em um ou mais planos.';
      end if;
      delete from public.adicionais where id = p_id;

    when 'plano' then
      if exists (select 1 from public.faixa_mensalidades where plano_id = p_id) then
        raise exception using errcode = 'P0001', message = 'O plano está presente em faixas de preço.';
      end if;
      delete from public.planos where id = p_id;

    when 'tabela' then
      delete from public.tabelas_preco where id = p_id;

    else
      raise exception using errcode = '22023', message = 'Tipo de configuração desconhecido.';
  end case;

  if not found then
    raise exception using errcode = 'P0002', message = 'O item de configuração não foi encontrado.';
  end if;
end;
$$;

revoke all on function public.salvar_configuracao_catalogo(text, jsonb) from public, anon, authenticated;
revoke all on function public.excluir_configuracao_catalogo(text, text) from public, anon, authenticated;
grant execute on function public.salvar_configuracao_catalogo(text, jsonb) to service_role;
grant execute on function public.excluir_configuracao_catalogo(text, text) to service_role;

notify pgrst, 'reload schema';
