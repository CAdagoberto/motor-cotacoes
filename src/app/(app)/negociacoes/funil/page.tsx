import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600">
          <span className="xl:hidden">Escolha a etapa e altere pelo seletor em cada cartão.</span>
          <span className="hidden xl:inline">
            Arraste os cartões entre as etapas ou altere pelo seletor em cada cartão.
          </span>
        </p>
        <Link
          href="/negociacoes/nova"
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white"
        >
          Nova negociação
        </Link>
      </div>
      <Suspense fallback={<CarregandoFunil />}>
        <ConteudoFunil />
      </Suspense>
    </div>
  );
}

async function ConteudoFunil() {
  await io();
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
      plano_selecionado_pendente: Boolean(
        rascunho?.dados.planoSelecionado && !negociacao.cotacao_id,
      ),
    };
  });
  return <QuadroFunilNegociacoes negociacoes={negociacoesComRascunhos} />;
}

function CarregandoFunil() {
  return (
    <div
      aria-label="Carregando negociações"
      aria-busy="true"
      className="grid gap-3 xl:grid-cols-5"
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
