"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClockRotateLeft,
  faFileLines,
  faGaugeHigh,
  faGear,
  faUsers,
  faPlus,
  faTableColumns,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { MarcaVirelo } from "@/components/brand/marca-virelo";
import { BotaoSair } from "@/components/app/botao-sair";
import type { UsuarioAutenticado } from "@/modules/auth";

type ItemMenu = {
  href: string;
  label: string;
  icone: typeof faGaugeHigh;
};

const MENU_VENDEDOR: { grupo: string; itens: ItemMenu[] }[] = [
  {
    grupo: "Menu",
    itens: [{ href: "/", label: "Início", icone: faGaugeHigh }],
  },
  {
    grupo: "Negociações",
    itens: [
      { href: "/negociacoes/funil", label: "Funil", icone: faTableColumns },
      { href: "/negociacoes/nova", label: "Nova negociação", icone: faPlus },
      { href: "/negociacoes/rascunho", label: "Rascunhos", icone: faFileLines },
    ],
  },
  {
    grupo: "Cotações",
    itens: [{ href: "/cotacoes", label: "Histórico e propostas", icone: faClockRotateLeft }],
  },
];

const MENU_ADMIN: ItemMenu[] = [
  { href: "/configuracao/regionais", label: "Regionais", icone: faGear },
  { href: "/configuracao/bases", label: "Bases", icone: faGear },
  { href: "/configuracao/servicos", label: "Serviços", icone: faGear },
  { href: "/configuracao/adicionais", label: "Adicionais", icone: faGear },
  { href: "/configuracao/planos", label: "Planos", icone: faGear },
  { href: "/configuracao/tabelas", label: "Tabelas de preços", icone: faGear },
  { href: "/configuracao/usuarios", label: "Usuários", icone: faUsers },
];

function ativo(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MenuApp({
  usuario,
  aberto,
  onAbertoChange,
}: {
  usuario: UsuarioAutenticado;
  aberto: boolean;
  onAbertoChange: (aberto: boolean) => void;
}) {
  const pathname = usePathname();
  const perfil = usuario.perfil === "administrador" ? "Administrador" : "Vendedor";

  const grupos = [
    ...MENU_VENDEDOR,
    ...(usuario.perfil === "administrador"
      ? [{ grupo: "Configuração", itens: MENU_ADMIN }]
      : []),
  ];

  useEffect(() => {
    onAbertoChange(false);
  }, [pathname, onAbertoChange]);

  useEffect(() => {
    if (!aberto) {
      return;
    }

    const fecharComEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onAbertoChange(false);
      }
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", fecharComEscape);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", fecharComEscape);
    };
  }, [aberto, onAbertoChange]);

  const navegacao = (
    <nav className="flex h-full flex-col">
      <div className="px-4 py-5 pr-12 md:pr-4">
        <MarcaVirelo tamanho="sm" tom="escuro" />
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {grupos.map((grupo) => (
          <div key={grupo.grupo}>
            <p className="px-3 text-sm font-semibold tracking-[0.16em] text-zinc-300 uppercase">
              {grupo.grupo}
            </p>
            <ul className="mt-2 space-y-1">
              {grupo.itens.map((item) => {
                const selecionado = ativo(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${
                        selecionado
                          ? "bg-white text-[#0b5cad] shadow-sm"
                          : "text-zinc-300 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <FontAwesomeIcon icon={item.icone} className="h-4 w-4" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 p-3">
        <p className="truncate px-3 text-xs font-semibold text-white">
          {usuario.email ?? "Vendedor"}
        </p>
        <p className="mb-2 px-3 text-xs text-zinc-400">{perfil}</p>
        <BotaoSair />
      </div>
    </nav>
  );

  return (
    <>
      {aberto ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          aria-label="Fechar menu"
          onClick={() => onAbertoChange(false)}
        />
      ) : null}
      <aside
        id="menu-navegacao"
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-[linear-gradient(180deg,#1c4a72_0%,#123556_38%,#0f2744_72%,#0b1f35_100%)] transition-transform md:translate-x-0 ${
          aberto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button
          type="button"
          className="absolute top-4 right-4 text-white md:hidden"
          onClick={() => onAbertoChange(false)}
          aria-label="Fechar menu"
        >
          <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
        </button>
        {navegacao}
      </aside>
    </>
  );
}
