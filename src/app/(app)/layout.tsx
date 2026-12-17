import { io } from "next/cache";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShellApp } from "@/components/app/shell-app";
import { obterUsuarioAutenticado } from "@/modules/auth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<CarregandoAplicacao />}>
      <ConteudoAutenticado>{children}</ConteudoAutenticado>
    </Suspense>
  );
}

async function ConteudoAutenticado({ children }: { children: React.ReactNode }) {
  await io();
  const usuario = await obterUsuarioDoApp();
  return <ShellApp usuario={usuario}>{children}</ShellApp>;
}

async function obterUsuarioDoApp() {
  try {
    return await obterUsuarioAutenticado();
  } catch {
    redirect("/login");
  }
}

function CarregandoAplicacao() {
  return (
    <div
      aria-label="Carregando aplicação"
      aria-busy="true"
      className="flex min-h-screen bg-[#f4f7fb]"
    >
      <aside className="hidden w-72 animate-pulse bg-[linear-gradient(180deg,#1c4a72_0%,#123556_38%,#0f2744_72%,#0b1f35_100%)] md:block" />
      <main className="min-w-0 flex-1 p-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-16 animate-pulse rounded-2xl bg-white" />
          <div className="grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((cartao) => (
              <div key={cartao} className="h-28 animate-pulse rounded-3xl bg-white" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-3xl bg-white" />
        </div>
      </main>
    </div>
  );
}
