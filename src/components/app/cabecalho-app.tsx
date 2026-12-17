"use client";

import { usePathname } from "next/navigation";
import type { UsuarioAutenticado } from "@/modules/auth";

type CabecalhoPagina = {
  titulo: string;
  subtitulo: string;
};

const PAGINAS: Record<string, CabecalhoPagina> = {
  "/": {
    titulo: "Início",
    subtitulo: "Acompanhe as cotações do dia e comece uma nova negociação.",
  },
  "/negociacoes/funil": {
    titulo: "Funil",
    subtitulo: "Acompanhe cada negociação e atualize sua etapa comercial.",
  },
  "/negociacoes/nova": {
    titulo: "Nova negociação",
    subtitulo: "Informe o veículo, compare os planos e grave a cotação.",
  },
  "/negociacoes/rascunho": {
    titulo: "Rascunhos",
    subtitulo: "Retome uma negociação salva ou comece uma nova.",
  },
  "/cotacoes": {
    titulo: "Histórico e propostas",
    subtitulo: "Cada cotação abre o retrato gravado, sem recalcular o motor.",
  },
  "/configuracao/regionais": {
    titulo: "Regionais",
    subtitulo: "Estados atendidos por cada regional.",
  },
  "/configuracao/bases": {
    titulo: "Bases",
    subtitulo: "Regionais habilitadas em cada base de venda.",
  },
  "/configuracao/servicos": {
    titulo: "Serviços",
    subtitulo: "Serviços que entram na composição dos planos.",
  },
  "/configuracao/adicionais": {
    titulo: "Adicionais",
    subtitulo: "Serviços extras e o preço atual de cada um.",
  },
  "/configuracao/planos": {
    titulo: "Planos",
    subtitulo: "Planos disponíveis e as regionais em que cada um vale.",
  },
  "/configuracao/tabelas": {
    titulo: "Tabelas de preços",
    subtitulo: "Vigência e quantidade de faixas de cada tabela.",
  },
  "/configuracao/usuarios": {
    titulo: "Usuários",
    subtitulo: "Contas com acesso ao sistema e o perfil de cada uma.",
  },
};

function obterCabecalho(pathname: string): CabecalhoPagina {
  const pagina = PAGINAS[pathname];
  if (pagina) {
    return pagina;
  }

  if (pathname.startsWith("/negociacoes/rascunho/")) {
    return {
      titulo: "Retomar rascunho",
      subtitulo: "Revise os dados salvos, atualize a comparação e continue a negociação.",
    };
  }

  if (pathname.startsWith("/cotacoes/numero/")) {
    const numero = pathname.split("/").pop();
    return {
      titulo: numero ? `Cotação nº ${numero}` : "Detalhe da cotação",
      subtitulo: "Consulte o retrato gravado e a proposta vinculada.",
    };
  }

  if (pathname.startsWith("/cotacoes/")) {
    return {
      titulo: "Detalhe da cotação",
      subtitulo: "Consulte o retrato gravado e a proposta vinculada.",
    };
  }

  return PAGINAS["/"];
}

export function CabecalhoApp({ usuario }: { usuario: UsuarioAutenticado }) {
  const pathname = usePathname();
  const pagina = obterCabecalho(pathname);

  return (
    <header className="flex flex-col gap-3 border-b border-zinc-200 bg-white px-4 py-4 pl-16 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:pl-16 md:px-8 md:pl-8">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold text-zinc-950 sm:text-lg">
          {pagina.titulo}
        </h1>
        <p className="line-clamp-2 text-sm text-zinc-600 sm:truncate">
          {pagina.subtitulo}
        </p>
      </div>
      <div className="flex min-w-0 max-w-full items-center justify-between gap-3 sm:block sm:max-w-[42%] sm:text-right">
        <p className="min-w-0 truncate text-xs font-semibold text-zinc-900 sm:text-sm">
          {usuario.email ?? "Vendedor"}
        </p>
        <p className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600 sm:mt-0 sm:rounded-none sm:bg-transparent sm:px-0 sm:py-0 sm:text-sm sm:text-zinc-500">
          {usuario.perfil === "administrador" ? "Administrador" : "Vendedor"}
        </p>
      </div>
    </header>
  );
}
