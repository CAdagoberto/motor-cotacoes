"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCarSide,
  faCircleCheck,
  faCircleExclamation,
  faFilter,
  faLocationDot,
  faTag,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import type { CotacaoPainelResumo } from "@/modules/cotacoes";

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
  icone: typeof faCircleCheck | typeof faCircleExclamation;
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
      icone: faCircleCheck,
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

  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-950">
            <FontAwesomeIcon icon={faCarSide} className="text-[#0b6fd6]" aria-hidden="true" />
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

      <div className="grid items-center gap-3 border-y border-zinc-100 bg-zinc-50/70 px-5 py-2.5 sm:grid-cols-[auto_repeat(3,minmax(0,240px))] print:hidden">
        <div className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-zinc-600">
          <FontAwesomeIcon icon={faFilter} aria-hidden="true" />
          Filtrar por
        </div>
        <label className="min-w-0 text-sm font-medium text-zinc-700">
          <span className="mb-1 flex items-center gap-1.5 text-xs">
            <FontAwesomeIcon icon={faLocationDot} className="text-zinc-500" aria-hidden="true" />
            Região
          </span>
          <select
            value={regiaoSelecionada}
            onChange={(event) => setRegiaoSelecionada(event.target.value)}
            className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 font-normal text-zinc-900 shadow-sm outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/15"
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
          <span className="mb-1 flex items-center gap-1.5 text-xs">
            <FontAwesomeIcon icon={faTag} className="text-zinc-500" aria-hidden="true" />
            Marca
          </span>
          <select
            value={marcaSelecionada}
            onChange={(event) => setMarcaSelecionada(event.target.value)}
            className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 font-normal text-zinc-900 shadow-sm outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/15"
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
          <span className="mb-1 flex items-center gap-1.5 text-xs">
            <FontAwesomeIcon icon={faFilter} className="text-zinc-500" aria-hidden="true" />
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
            className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 font-normal text-zinc-900 shadow-sm outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/15"
          >
            <option value="">Todos os status</option>
            <option value="com_plano">Com plano</option>
            <option value="plano_pendente">Plano pendente</option>
            <option value="fora_da_tabela">Fora da tabela</option>
          </select>
        </label>
      </div>

      {cotacoes.length === 0 ? (
        <p className="p-5 text-sm text-zinc-600">
          Nenhuma cotação gravada ainda. Abra uma nova negociação para começar.
        </p>
      ) : filtradas.length === 0 ? (
        <p className="p-5 text-sm text-zinc-600">
          Nenhuma cotação corresponde aos filtros selecionados.
        </p>
      ) : (
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[700px] text-left text-sm print:min-w-0 print:text-sm">
            <thead className="bg-white text-zinc-500">
              <tr>
                <th className="px-5 py-3 font-medium print:px-2 print:py-1">Cotação</th>
                <th className="px-5 py-3 font-medium print:px-2 print:py-1">Cliente</th>
                <th className="px-5 py-3 font-medium print:px-2 print:py-1">Veículo</th>
                <th className="px-5 py-3 font-medium print:px-2 print:py-1">Região</th>
                <th className="px-5 py-3 font-medium print:px-2 print:py-1">Status</th>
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
                      router.push(href);
                    }}
                    className="group cursor-pointer border-t border-zinc-100 transition-colors hover:bg-blue-50/70 focus-within:bg-blue-50/70"
                  >
                    <td className="px-5 py-3 print:px-2 print:py-1">
                      <Link
                        href={href}
                        className="font-semibold text-[#0b6fd6] group-hover:underline print:text-zinc-900 print:no-underline"
                      >
                        Cotação nº {cotacao.numero}
                      </Link>
                    </td>
                    <td className="px-5 py-3 font-medium text-zinc-900 print:px-2 print:py-1">
                      <span className="flex items-center gap-2">
                        <FontAwesomeIcon
                          icon={faUser}
                          className="text-zinc-400"
                          aria-hidden="true"
                        />
                        {cotacao.cliente_nome || "Cliente não informado"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-zinc-700 print:px-2 print:py-1">
                      {nomeVeiculo(cotacao)}
                    </td>
                    <td className="px-5 py-3 text-zinc-700 print:px-2 print:py-1">
                      {cotacao.regiao || "Não informada"}
                    </td>
                    <td className="px-5 py-3 print:px-2 print:py-1">
                      <span
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-medium print:bg-white print:px-0 print:text-zinc-900 ${status.classes}`}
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
      )}
    </section>
  );
}
