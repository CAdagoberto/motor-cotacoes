import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-3xl flex-1 flex-col justify-center px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-teal-800">Pancore</p>
      <h1 className="mt-2 text-3xl font-semibold text-zinc-950">Motor de cotações</h1>
      <p className="mt-3 max-w-xl text-base leading-7 text-zinc-600">
        O cálculo comercial já está disponível. Para gravar o snapshot e consultar o
        histórico, entre com o usuário de teste.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white"
          href="/login"
        >
          Entrar
        </Link>
      </div>
    </main>
  );
}
