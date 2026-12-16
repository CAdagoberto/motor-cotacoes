import { BuscaCotacao } from "@/components/app/busca-cotacao";
import { MenuApp } from "@/components/app/menu-app";
import type { UsuarioAutenticado } from "@/modules/auth";

export function ShellApp({
  usuario,
  children,
}: {
  usuario: UsuarioAutenticado;
  children: React.ReactNode;
}) {
  const nome = usuario.email ?? "Vendedor";

  return (
    <div className="flex min-h-screen bg-[#f4f7fb]">
      <MenuApp usuario={usuario} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-col gap-4 border-b border-zinc-200 bg-white px-4 py-4 pl-16 md:flex-row md:items-center md:justify-between md:px-8 md:pl-8">
          <BuscaCotacao />
          <div className="text-right">
            <p className="text-sm font-semibold text-zinc-900">{nome}</p>
            <p className="text-xs text-zinc-500">
              {usuario.perfil === "administrador" ? "Administrador" : "Vendedor"}
            </p>
          </div>
        </header>
        <div className="flex-1 px-4 py-6 md:px-8">{children}</div>
      </div>
    </div>
  );
}
