import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CartaoRascunhoNegociacao } from "@/components/app/cartao-rascunho-negociacao";
import { QuadroFunilNegociacoes } from "@/components/app/quadro-funil-negociacoes";
import { createAdminClient } from "@/lib/supabase/admin";
import { obterUsuarioAutenticado } from "@/modules/auth";
import {
  ETAPAS_FUNIL,
  SupabaseNegociacaoRepository,
  SupabaseNegociacaoRascunhoRepository,
  type NegociacaoRascunho,
} from "@/modules/negociacoes";

export default function FunilPage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-950">Funil</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Acompanhe cada negociação e atualize sua etapa comercial.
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
  const client = createAdminClient();
  const [negociacoes, rascunhos] = await Promise.all([
    new SupabaseNegociacaoRepository(client).listarPorUsuario(usuario.id),
    new SupabaseNegociacaoRascunhoRepository(client).listarPorUsuario(usuario.id),
  ]);
  const rascunhosPorNegociacao = new Map<string, NegociacaoRascunho>();
  for (const rascunho of rascunhos) {
    const negociacaoId = rascunho.dados.negociacaoId;
    if (negociacaoId && !rascunhosPorNegociacao.has(negociacaoId)) {
      rascunhosPorNegociacao.set(negociacaoId, rascunho);
    }
  }
  const negociacoesComRascunhos = negociacoes.map((negociacao) => {
    const rascunho = rascunhosPorNegociacao.get(negociacao.id);
    return {
      ...negociacao,
      rascunho_id: rascunho?.id ?? null,
      aguardando_plano:
        rascunho?.dados.etapa === "planos" && !rascunho.dados.planoSelecionado,
    };
  });
  return <QuadroFunilNegociacoes negociacoes={negociacoesComRascunhos} />;
}

function CarregandoFunil() {
  return (
    <div
      aria-label="Carregando negociações"
      aria-busy="true"
      className="grid gap-3 md:grid-cols-5"
    >
      {ETAPAS_FUNIL.map((etapa) => (
        <section key={etapa} className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
          <div className="h-5 w-28 animate-pulse rounded bg-zinc-200" />
          <div className="h-16 animate-pulse rounded-2xl bg-zinc-100" />
          <div className="h-16 animate-pulse rounded-2xl bg-zinc-100" />
        </section>
      ))}
    </div>
  );
}
