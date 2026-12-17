"use client";

import { useState } from "react";
import { CabecalhoApp } from "@/components/app/cabecalho-app";
import { MenuApp } from "@/components/app/menu-app";
import type { UsuarioAutenticado } from "@/modules/auth";

export function ShellApp({
  usuario,
  children,
}: {
  usuario: UsuarioAutenticado;
  children: React.ReactNode;
}) {
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#f4f7fb]">
      <MenuApp
        usuario={usuario}
        aberto={menuAberto}
        onAbertoChange={setMenuAberto}
      />
      <div className="flex min-w-0 flex-1 flex-col md:ml-72">
        <CabecalhoApp
          usuario={usuario}
          menuAberto={menuAberto}
          onAbrirMenu={() => setMenuAberto(true)}
        />
        <div className="flex-1 px-4 py-6 md:px-8">{children}</div>
      </div>
    </div>
  );
}
