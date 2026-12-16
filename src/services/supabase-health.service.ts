import { hasSupabasePublicConfig } from "@/config/env";
import { pingSupabaseAuthApi } from "@/repositories/supabase-health.repository";
import type { SupabaseHealthResult } from "@/types/health";

export async function checkSupabaseAvailability(): Promise<SupabaseHealthResult> {
  if (!hasSupabasePublicConfig()) {
    return {
      status: "unavailable",
      supabase: {
        configured: false,
        reachable: false,
      },
    };
  }

  try {
    const reachable = await pingSupabaseAuthApi();

    return {
      status: reachable ? "ok" : "unavailable",
      supabase: {
        configured: true,
        reachable,
      },
    };
  } catch {
    return {
      status: "unavailable",
      supabase: {
        configured: true,
        reachable: false,
      },
    };
  }
}
