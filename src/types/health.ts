export type SupabaseHealthResult = {
  status: "ok" | "unavailable";
  supabase: {
    configured: boolean;
    reachable: boolean;
  };
};
