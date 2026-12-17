import Link from "next/link";
import { ListaRascunhosNegociacao } from "@/components/app/lista-rascunhos-negociacao";

export default function RascunhosNegociacaoPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            Negociações
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Rascunhos salvos
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Retome uma negociação salva ou comece uma nova.
          </p>
        </div>
        <Link
          href="/negociacoes/nova"
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Nova negociação
        </Link>
      </header>
      <ListaRascunhosNegociacao />
    </main>
  );
}
