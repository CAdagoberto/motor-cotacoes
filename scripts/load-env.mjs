import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function applyEnvFile(fileName, override) {
  const filePath = resolve(process.cwd(), fileName);

  let content = "";
  try {
    content = readFileSync(filePath, "utf8");
  } catch {
    return;
  }

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separator = trimmed.indexOf("=");
    if (separator <= 0) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();
    if (override || !process.env[key]) {
      process.env[key] = value;
    }
  }
}

export function loadEnvLocal() {
  applyEnvFile(".env", false);
  applyEnvFile(".env.local", true);

  if (!process.env.SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    process.env.SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
  }

  if (!process.env.SUPABASE_PUBLISHABLE_KEY) {
    const publishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (publishableKey) {
      process.env.SUPABASE_PUBLISHABLE_KEY = publishableKey;
    }
  }

  if (!process.env.SUPABASE_DB_URL) {
    process.env.SUPABASE_DB_URL =
      process.env.DIRECT_URL || process.env.DATABASE_URL || "";
  }

  if (process.env.SUPABASE_DB_URL) {
    process.env.SUPABASE_DB_URL = normalizePostgresUrl(process.env.SUPABASE_DB_URL);
  }
}

function normalizePostgresUrl(raw) {
  const match = raw.match(
    /^(postgres(?:ql)?:\/\/)([^:]+):(.+)@([^:/?]+):(\d+)\/([^?]+)(\?.*)?$/,
  );

  if (!match) {
    return raw;
  }

  let password = match[3];
  if (password.startsWith("[") && password.endsWith("]")) {
    password = password.slice(1, -1);
  }

  return (
    match[1] +
    encodeURIComponent(decodeURIComponent(match[2])) +
    ":" +
    encodeURIComponent(password) +
    "@" +
    match[4] +
    ":" +
    match[5] +
    "/" +
    match[6] +
    (match[7] ?? "")
  );
}

export function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Variável ${name} não configurada.`);
  }
  return value;
}
