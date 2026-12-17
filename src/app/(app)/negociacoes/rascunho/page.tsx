import Link from "next/link";
import { ListaRascunhosNegociacao } from "@/components/app/lista-rascunhos-negociacao";

export default function RascunhosNegociacaoPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex justify-end">
        <Link
          href="/negociacoes/nova"
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Nova negociação
        </Link>
      </div>
      <ListaRascunhosNegociacao />
    </main>
  );
}
