"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { formatarReais } from "@/lib/format";
import {
  ETAPAS_FUNIL,
  type EtapaFunil,
  type NegociacaoFunil,
} from "@/modules/negociacoes";

const NOMES_ETAPAS: Record<EtapaFunil, string> = {
  novo_lead: "Novo lead",
  cotacao: "Cotação",
  em_negociacao: "Em negociação",
  venda: "Venda",
  perdida: "Perdida",
};

const BORDAS_ETAPA: Record<EtapaFunil, string> = {
  novo_lead: "border-sky-200",
  cotacao: "border-blue-200",
  em_negociacao: "border-amber-200",
  venda: "border-emerald-200",
  perdida: "border-rose-200",
};

function iniciaisCliente(nome: string): string {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0] ?? "")
    .join("")
    .toLocaleUpperCase();
}

function statusCartao(item: NegociacaoFunil): { texto: string; classes: string } {
  if (item.cotacao_status === "ok") {
    return { texto: "Cotação disponível", classes: "bg-emerald-100 text-emerald-800" };
  }
  if (item.cotacao_status === "fora_da_tabela") {
    return { texto: "Cotação indisponível", classes: "bg-rose-100 text-rose-800" };
  }
  if (item.plano_selecionado_pendente) {
    return { texto: "Selecionado · cotação pendente", classes: "bg-amber-100 text-amber-800" };
  }
  if (item.aguardando_plano) {
    return { texto: "Aguardando seleção", classes: "bg-amber-100 text-amber-800" };
  }
  if (item.rascunho_id) {
    return { texto: "Rascunho ativo", classes: "bg-blue-100 text-blue-800" };
  }
  return { texto: "Sem cotação", classes: "bg-zinc-100 text-zinc-700" };
}

type EtapaConfirmada = {
  etapa: EtapaFunil;
  atualizado_em: string;
};

function mapaEtapasConfirmadas(itens: NegociacaoFunil[]): Map<string, EtapaConfirmada> {
  return new Map(
    itens.map((item) => [item.id, { etapa: item.etapa, atualizado_em: item.atualizado_em }]),
  );
}

function dataAtualizacao(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(data);
}

export function QuadroFunilNegociacoes({
  negociacoes: iniciais,
}: {
  negociacoes: NegociacaoFunil[];
}) {
  const assinaturaIniciais = iniciais
    .map(
      (item) =>
        `${item.id}:${item.etapa}:${item.atualizado_em}:${item.cotacao_id ?? ""}:${item.rascunho_id ?? ""}`,
    )
    .join("|");
  const [assinatura, setAssinatura] = useState(assinaturaIniciais);
  const [negociacoes, setNegociacoes] = useState(iniciais);
  const [erro, setErro] = useState<string | null>(null);
  const [arrastandoId, setArrastandoId] = useState<string | null>(null);
  const [etapaSobrevoada, setEtapaSobrevoada] = useState<EtapaFunil | null>(null);
  const [etapaVisivel, setEtapaVisivel] = useState<EtapaFunil>(ETAPAS_FUNIL[0]);
  const negociacoesRef = useRef(iniciais);
  const etapasConfirmadasRef = useRef(mapaEtapasConfirmadas(iniciais));
  const filasRef = useRef(new Map<string, Promise<void>>());

  if (assinaturaIniciais !== assinatura) {
    setAssinatura(assinaturaIniciais);
    setNegociacoes(iniciais);
    negociacoesRef.current = iniciais;
    etapasConfirmadasRef.current = mapaEtapasConfirmadas(iniciais);
  } else {
    negociacoesRef.current = negociacoes;
  }

  function aplicarEtapaLocal(id: string, etapa: EtapaFunil, atualizadoEm: string) {
    const proximas = negociacoesRef.current.map((negociacao) =>
      negociacao.id === id ? { ...negociacao, etapa, atualizado_em: atualizadoEm } : negociacao,
    );
    negociacoesRef.current = proximas;
    setNegociacoes(proximas);
  }

  function alterarEtapa(id: string, etapa: EtapaFunil) {
    const atual = negociacoesRef.current.find((negociacao) => negociacao.id === id);
    if (!atual || atual.etapa === etapa) {
      return;
    }

    setErro(null);
    aplicarEtapaLocal(id, etapa, new Date().toISOString());

    const anterior = filasRef.current.get(id) ?? Promise.resolve();
    const tarefa = anterior
      .catch(() => undefined)
      .then(async () => {
        try {
          const resposta = await fetch(`/api/negociacoes/${id}/etapa`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ etapa }),
          });
          if (!resposta.ok) {
            const corpo = (await resposta.json()) as { error?: { message?: string } };
            throw new Error(corpo.error?.message ?? "Não foi possível atualizar a etapa.");
          }
          etapasConfirmadasRef.current.set(id, {
            etapa,
            atualizado_em: new Date().toISOString(),
          });
        } catch (error) {
          const confirmada = etapasConfirmadasRef.current.get(id);
          const visivel = negociacoesRef.current.find((negociacao) => negociacao.id === id);
          if (confirmada && visivel?.etapa === etapa) {
            aplicarEtapaLocal(id, confirmada.etapa, confirmada.atualizado_em);
          }
          setErro(error instanceof Error ? error.message : "Não foi possível atualizar a etapa.");
        }
      });

    filasRef.current.set(id, tarefa);
  }

  return (
    <div className="space-y-3">
      {erro ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {erro}
        </p>
      ) : null}
      {negociacoes.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-zinc-900">Nenhuma negociação no funil.</p>
          <p className="mt-1 text-sm text-zinc-600">
            Gere uma cotação para criar o primeiro lead.
          </p>
        </div>
      ) : null}
      <div
        className="flex flex-wrap gap-2 xl:hidden"
        role="tablist"
        aria-label="Etapas do funil"
      >
        {ETAPAS_FUNIL.map((etapa) => {
          const quantidade = negociacoes.filter((item) => item.etapa === etapa).length;
          const ativa = etapaVisivel === etapa;
          return (
            <button
              key={etapa}
              type="button"
              role="tab"
              aria-selected={ativa}
              onClick={() => setEtapaVisivel(etapa)}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${
                ativa
                  ? "bg-[#0b6fd6] text-white"
                  : "bg-white text-zinc-700 shadow-sm"
              }`}
            >
              {NOMES_ETAPAS[etapa]}
              <span className={ativa ? "text-blue-100" : "text-zinc-500"}>{quantidade}</span>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-5">
        {ETAPAS_FUNIL.map((etapa) => {
            const itens = negociacoes.filter((item) => item.etapa === etapa);
            const recebendoCartao = etapaSobrevoada === etapa;
            return (
              <section
                key={etapa}
                role="tabpanel"
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setEtapaSobrevoada((atual) => (atual === etapa ? atual : etapa));
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const id = event.dataTransfer.getData("text/plain");
                  setArrastandoId(null);
                  setEtapaSobrevoada(null);
                  if (id) {
                    alterarEtapa(id, etapa);
                  }
                }}
                className={`min-h-52 rounded-3xl border border-dotted p-3 transition-colors ${
                  etapa === etapaVisivel ? "" : "max-xl:hidden"
                } ${
                  recebendoCartao
                    ? "border-blue-500 bg-blue-100 ring-2 ring-inset ring-[#0b6fd6]/40"
                    : "border-blue-200 bg-blue-50"
                }`}
              >
                <header className="mb-3 flex items-center justify-between px-1">
                  <h2 className="font-semibold text-zinc-950">{NOMES_ETAPAS[etapa]}</h2>
                  <span className="rounded-full bg-white px-2 py-0.5 text-sm font-medium text-zinc-600">
                    {itens.length}
                  </span>
                </header>
                <ul className="space-y-3">
                  {itens.map((item) => {
                    const nomeCliente = item.cliente?.nome ?? "Cliente";
                    const status = statusCartao(item);
                    return (
                      <li
                        key={item.id}
                        draggable
                        onDragStart={(event) => {
                          if (
                            event.target instanceof HTMLElement &&
                            event.target.closest("a, button, select, input")
                          ) {
                            event.preventDefault();
                            return;
                          }
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", item.id);
                          setArrastandoId(item.id);
                        }}
                        onDragEnd={() => {
                          setArrastandoId(null);
                          setEtapaSobrevoada(null);
                        }}
                        className={`space-y-2 rounded-2xl border bg-white p-3 shadow-sm transition-opacity ${BORDAS_ETAPA[etapa]} ${
                          arrastandoId === item.id
                            ? "cursor-grabbing opacity-50"
                            : "cursor-grab"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-800"
                          >
                            {iniciaisCliente(nomeCliente)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="truncate text-sm font-semibold leading-5 text-zinc-950">
                                {nomeCliente}
                              </p>
                              {item.cotacao_numero ? (
                                <span className="shrink-0 text-sm text-zinc-500">
                                  #{item.cotacao_numero}
                                </span>
                              ) : null}
                            </div>
                            {item.valor_fipe_centavos !== null ? (
                              <p className="mt-1 text-base font-semibold leading-5 text-zinc-900">
                                {formatarReais(item.valor_fipe_centavos)}
                                <span className="ml-1 text-sm font-normal text-zinc-500">FIPE</span>
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm leading-5 text-zinc-800">
                            {[item.marca, item.modelo].filter(Boolean).join(" ") ||
                              "Veículo sem identificação"}
                            {item.ano_modelo ? ` (${item.ano_modelo})` : ""}
                          </p>
                          {item.placa ? (
                            <p className="mt-1 text-sm font-medium text-zinc-700">
                              Placa <strong>{item.placa}</strong>
                            </p>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`w-fit shrink-0 whitespace-nowrap rounded-full px-2 py-1 text-sm font-medium ${status.classes}`}
                          >
                            {status.texto}
                          </span>
                          <span className="shrink-0 text-sm text-zinc-500">
                            Atualizada {dataAtualizacao(item.atualizado_em)}
                          </span>
                        </div>
                        {item.cotacao_id || item.rascunho_id ? (
                          <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-zinc-100 pt-2 text-sm font-semibold">
                            {item.cotacao_id ? (
                              <Link
                                href={`/cotacoes/${item.cotacao_id}`}
                                className="text-[#0b6fd6] hover:underline"
                              >
                                Abrir cotação
                              </Link>
                            ) : null}
                            {item.rascunho_id ? (
                              <Link
                                href={`/negociacoes/rascunho/${item.rascunho_id}`}
                                className="text-[#0b6fd6] hover:underline"
                              >
                                {item.aguardando_plano
                                  ? "Retomar seleção do plano"
                                  : "Continuar rascunho"}
                              </Link>
                            ) : null}
                          </div>
                        ) : null}
                        <div className="flex items-center justify-between gap-2 border-t border-zinc-100 pt-2">
                          <span className="text-sm text-zinc-500">Etapa</span>
                          <select
                            aria-label={`Etapa da negociação de ${nomeCliente}`}
                            value={etapa}
                            onChange={(event) =>
                              alterarEtapa(item.id, event.target.value as EtapaFunil)
                            }
                            className="min-w-0 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm"
                          >
                            {ETAPAS_FUNIL.map((opcao) => (
                              <option key={opcao} value={opcao}>
                                {NOMES_ETAPAS[opcao]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {itens.length === 0 ? (
                  <p className="rounded-2xl border border-dotted border-blue-300 bg-white/70 p-4 text-center text-sm text-zinc-600">
                    Nenhuma negociação
                  </p>
                ) : null}
              </section>
            );
          })}
      </div>
    </div>
  );
}
