"use client";

import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import type { UsuarioAutenticado } from "@/modules/auth";

type CabecalhoPagina = {
  titulo: string;
  subtitulo: string;
};

const PAGINAS: Record<string, CabecalhoPagina> = {
  "/": {
    titulo: "Início",
    subtitulo: "Resumo das cotações do dia e do histórico recente.",
  },
  "/negociacoes/funil": {
    titulo: "Funil",
    subtitulo: "Acompanhe cada negociação e atualize sua etapa comercial.",
  },
  "/negociacoes/nova": {
    titulo: "Nova simulação",
    subtitulo: "Informe o cliente e o veículo, compare os planos e grave a cotação.",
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

export function CabecalhoApp({
  usuario,
  menuAberto,
  onAbrirMenu,
}: {
  usuario: UsuarioAutenticado;
  menuAberto: boolean;
  onAbrirMenu: () => void;
}) {
  const pathname = usePathname();
  const pagina = obterCabecalho(pathname);
  const perfil = usuario.perfil === "administrador" ? "Administrador" : "Vendedor";

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 px-3 py-2.5 backdrop-blur-sm md:px-8 md:py-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0f2744] text-white shadow-sm transition hover:bg-[#19385e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b6fd6] md:hidden"
          onClick={onAbrirMenu}
          aria-label="Abrir menu"
          aria-expanded={menuAberto}
          aria-controls="menu-navegacao"
        >
          <FontAwesomeIcon icon={faBars} className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-zinc-950 md:text-lg">
            {pagina.titulo}
          </h1>
          <p className="mt-0.5 hidden truncate text-sm text-zinc-600 md:block">
            {pagina.subtitulo}
          </p>
        </div>
        <div className="min-w-0 max-w-[46%] text-right md:max-w-[42%]">
          <p className="hidden truncate text-sm font-semibold text-zinc-900 md:block">
            {usuario.email ?? "Vendedor"}
          </p>
          <p className="truncate rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600 md:mt-0 md:rounded-none md:bg-transparent md:px-0 md:py-0 md:text-sm md:text-zinc-500">
            {perfil}
          </p>
        </div>
      </div>
    </header>
  );
}
