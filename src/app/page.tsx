import Link from "next/link";
import { MarcaVirelo } from "@/components/brand/marca-virelo";
import { MARCA } from "@/config/brand";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-3xl flex-1 flex-col justify-center px-6 py-16">
      <MarcaVirelo />
      <h1 className="mt-8 text-3xl font-semibold text-zinc-950">Motor de cotações</h1>
      <p className="mt-3 max-w-xl text-base leading-7 text-zinc-600">
        A {MARCA.nome} emite a negociação de proteção veicular: cliente, veículo, planos e
        proposta. Entre com o usuário de teste para continuar.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          className="rounded-lg bg-[#0b6fd6] px-4 py-2 text-sm font-medium text-white"
          href="/login"
        >
          Entrar
        </Link>
      </div>
    </main>
  );
}
