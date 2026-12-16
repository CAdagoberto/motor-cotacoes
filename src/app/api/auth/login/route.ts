import { connection } from "next/server";
import { AppError, toErrorResponse } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  await connection();

  try {
    const payload: unknown = await request.json();
    const email =
      typeof payload === "object" &&
      payload !== null &&
      "email" in payload &&
      typeof payload.email === "string"
        ? payload.email.trim()
        : "";
    const password =
      typeof payload === "object" &&
      payload !== null &&
      "password" in payload &&
      typeof payload.password === "string"
        ? payload.password
        : "";

    if (!email || !password) {
      throw new AppError("VALIDATION_ERROR", "Informe e-mail e senha.", 400);
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data.user) {
      throw new AppError("UNAUTHORIZED", "E-mail ou senha inválidos.", 401);
    }

    return Response.json({
      id: data.user.id,
      email: data.user.email,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
