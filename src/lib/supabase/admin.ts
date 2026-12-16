import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv, getSupabaseSecretKey } from "@/config/env";

function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error("O cliente administrativo do Supabase só pode ser usado no servidor.");
  }
}

export function createAdminClient() {
  assertServerRuntime();

  const { url } = getSupabasePublicEnv();
  const secretKey = getSupabaseSecretKey();

  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
