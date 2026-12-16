import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { checkSupabaseAvailability } from "@/services/supabase-health.service";

export async function GET() {
  await connection();

  try {
    const result = await checkSupabaseAvailability();

    return Response.json(result, {
      status: result.supabase.reachable ? 200 : 503,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
