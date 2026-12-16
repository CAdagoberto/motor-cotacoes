import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { dataComercialHoje, formatarDataHora } from "@/lib/format";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default function InicioPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-950">Início</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Acompanhe as cotações do dia e comece uma nova negociação.
          </p>
        </div>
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
    controller.listar(usuario.id, { limite: 8 }),
    controller.listar(usuario.id, { dataInicial: hoje, dataFinal: hoje, limite: 100 }),
  ]);

  const recentes = todas.body;
  const cotacoesHoje = doDia.body;
  const comPlano = cotacoesHoje.filter((item) => item.status === "ok").length;
  const foraDaTabela = cotacoesHoje.filter((item) => item.status === "fora_da_tabela").length;

  return (
    <>
      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-3xl bg-[#0b6fd6] p-5 text-white">
          <p className="text-sm text-white/80">Cotações de hoje</p>
          <p className="mt-3 text-4xl font-semibold">{cotacoesHoje.length}</p>
        </article>
        <article className="rounded-3xl bg-white p-5 shadow-sm">
          <p className="text-sm text-zinc-500">Com plano disponível</p>
          <p className="mt-3 text-4xl font-semibold text-zinc-950">{comPlano}</p>
        </article>
        <article className="rounded-3xl bg-white p-5 shadow-sm">
          <p className="text-sm text-zinc-500">Fora da tabela</p>
          <p className="mt-3 text-4xl font-semibold text-zinc-950">{foraDaTabela}</p>
        </article>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-zinc-950">Últimas cotações</h2>
          <Link href="/cotacoes" className="text-sm font-medium text-[#0b6fd6]">
            Ver histórico
          </Link>
        </div>
        {recentes.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-600">
            Nenhuma cotação gravada ainda. Abra uma nova negociação para começar.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-100">
            {recentes.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <Link href={`/cotacoes/${item.id}`} className="font-medium text-zinc-900">
                    Cotação nº {item.numero}
                  </Link>
                  <p className="text-xs text-zinc-500">{formatarDataHora(item.criado_em)}</p>
                </div>
                <span className="text-xs font-medium text-zinc-600">
                  {item.status === "ok" ? "Com planos" : "Fora da tabela"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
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
