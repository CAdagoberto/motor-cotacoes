import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { formatarDataHora } from "@/lib/format";
import { CartaoRascunhoNegociacao } from "@/components/app/cartao-rascunho-negociacao";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default function FunilPage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-950">Funil</h1>
          <p className="mt-1 text-sm text-zinc-600">
            As cotações gravadas aparecem aqui até o funil comercial completo entrar.
          </p>
        </div>
        <Link
          href="/negociacoes/nova"
          className="inline-flex items-center justify-center rounded-full bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white"
        >
          Nova negociação
        </Link>
      </div>
      <CartaoRascunhoNegociacao />
      <Suspense fallback={<CarregandoFunil />}>
        <ConteudoFunil />
      </Suspense>
    </div>
  );
}

async function ConteudoFunil() {
  await connection();
  const usuario = await obterUsuarioAutenticado();
  const controller = criarCotacaoHistoryController();
  const { body: cotacoes } = await controller.listar(usuario.id, { limite: 50 });
  const comPlanos = cotacoes.filter((item) => item.status === "ok");
  const foraDaTabela = cotacoes.filter((item) => item.status === "fora_da_tabela");

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-zinc-950">Com planos</h2>
        <ListaFunil itens={comPlanos} />
      </section>
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-zinc-950">Fora da tabela</h2>
        <ListaFunil itens={foraDaTabela} />
      </section>
    </div>
  );
}

function CarregandoFunil() {
  return (
    <div
      aria-label="Carregando cotações"
      aria-busy="true"
      className="grid gap-4 md:grid-cols-2"
    >
      {[0, 1].map((coluna) => (
        <section key={coluna} className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
          <div className="h-5 w-28 animate-pulse rounded bg-zinc-200" />
          <div className="h-16 animate-pulse rounded-2xl bg-zinc-100" />
          <div className="h-16 animate-pulse rounded-2xl bg-zinc-100" />
        </section>
      ))}
    </div>
  );
}

function ListaFunil({
  itens,
}: {
  itens: { id: string; numero: number; criado_em: string }[];
}) {
  if (itens.length === 0) {
    return <p className="mt-3 text-sm text-zinc-600">Nenhuma cotação nesta coluna.</p>;
  }

  return (
    <ul className="mt-3 space-y-2">
      {itens.map((item) => (
        <li key={item.id}>
          <Link
            href={`/cotacoes/${item.id}`}
            className="block rounded-2xl border border-zinc-200 px-3 py-2 text-sm hover:border-[#0b6fd6]"
          >
            Cotação nº {item.numero}
            <span className="mt-1 block text-xs text-zinc-500">
              {formatarDataHora(item.criado_em)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
