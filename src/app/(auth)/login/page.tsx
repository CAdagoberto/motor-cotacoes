import { Suspense } from "react";
import { io } from "next/cache";
import { FormularioLogin } from "@/components/auth/formulario-login";
import { destinoAposLogin, ehEntradaSimulacao } from "@/lib/destino-apos-login";

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-white text-sm text-zinc-600">
          Carregando acesso...
        </main>
      }
    >
      <LoginComDestino searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginComDestino({ searchParams }: LoginPageProps) {
  await io();
  const parametros = await searchParams;
  const proximo = typeof parametros.proximo === "string" ? parametros.proximo : null;
  const destino = destinoAposLogin(proximo);

  return <FormularioLogin destino={destino} entradaSimulacao={ehEntradaSimulacao(destino)} />;
}
