import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faCircleCheck,
  faPlus,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { TabelaUltimasCotacoes } from "@/components/app/tabela-ultimas-cotacoes";
import { dataComercialHoje } from "@/lib/format";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default function InicioPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link
          href="/negociacoes/nova"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white"
        >
          <FontAwesomeIcon icon={faPlus} className="h-4 w-4" />
          Nova negociação
        </Link>
      </div>
      <Suspense fallback={<CarregandoInicio />}>
        <ResumoInicio />
      </Suspense>
    </div>
  );
}

async function ResumoInicio() {
  await connection();
  const usuario = await obterUsuarioAutenticado();
  const controller = criarCotacaoHistoryController();
  const hoje = dataComercialHoje();
  const [todas, doDia] = await Promise.all([
    controller.listarPainel(usuario.id),
    controller.listar(usuario.id, { dataInicial: hoje, dataFinal: hoje, limite: 100 }),
  ]);

  const cotacoesHoje = doDia.body;
  const comPlano = cotacoesHoje.filter((item) => item.status === "ok").length;
  const foraDaTabela = cotacoesHoje.filter((item) => item.status === "fora_da_tabela").length;

  return (
    <>
      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-3xl bg-[#0b6fd6] p-5 text-white">
          <p className="flex items-center gap-2 text-sm text-white/80">
            <FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" />
            Cotações de hoje
          </p>
          <p className="mt-3 text-4xl font-semibold">{cotacoesHoje.length}</p>
        </article>
        <article className="rounded-3xl bg-white p-5 shadow-sm">
          <p className="flex items-center gap-2 text-sm text-zinc-500">
            <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-600" aria-hidden="true" />
            Com plano disponível
          </p>
          <p className="mt-3 text-4xl font-semibold text-zinc-950">{comPlano}</p>
        </article>
        <article className="rounded-3xl bg-white p-5 shadow-sm">
          <p className="flex items-center gap-2 text-sm text-zinc-500">
            <FontAwesomeIcon
              icon={faTriangleExclamation}
              className="text-amber-600"
              aria-hidden="true"
            />
            Fora da tabela
          </p>
          <p className="mt-3 text-4xl font-semibold text-zinc-950">{foraDaTabela}</p>
        </article>
      </section>

      <TabelaUltimasCotacoes cotacoes={todas.body} />
    </>
  );
}

function CarregandoInicio() {
  return (
    <div aria-label="Carregando resumo das cotações" aria-busy="true" className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((cartao) => (
          <div key={cartao} className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
            <div className="h-4 w-32 animate-pulse rounded bg-zinc-200" />
            <div className="h-10 w-16 animate-pulse rounded bg-zinc-100" />
          </div>
        ))}
      </section>
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
        <div className="h-6 w-40 animate-pulse rounded bg-zinc-200" />
        {[0, 1, 2].map((linha) => (
          <div key={linha} className="h-12 animate-pulse rounded bg-zinc-100" />
        ))}
      </section>
    </div>
  );
}
