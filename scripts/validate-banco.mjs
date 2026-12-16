import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal, requireEnv } from "./load-env.mjs";

loadEnvLocal();

const supabase = createClient(
  requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
  requireEnv("SUPABASE_SECRET_KEY"),
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const expected = {
  dados_carga: 1,
  regionais: 5,
  regional_ufs: 27,
  bases: 8,
  categorias: 6,
  servicos: 26,
  adicionais: 5,
  planos: 3,
  tabelas_preco: 6,
  faixas: 298,
  listas_veiculos: 6,
  casos_conferencia: 10,
};

async function count(table) {
  const { count: total, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });

  if (error) {
    throw new Error(`${table}: ${error.message}`);
  }

  return total ?? 0;
}

const errors = [];
const counts = {};

for (const [table, expectedCount] of Object.entries(expected)) {
  const total = await count(table);
  counts[table] = total;
  if (total !== expectedCount) {
    errors.push(`${table}: esperado ${expectedCount}, encontrado ${total}`);
  }
}

const { data: sudeste, error: sudesteError } = await supabase
  .from("tabelas_preco")
  .select("id, vigente_de, vigente_ate")
  .eq("regional_id", "sudeste")
  .order("vigente_de");

if (sudesteError) {
  throw new Error(sudesteError.message);
}

if (
  sudeste.length !== 2 ||
  sudeste[0]?.vigente_de !== "2026-09-18" ||
  sudeste[0]?.vigente_ate !== "2026-09-29" ||
  sudeste[1]?.vigente_de !== "2026-09-30" ||
  sudeste[1]?.vigente_ate !== null
) {
  errors.push("vigência das tabelas do Sudeste não confere com o playbook");
}

const { data: faixasInvalidas, error: faixasError } = await supabase
  .from("faixas")
  .select("id")
  .in("categoria_id", ["van", "caminhao"]);

if (faixasError) {
  throw new Error(faixasError.message);
}

if ((faixasInvalidas ?? []).length > 0) {
  errors.push("van e caminhão não devem ter faixas");
}

const { data: carga, error: cargaError } = await supabase
  .from("dados_carga")
  .select("versao")
  .eq("versao", "2026-12-14")
  .maybeSingle();

if (cargaError) {
  throw new Error(cargaError.message);
}

if (!carga) {
  errors.push("dados_carga não contém a versão 2026-12-14");
}

const result = { ok: errors.length === 0, counts, errors };
console.log(JSON.stringify(result, null, 2));
if (!result.ok) {
  process.exit(1);
}
