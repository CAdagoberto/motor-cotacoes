import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { io } from "next/cache";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faCircleCheck,
  faPlus,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { CarregandoHistoricoCotacoes } from "@/components/app/carregando-historico-cotacoes";
import { TabelaUltimasCotacoes } from "@/components/app/tabela-ultimas-cotacoes";
import { MARCA } from "@/config/brand";
import { dataComercialHoje } from "@/lib/format";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default function InicioPage() {
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-[linear-gradient(135deg,#ffffff_0%,#f4f9ff_58%,#eaf4ff_100%)] p-5 shadow-sm">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <Image
            src={MARCA.logoSrc}
            alt=""
            width={220}
            height={119}
            className="absolute -right-6 -top-8 h-auto w-44 rotate-[-18deg] opacity-[0.08] sm:w-56"
          />
          <Image
            src={MARCA.logoSrc}
            alt=""
            width={140}
            height={76}
            className="absolute -bottom-8 right-28 h-auto w-28 rotate-[16deg] opacity-[0.06] sm:right-40 sm:w-36"
          />
          <Image
            src={MARCA.logoSrc}
            alt=""
            width={90}
            height={49}
            className="absolute bottom-3 left-[42%] hidden h-auto w-20 rotate-[-12deg] opacity-[0.05] md:block"
          />
        </div>
        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[#102744]">
              Informe o cliente e o veículo
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-600">
              Compare os planos e gere a proposta.
            </p>
          </div>
          <Link
            href="/negociacoes/nova"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#0b6fd6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <FontAwesomeIcon icon={faPlus} className="h-4 w-4" />
            Nova simulação
          </Link>
        </div>
      </section>
      <Suspense fallback={<CarregandoInicio />}>
        <ResumoInicio />
      </Suspense>
    </div>
  );
}

async function ResumoInicio() {
  await io();
  const usuario = await obterUsuarioAutenticado();
  const controller = criarCotacaoHistoryController();
  const hoje = dataComercialHoje();
  const [todas, doDia] = await Promise.all([
    controller.listarPainel(usuario.id),
    controller.listar(usuario.id, { dataInicial: hoje, dataFinal: hoje, limite: 100 }),
  ]);

  const cotacoesHoje = doDia.body;
  const comPlano = todas.body.filter((item) => item.status === "ok").length;
  const foraDaTabela = todas.body.filter((item) => item.status === "fora_da_tabela").length;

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
      <CarregandoHistoricoCotacoes />
    </div>
  );
}
