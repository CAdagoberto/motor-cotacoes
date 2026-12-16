import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const PLAYBOOK = {
  regionais: 5,
  bases: 8,
  categorias: 6,
  servicos: 26,
  adicionais: 5,
  planos: 3,
  tabelas: 6,
  faixas: 298,
  casos: 10,
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function assert(condition, message, errors) {
  if (!condition) {
    errors.push(message);
  }
}

function isNonNegativeInt(value) {
  return Number.isInteger(value) && value >= 0;
}

function walkMoney(value, path, errors) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkMoney(item, `${path}[${index}]`, errors));
    return;
  }

  if (!value || typeof value !== "object") {
    return;
  }

  for (const [key, nested] of Object.entries(value)) {
    if (key.endsWith("centavos") && nested !== null && typeof nested !== "object") {
      assert(isNonNegativeInt(nested), `${path}.${key} precisa ser inteiro em centavos`, errors);
    }
    if (key === "bps" && nested !== null) {
      assert(isNonNegativeInt(nested), `${path}.${key} precisa ser inteiro`, errors);
    }
    walkMoney(nested, `${path}.${key}`, errors);
  }
}

export function validateDados(dados) {
  const errors = [];
  const faixas = dados.tabelas.flatMap((tabela) => tabela.faixas);
  const ufs = dados.regionais.flatMap((regional) => regional.ufs);
  const regionalIds = new Set(dados.regionais.map((item) => item.id));
  const categoriaIds = new Set(dados.categorias.map((item) => item.id));
  const servicoIds = new Set(dados.servicos.map((item) => item.id));
  const adicionalIds = new Set(dados.adicionais.map((item) => item.id));
  const planoIds = new Set(dados.planos.map((item) => item.id));
  const listaIds = new Set(Object.keys(dados.listas_de_veiculos));

  assert(dados.versao === "2026-12-14", "versao esperada: 2026-12-14", errors);
  assert(dados.regionais.length === PLAYBOOK.regionais, "playbook: 5 regionais", errors);
  assert(dados.bases.length === PLAYBOOK.bases, "playbook: 8 bases", errors);
  assert(dados.categorias.length === PLAYBOOK.categorias, "playbook: 6 categorias", errors);
  assert(dados.servicos.length === PLAYBOOK.servicos, "playbook: 26 serviços", errors);
  assert(dados.adicionais.length === PLAYBOOK.adicionais, "playbook: 5 adicionais", errors);
  assert(dados.planos.length === PLAYBOOK.planos, "playbook: 3 planos", errors);
  assert(dados.tabelas.length === PLAYBOOK.tabelas, "playbook: 6 tabelas de preço", errors);
  assert(faixas.length === PLAYBOOK.faixas, "playbook: 298 faixas", errors);
  assert(dados.casos_de_conferencia.casos.length === PLAYBOOK.casos, "playbook: 10 casos", errors);
  assert(new Set(ufs).size === ufs.length, "cada UF deve pertencer a uma regional só", errors);
  assert(ufs.length === 27, "as 27 UFs precisam estar mapeadas", errors);

  walkMoney(dados, "dados", errors);

  for (const base of dados.bases) {
    for (const regionalId of base.regionais) {
      assert(regionalIds.has(regionalId), `base ${base.id} aponta regional inexistente ${regionalId}`, errors);
    }
  }

  for (const plano of dados.planos) {
    for (const regionalId of plano.regionais) {
      assert(regionalIds.has(regionalId), `plano ${plano.id} aponta regional inexistente ${regionalId}`, errors);
    }
    for (const [regionalId, composicao] of Object.entries(plano.composicao)) {
      assert(regionalIds.has(regionalId), `composição de ${plano.id} usa regional inexistente ${regionalId}`, errors);
      for (const item of composicao.servicos) {
        assert(servicoIds.has(item.servico), `serviço inexistente ${item.servico} em ${plano.id}/${regionalId}`, errors);
      }
      for (const item of composicao.adicionais) {
        assert(adicionalIds.has(item.adicional), `adicional inexistente ${item.adicional} em ${plano.id}/${regionalId}`, errors);
        assert(isNonNegativeInt(item.preco_centavos), `preço inválido de adicional em ${plano.id}/${regionalId}`, errors);
      }
    }
  }

  const sudeste = dados.tabelas.filter((tabela) => tabela.regional === "sudeste");
  assert(sudeste.length === 2, "Sudeste precisa ter duas tabelas", errors);
  assert(
    sudeste.some((tabela) => tabela.vigente_de === "2026-09-18" && tabela.vigente_ate === "2026-09-29"),
    "Sudeste precisa da tabela 18/09 a 29/09/2026",
    errors,
  );
  assert(
    sudeste.some((tabela) => tabela.vigente_de === "2026-09-30" && tabela.vigente_ate === null),
    "Sudeste precisa da tabela vigente desde 30/09/2026",
    errors,
  );

  const categoriasComFaixa = new Set(faixas.map((faixa) => faixa.categoria));
  assert(!categoriasComFaixa.has("van"), "van não deve ter faixa, conforme o playbook", errors);
  assert(!categoriasComFaixa.has("caminhao"), "caminhão não deve ter faixa, conforme o playbook", errors);

  for (const tabela of dados.tabelas) {
    assert(regionalIds.has(tabela.regional), `tabela ${tabela.id} com regional inválida`, errors);
    assert(DATE_RE.test(tabela.vigente_de), `tabela ${tabela.id} vigente_de inválida`, errors);
    assert(
      tabela.vigente_ate === null || DATE_RE.test(tabela.vigente_ate),
      `tabela ${tabela.id} vigente_ate inválida`,
      errors,
    );
    assert(listaIds.has(tabela.lista_de_veiculos), `tabela ${tabela.id} sem lista de veículos`, errors);
    assert(isNonNegativeInt(tabela.adesao_padrao_centavos), `adesão padrão inválida em ${tabela.id}`, errors);

    for (const [categoriaId, teto] of Object.entries(tabela.teto_centavos)) {
      assert(categoriaIds.has(categoriaId), `teto de categoria inexistente ${categoriaId} em ${tabela.id}`, errors);
      assert(isNonNegativeInt(teto), `teto inválido em ${tabela.id}/${categoriaId}`, errors);
    }

    for (const faixa of tabela.faixas) {
      assert(categoriaIds.has(faixa.categoria), `faixa com categoria inválida em ${tabela.id}`, errors);
      assert(faixa.fipe_de_centavos <= faixa.fipe_ate_centavos, `faixa invertida em ${tabela.id}`, errors);
      if (faixa.participacao.tipo === "fixa") {
        assert(isNonNegativeInt(faixa.participacao.centavos), `participação fixa inválida em ${tabela.id}`, errors);
      } else if (faixa.participacao.tipo === "percentual") {
        assert(isNonNegativeInt(faixa.participacao.bps), `participação percentual inválida em ${tabela.id}`, errors);
      } else {
        errors.push(`tipo de participação inválido em ${tabela.id}`);
      }
      for (const planoId of Object.keys(faixa.mensalidades)) {
        assert(planoIds.has(planoId), `mensalidade de plano inexistente ${planoId} em ${tabela.id}`, errors);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    counts: {
      regionais: dados.regionais.length,
      bases: dados.bases.length,
      categorias: dados.categorias.length,
      servicos: dados.servicos.length,
      adicionais: dados.adicionais.length,
      planos: dados.planos.length,
      tabelas: dados.tabelas.length,
      faixas: faixas.length,
      listas: listaIds.size,
      casos: dados.casos_de_conferencia.casos.length,
      ufs: ufs.length,
    },
  };
}

const isDirectRun = process.argv[1]?.includes("validate-dados.mjs");
if (isDirectRun) {
  const dados = JSON.parse(readFileSync(resolve(process.cwd(), "dados.json"), "utf8"));
  const result = validateDados(dados);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exit(1);
  }
}
