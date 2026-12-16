import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  await connection();

  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return Response.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
