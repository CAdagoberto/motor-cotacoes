import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
import { loadEnvLocal, requireEnv } from "./load-env.mjs";

loadEnvLocal();

const migrationsDir = resolve(process.cwd(), "supabase/migrations");
const arquivos = readdirSync(migrationsDir)
  .filter((nome) => nome.endsWith(".sql"))
  .sort();

function buildDirectHostUrl() {
  const apiUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const current = process.env.SUPABASE_DB_URL;
  if (!apiUrl || !current) {
    return null;
  }

  const projectRef = new URL(apiUrl).hostname.split(".")[0];
  const parsed = new URL(current);
  const password = decodeURIComponent(parsed.password);
  return (
    "postgresql://postgres:" +
    encodeURIComponent(password) +
    "@db." +
    projectRef +
    ".supabase.co:5432/postgres"
  );
}

async function apply(connectionString) {
  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    for (const arquivo of arquivos) {
      const sql = readFileSync(resolve(migrationsDir, arquivo), "utf8");
      await client.query(sql);
      console.log(`Migration aplicada: ${arquivo}`);
    }
  } finally {
    await client.end();
  }
}

const candidates = [requireEnv("SUPABASE_DB_URL"), buildDirectHostUrl()].filter(
  Boolean,
);

let lastError;
for (const connectionString of candidates) {
  try {
    await apply(connectionString);
    console.log("Schema aplicado com RLS ativo.");
    lastError = null;
    break;
  } catch (error) {
    lastError = error;
  }
}

if (lastError) {
  throw lastError;
}
