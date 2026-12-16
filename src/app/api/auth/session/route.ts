import { connection } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { obterUsuarioAutenticado } from "@/modules/auth";

export async function GET() {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    return Response.json(usuario);
  } catch (error) {
    return toErrorResponse(error);
  }
}
