import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal, requireEnv } from "./load-env.mjs";
import { validateDados } from "./validate-dados.mjs";

loadEnvLocal();

const dados = JSON.parse(readFileSync(resolve(process.cwd(), "dados.json"), "utf8"));
const validation = validateDados(dados);
if (!validation.ok) {
  console.error(validation.errors.join("\n"));
  process.exit(1);
}

const supabase = createClient(
  requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
  requireEnv("SUPABASE_SECRET_KEY"),
  { auth: { persistSession: false, autoRefreshToken: false } },
);

async function upsert(table, rows, onConflict) {
  if (rows.length === 0) {
    return;
  }

  const chunkSize = 500;
  for (let index = 0; index < rows.length; index += chunkSize) {
    const chunk = rows.slice(index, index + chunkSize);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict });
    if (error) {
      throw new Error(`${table}: ${error.message}`);
    }
  }
}

function faixaId(tabelaId, faixa) {
  return `${tabelaId}:${faixa.categoria}:${faixa.fipe_de_centavos}:${faixa.fipe_ate_centavos}`;
}

await upsert(
  "dados_carga",
  [{ versao: dados.versao, moeda: dados.moeda, notas: dados.notas }],
  "versao",
);
await upsert("regionais", dados.regionais.map(({ id, nome }) => ({ id, nome })), "id");
await upsert(
  "regional_ufs",
  dados.regionais.flatMap((regional) =>
    regional.ufs.map((uf) => ({ regional_id: regional.id, uf })),
  ),
  "regional_id,uf",
);
await upsert(
  "bases",
  dados.bases.map(({ id, nome, publico }) => ({ id, nome, publico })),
  "id",
);
await upsert(
  "base_regionais",
  dados.bases.flatMap((base) =>
    base.regionais.map((regional_id) => ({ base_id: base.id, regional_id })),
  ),
  "base_id,regional_id",
);
await upsert("categorias", dados.categorias, "id");
await upsert(
  "servicos",
  dados.servicos.map((servico) => ({
    id: servico.id,
    nome: servico.nome,
    tipo: servico.tipo,
    descricao: servico.descricao ?? null,
  })),
  "id",
);
await upsert(
  "adicionais",
  dados.adicionais.map(({ id, nome, preco_centavos }) => ({ id, nome, preco_centavos })),
  "id",
);
await upsert(
  "adicional_conflitos",
  dados.adicionais.flatMap((adicional) =>
    adicional.conflita_com.map((conflita_com_id) => ({
      adicional_id: adicional.id,
      conflita_com_id,
    })),
  ),
  "adicional_id,conflita_com_id",
);
await upsert(
  "planos",
  dados.planos.map(({ id, nome, descricao, tipo_veiculo, ordem }) => ({
    id,
    nome,
    descricao,
    tipo_veiculo,
    ordem,
  })),
  "id",
);
await upsert(
  "plano_regionais",
  dados.planos.flatMap((plano) =>
    plano.regionais.map((regional_id) => ({ plano_id: plano.id, regional_id })),
  ),
  "plano_id,regional_id",
);
await upsert(
  "plano_composicao_servicos",
  dados.planos.flatMap((plano) =>
    Object.entries(plano.composicao).flatMap(([regional_id, composicao]) =>
      composicao.servicos.map((item, index) => ({
        plano_id: plano.id,
        regional_id,
        servico_id: item.servico,
        detalhe: item.detalhe ?? null,
        ordem: index + 1,
      })),
    ),
  ),
  "plano_id,regional_id,ordem",
);
await upsert(
  "plano_composicao_adicionais",
  dados.planos.flatMap((plano) =>
    Object.entries(plano.composicao).flatMap(([regional_id, composicao]) =>
      composicao.adicionais.map((item) => ({
        plano_id: plano.id,
        regional_id,
        adicional_id: item.adicional,
        preco_centavos: item.preco_centavos,
      })),
    ),
  ),
  "plano_id,regional_id,adicional_id",
);
await upsert(
  "listas_veiculos",
  Object.keys(dados.listas_de_veiculos).map((id) => ({ id })),
  "id",
);
await upsert(
  "tabelas_preco",
  dados.tabelas.map((tabela) => ({
    id: tabela.id,
    regional_id: tabela.regional,
    nome: tabela.nome,
    vigente_de: tabela.vigente_de,
    vigente_ate: tabela.vigente_ate,
    adesao_padrao_centavos: tabela.adesao_padrao_centavos,
    lista_veiculos_id: tabela.lista_de_veiculos,
  })),
  "id",
);
await upsert(
  "tabela_tetos",
  dados.tabelas.flatMap((tabela) =>
    Object.entries(tabela.teto_centavos).map(([categoria_id, teto_centavos]) => ({
      tabela_id: tabela.id,
      categoria_id,
      teto_centavos,
    })),
  ),
  "tabela_id,categoria_id",
);
await upsert(
  "faixas",
  dados.tabelas.flatMap((tabela) =>
    tabela.faixas.map((faixa) => ({
      id: faixaId(tabela.id, faixa),
      tabela_id: tabela.id,
      categoria_id: faixa.categoria,
      fipe_de_centavos: faixa.fipe_de_centavos,
      fipe_ate_centavos: faixa.fipe_ate_centavos,
      adesao_centavos: faixa.adesao_centavos,
      participacao_tipo: faixa.participacao.tipo,
      participacao_centavos:
        faixa.participacao.tipo === "fixa" ? faixa.participacao.centavos : null,
      participacao_bps:
        faixa.participacao.tipo === "percentual" ? faixa.participacao.bps : null,
      cobra_rastreador: faixa.cobra_rastreador,
    })),
  ),
  "id",
);
await upsert(
  "faixa_mensalidades",
  dados.tabelas.flatMap((tabela) =>
    tabela.faixas.flatMap((faixa) =>
      Object.entries(faixa.mensalidades).map(([plano_id, mensalidade_centavos]) => ({
        faixa_id: faixaId(tabela.id, faixa),
        plano_id,
        mensalidade_centavos,
      })),
    ),
  ),
  "faixa_id,plano_id",
);

const marcas = [];
for (const [listaId, lista] of Object.entries(dados.listas_de_veiculos)) {
  for (const [categoriaId, itens] of Object.entries(lista)) {
    for (const item of itens) {
      marcas.push({
        lista_id: listaId,
        categoria_id: categoriaId,
        marca: item.marca,
        ano_minimo: item.ano_minimo,
        familias: item.familias ?? [],
        versoes: item.versoes ?? [],
      });
    }
  }
}

await upsert(
  "lista_veiculo_marcas",
  marcas.map(({ lista_id, categoria_id, marca, ano_minimo }) => ({
    lista_id,
    categoria_id,
    marca,
    ano_minimo,
  })),
  "lista_id,categoria_id,marca",
);

const { data: marcasGravadas, error: marcasError } = await supabase
  .from("lista_veiculo_marcas")
  .select("id, lista_id, categoria_id, marca");

if (marcasError) {
  throw new Error(`lista_veiculo_marcas: ${marcasError.message}`);
}

const marcaIdPorChave = new Map(
  marcasGravadas.map((item) => [
    `${item.lista_id}|${item.categoria_id}|${item.marca}`,
    item.id,
  ]),
);

await upsert(
  "lista_veiculo_familias",
  marcas.flatMap((item) => {
    const marcaId = marcaIdPorChave.get(`${item.lista_id}|${item.categoria_id}|${item.marca}`);
    return item.familias.map((familia) => ({ marca_id: marcaId, familia }));
  }),
  "marca_id,familia",
);
await upsert(
  "lista_veiculo_versoes",
  marcas.flatMap((item) => {
    const marcaId = marcaIdPorChave.get(`${item.lista_id}|${item.categoria_id}|${item.marca}`);
    return item.versoes.map((versao) => ({ marca_id: marcaId, versao }));
  }),
  "marca_id,versao",
);
await upsert(
  "casos_conferencia",
  dados.casos_de_conferencia.casos.map((caso) => ({
    id: caso.id,
    titulo: caso.titulo,
    regras: caso.regras,
    entrada: caso.entrada,
    esperado: caso.esperado,
  })),
  "id",
);

console.log("Carga do dados.json concluída.");
