"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleCheck,
  faCircleExclamation,
  faClock,
  faFilter,
  faLocationDot,
  faTag,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import type { CotacaoPainelResumo } from "@/modules/cotacoes";
import {
  CLASSE_CARTAO_TABELA,
  CLASSE_LINHA_TABELA,
  CLASSE_SELECT_FILTRO,
  CLASSE_TD,
  CLASSE_TH,
} from "@/components/app/classes-tabela";

const LIMITE_VISIVEL = 8;

type OpcaoFiltro = {
  valor: string;
  rotulo: string;
};

type FiltroStatus = "" | "com_plano" | "plano_pendente" | "fora_da_tabela";

type StatusCotacao = {
  valor: Exclude<FiltroStatus, "">;
  texto: string;
  classes: string;
  icone: typeof faCircleCheck | typeof faCircleExclamation | typeof faClock;
};

function normalizarChave(valor: string): string {
  return valor.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
}

function nomeRegiao(valor: string): string {
  return valor
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR")
    .split(/(\s+|-)/)
    .map((parte) =>
      parte.trim()
        ? `${parte.charAt(0).toLocaleUpperCase("pt-BR")}${parte.slice(1)}`
        : parte,
    )
    .join("");
}

function opcoesUnicas(
  valores: Array<string | null>,
  formatarRotulo: (valor: string) => string,
): OpcaoFiltro[] {
  const opcoes = new Map<string, string>();
  for (const valorBruto of valores) {
    if (!valorBruto?.trim()) {
      continue;
    }

    const valor = valorBruto.trim().replace(/\s+/g, " ");
    const chave = normalizarChave(valor);
    if (!opcoes.has(chave)) {
      opcoes.set(chave, formatarRotulo(valor));
    }
  }

  return [...opcoes.entries()]
    .map(([valor, rotulo]) => ({ valor, rotulo }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR"));
}

function nomeVeiculo(cotacao: CotacaoPainelResumo): string {
  const identificacao = [cotacao.marca, cotacao.modelo].filter(Boolean).join(" ");
  return `${identificacao || "Veículo não identificado"}${
    cotacao.ano_modelo ? ` · ${cotacao.ano_modelo}` : ""
  }`;
}

function statusDaCotacao(cotacao: CotacaoPainelResumo): StatusCotacao {
  if (cotacao.status === "fora_da_tabela") {
    return {
      valor: "fora_da_tabela",
      texto: "Fora da tabela",
      classes: "bg-rose-100 text-rose-800",
      icone: faCircleExclamation,
    };
  }
  if (cotacao.plano_pendente) {
    return {
      valor: "plano_pendente",
      texto: "Plano pendente",
      classes: "bg-amber-100 text-amber-800",
      icone: faClock,
    };
  }
  return {
    valor: "com_plano",
    texto: "Com plano",
    classes: "bg-emerald-100 text-emerald-800",
    icone: faCircleCheck,
  };
}

export function TabelaUltimasCotacoes({
  cotacoes,
  variante = "inicio",
}: {
  cotacoes: CotacaoPainelResumo[];
  variante?: "inicio" | "historico";
}) {
  const router = useRouter();
  const historico = variante === "historico";
  const [regiaoSelecionada, setRegiaoSelecionada] = useState("");
  const [marcaSelecionada, setMarcaSelecionada] = useState("");
  const [statusSelecionado, setStatusSelecionado] = useState<FiltroStatus>("");
  const regioes = opcoesUnicas(
    cotacoes.map((cotacao) => cotacao.regiao),
    nomeRegiao,
  );
  const marcas = opcoesUnicas(
    cotacoes.map((cotacao) => cotacao.marca),
    (marca) => marca,
  );
  const filtradas = cotacoes.filter(
    (cotacao) =>
      (!regiaoSelecionada || normalizarChave(cotacao.regiao ?? "") === regiaoSelecionada) &&
      (!marcaSelecionada || normalizarChave(cotacao.marca) === marcaSelecionada) &&
      (!statusSelecionado || statusDaCotacao(cotacao).valor === statusSelecionado),
  );
  const visiveis = filtradas.slice(0, historico ? filtradas.length : LIMITE_VISIVEL);

  function abrirCotacao(href: string) {
    router.push(href);
  }

  return (
    <section className={CLASSE_CARTAO_TABELA}>
      <header className="flex flex-wrap items-end justify-between gap-3 px-5 py-5">
        <div>
          <h2 className="text-lg font-semibold text-[#102744]">
            {historico ? "Histórico de cotações" : "Últimas cotações"}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Exibindo {visiveis.length} de {filtradas.length} cotações encontradas
          </p>
        </div>
        {!historico ? (
          <Link href="/cotacoes" className="text-sm font-semibold text-[#0b6fd6] hover:underline">
            Ver histórico
          </Link>
        ) : null}
      </header>

      <div className="border-y border-zinc-100 bg-zinc-50 px-5 py-4 print:hidden">
        <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          <FontAwesomeIcon icon={faFilter} aria-hidden="true" />
          Filtrar por
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="min-w-0 text-sm font-medium text-zinc-700">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs text-zinc-500">
              <FontAwesomeIcon icon={faLocationDot} aria-hidden="true" />
              Região
            </span>
            <select
              value={regiaoSelecionada}
              onChange={(event) => setRegiaoSelecionada(event.target.value)}
              className={CLASSE_SELECT_FILTRO}
            >
              <option value="">Todas as regiões</option>
              {regioes.map((regiao) => (
                <option key={regiao.valor} value={regiao.valor}>
                  {regiao.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0 text-sm font-medium text-zinc-700">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs text-zinc-500">
              <FontAwesomeIcon icon={faTag} aria-hidden="true" />
              Marca
            </span>
            <select
              value={marcaSelecionada}
              onChange={(event) => setMarcaSelecionada(event.target.value)}
              className={CLASSE_SELECT_FILTRO}
            >
              <option value="">Todas as marcas</option>
              {marcas.map((marca) => (
                <option key={marca.valor} value={marca.valor}>
                  {marca.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0 text-sm font-medium text-zinc-700">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs text-zinc-500">
              <FontAwesomeIcon icon={faFilter} aria-hidden="true" />
              Status
            </span>
            <select
              value={statusSelecionado}
              onChange={(event) => {
                const valor = event.currentTarget.value;
                setStatusSelecionado(
                  valor === "com_plano" ||
                    valor === "plano_pendente" ||
                    valor === "fora_da_tabela"
                    ? valor
                    : "",
                );
              }}
              className={CLASSE_SELECT_FILTRO}
            >
              <option value="">Todos os status</option>
              <option value="com_plano">Com plano</option>
              <option value="plano_pendente">Plano pendente</option>
              <option value="fora_da_tabela">Fora da tabela</option>
            </select>
          </label>
        </div>
      </div>

      {cotacoes.length === 0 ? (
        <p className="px-5 py-5 text-sm text-zinc-600">
          Nenhuma cotação gravada ainda. Comece uma nova simulação para cotar.
        </p>
      ) : filtradas.length === 0 ? (
        <p className="px-5 py-5 text-sm text-zinc-600">
          Nenhuma cotação corresponde aos filtros selecionados.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-zinc-100 xl:hidden print:hidden">
            {visiveis.map((cotacao) => {
              const status = statusDaCotacao(cotacao);
              const href = `/cotacoes/${cotacao.id}`;

              return (
                <li key={cotacao.id}>
                  <Link href={href} className="block space-y-2 px-5 py-4 transition hover:bg-blue-50/60">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold text-[#0b6fd6]">Cotação nº {cotacao.numero}</p>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${status.classes}`}
                      >
                        <FontAwesomeIcon icon={status.icone} aria-hidden="true" />
                        {status.texto}
                      </span>
                    </div>
                    <p className="flex items-start gap-2 text-sm font-medium text-[#102744]">
                      <FontAwesomeIcon icon={faUser} className="mt-0.5 text-zinc-400" aria-hidden="true" />
                      <span className="break-words">
                        {cotacao.cliente_nome || "Cliente não informado"}
                      </span>
                    </p>
                    <p className="text-sm leading-5 text-zinc-600">{nomeVeiculo(cotacao)}</p>
                    <p className="text-sm text-zinc-500">
                      {cotacao.regiao ? nomeRegiao(cotacao.regiao) : "Região não informada"}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-x-auto xl:block print:block print:overflow-visible">
            <table className="w-full min-w-[760px] text-left text-sm print:min-w-0">
              <thead className="bg-zinc-50">
                <tr>
                  <th className={`${CLASSE_TH} print:px-2 print:py-1`}>Cotação</th>
                  <th className={`${CLASSE_TH} print:px-2 print:py-1`}>Cliente</th>
                  <th className={`${CLASSE_TH} print:px-2 print:py-1`}>Veículo</th>
                  <th className={`${CLASSE_TH} print:px-2 print:py-1`}>Região</th>
                  <th className={`${CLASSE_TH} print:px-2 print:py-1`}>Status</th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map((cotacao) => {
                  const status = statusDaCotacao(cotacao);
                  const href = `/cotacoes/${cotacao.id}`;

                  return (
                    <tr
                      key={cotacao.id}
                      onClick={(event) => {
                        if (
                          event.target instanceof HTMLElement &&
                          event.target.closest("a, button, input, select")
                        ) {
                          return;
                        }
                        abrirCotacao(href);
                      }}
                      className={`group cursor-pointer ${CLASSE_LINHA_TABELA} focus-within:bg-blue-50/60`}
                    >
                      <td className={`${CLASSE_TD} print:px-2 print:py-1`}>
                        <Link
                          href={href}
                          className="font-semibold text-[#0b6fd6] group-hover:underline print:text-zinc-900 print:no-underline"
                        >
                          Cotação nº {cotacao.numero}
                        </Link>
                      </td>
                      <td className={`${CLASSE_TD} font-medium text-[#102744] print:px-2 print:py-1`}>
                        <span className="flex items-center gap-2">
                          <FontAwesomeIcon
                            icon={faUser}
                            className="text-zinc-400"
                            aria-hidden="true"
                          />
                          {cotacao.cliente_nome || "Cliente não informado"}
                        </span>
                      </td>
                      <td className={`${CLASSE_TD} text-zinc-700 print:px-2 print:py-1`}>
                        {nomeVeiculo(cotacao)}
                      </td>
                      <td className={`${CLASSE_TD} text-zinc-700 print:px-2 print:py-1`}>
                        {cotacao.regiao ? nomeRegiao(cotacao.regiao) : "Não informada"}
                      </td>
                      <td className={`${CLASSE_TD} print:px-2 print:py-1`}>
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold print:bg-white print:px-0 print:text-zinc-900 ${status.classes}`}
                        >
                          <FontAwesomeIcon icon={status.icone} aria-hidden="true" />
                          {status.texto}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
