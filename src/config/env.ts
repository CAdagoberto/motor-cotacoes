import { AppError } from "@/lib/errors/app-error";

export type SupabasePublicEnv = {
  url: string;
  publishableKey: string;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name];
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function getSupabaseUrl(): string | undefined {
  return readEnv("SUPABASE_URL") ?? readEnv("NEXT_PUBLIC_SUPABASE_URL");
}

export function getSupabasePublishableKey(): string | undefined {
  return (
    readEnv("SUPABASE_PUBLISHABLE_KEY") ??
    readEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") ??
    readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
  );
}

export function hasSupabasePublicConfig(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublishableKey());
}

export function getSupabasePublicEnv(): SupabasePublicEnv {
  const url = getSupabaseUrl();
  const publishableKey = getSupabasePublishableKey();

  if (!url || !publishableKey) {
    throw new AppError(
      "CONFIGURATION_ERROR",
      "SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY não estão configuradas no servidor.",
      503,
    );
  }

  return { url, publishableKey };
}

export function hasSupabaseSecretKey(): boolean {
  return Boolean(readEnv("SUPABASE_SECRET_KEY"));
}

export function getSupabaseSecretKey(): string {
  const secretKey = readEnv("SUPABASE_SECRET_KEY");

  if (!secretKey) {
    throw new AppError(
      "CONFIGURATION_ERROR",
      "A chave secreta do Supabase não está configurada no servidor.",
      503,
    );
  }

  return secretKey;
}
