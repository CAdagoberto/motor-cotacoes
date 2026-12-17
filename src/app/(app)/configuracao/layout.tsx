import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { obterUsuarioAutenticado } from "@/modules/auth";

async function ValidarAcessoConfiguracao({
  children,
}: {
  children: React.ReactNode;
}) {
  await io();
  const usuario = await obterUsuarioAutenticado();
  if (usuario.perfil !== "administrador") {
    redirect("/");
  }

  return children;
}

export default function ConfiguracaoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div role="status" aria-busy="true" className="rounded-2xl bg-white p-5 text-zinc-600">
          Carregando configurações...
        </div>
      }
    >
      <ValidarAcessoConfiguracao>{children}</ValidarAcessoConfiguracao>
    </Suspense>
  );
}
