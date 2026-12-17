import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { ListaRascunhosNegociacao } from "@/components/app/lista-rascunhos-negociacao";

export default function RascunhosNegociacaoPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-4 p-4 sm:p-6">
      <div className="flex justify-end">
        <Link
          href="/negociacoes/nova"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
          Nova negociação
        </Link>
      </div>
      <ListaRascunhosNegociacao />
    </main>
  );
}
