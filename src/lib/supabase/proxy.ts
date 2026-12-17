import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  getSupabasePublicEnv,
  hasSupabasePublicConfig,
} from "@/config/env";
import { resolverPerfil, type PerfilUsuario } from "@/modules/auth/domain/perfil";

export type SessaoProxy = {
  response: NextResponse;
  autenticado: boolean;
  perfil: PerfilUsuario;
};

export async function updateSession(request: NextRequest): Promise<SessaoProxy> {
  if (!hasSupabasePublicConfig()) {
    return {
      response: NextResponse.next({ request }),
      autenticado: false,
      perfil: "vendedor",
    };
  }

  let supabaseResponse = NextResponse.next({ request });
  const { url, publishableKey } = getSupabasePublicEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  // Do not run code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims();
  const autenticado = Boolean(data?.claims?.sub);

  if (!autenticado) {
    return { response: supabaseResponse, autenticado: false, perfil: "vendedor" };
  }

  const { data: usuario } = await supabase.auth.getUser();
  return {
    response: supabaseResponse,
    autenticado: true,
    perfil: resolverPerfil(usuario.user?.app_metadata?.perfil ?? usuario.user?.app_metadata?.role),
  };
}
