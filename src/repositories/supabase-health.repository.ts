import { getSupabasePublicEnv } from "@/config/env";

export async function pingSupabaseAuthApi(): Promise<boolean> {
  const { url, publishableKey } = getSupabasePublicEnv();
  const healthUrl = `${url.replace(/\/$/, "")}/auth/v1/health`;

  const response = await fetch(healthUrl, {
    method: "GET",
    headers: {
      apikey: publishableKey,
    },
    cache: "no-store",
  });

  return response.ok;
}
