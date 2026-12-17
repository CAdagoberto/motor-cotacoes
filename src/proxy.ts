import { NextResponse, type NextRequest } from "next/server";
import {
  destinoAposLogin,
  proximoLogin,
  ROTA_NEGOCIACAO,
  ROTA_SIMULACAO,
} from "@/lib/destino-apos-login";
import { updateSession } from "@/lib/supabase/proxy";

const ROTAS_PUBLICAS = new Set(["/login", "/api/auth/login", "/api/health/supabase"]);

function ehRotaPublica(pathname: string): boolean {
  return ROTAS_PUBLICAS.has(pathname) || pathname.startsWith("/proposta/");
}

function redirecionarComSessao(url: URL, response: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie);
  });
  return redirect;
}

export async function proxy(request: NextRequest) {
  const { response, autenticado, perfil } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const ehApi = pathname.startsWith("/api/");

  if (!autenticado && !ehRotaPublica(pathname) && !ehApi) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    const proximo = proximoLogin(pathname, request.nextUrl.search);
    if (proximo) {
      login.searchParams.set("proximo", proximo);
    }
    return redirecionarComSessao(login, response);
  }

  if (autenticado && pathname === "/login") {
    const destino = new URL(
      destinoAposLogin(request.nextUrl.searchParams.get("proximo")),
      request.url,
    );
    const inicio = request.nextUrl.clone();
    inicio.pathname = destino.pathname;
    inicio.search = destino.search;
    return redirecionarComSessao(inicio, response);
  }

  if (autenticado && (pathname === ROTA_NEGOCIACAO || pathname === `${ROTA_NEGOCIACAO}/`)) {
    const simulacao = request.nextUrl.clone();
    simulacao.pathname = ROTA_SIMULACAO;
    return redirecionarComSessao(simulacao, response);
  }

  if (autenticado && pathname.startsWith("/configuracao") && perfil !== "administrador") {
    const inicio = request.nextUrl.clone();
    inicio.pathname = "/";
    inicio.search = "";
    return redirecionarComSessao(inicio, response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
