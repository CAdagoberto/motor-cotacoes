"use client";

import { useState } from "react";
import Link from "next/link";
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

const CLASSES_ETAPA: Record<EtapaFunil, string> = {
  novo_lead: "border-sky-400 bg-sky-100",
  cotacao: "border-blue-400 bg-blue-100",
  em_negociacao: "border-amber-400 bg-amber-100",
  venda: "border-emerald-400 bg-emerald-100",
  perdida: "border-rose-300 bg-rose-100",
};

export function QuadroFunilNegociacoes({
  negociacoes: iniciais,
}: {
  negociacoes: NegociacaoFunil[];
}) {
  const [negociacoes, setNegociacoes] = useState(iniciais);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [arrastandoId, setArrastandoId] = useState<string | null>(null);
  const [etapaSobrevoada, setEtapaSobrevoada] = useState<EtapaFunil | null>(null);

  async function alterarEtapa(id: string, etapa: EtapaFunil) {
    const atual = negociacoes.find((negociacao) => negociacao.id === id);
    if (!atual || atual.etapa === etapa || salvandoId === id) {
      return;
    }

    setSalvandoId(id);
    setErro(null);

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

      setNegociacoes((atuais) =>
        atuais.map((negociacao) =>
          negociacao.id === id
            ? { ...negociacao, etapa, atualizado_em: new Date().toISOString() }
            : negociacao,
        ),
      );
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível atualizar a etapa.");
    } finally {
      setSalvandoId(null);
    }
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
      {negociacoes.length > 0 ? (
        <p className="text-xs text-zinc-600">
          Arraste os cartões entre as etapas ou altere pelo seletor em cada cartão.
        </p>
      ) : null}
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[1200px] grid-cols-5 gap-3">
          {ETAPAS_FUNIL.map((etapa) => {
            const itens = negociacoes.filter((item) => item.etapa === etapa);
            const recebendoCartao = etapaSobrevoada === etapa;
            return (
              <section
                key={etapa}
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
                    void alterarEtapa(id, etapa);
                  }
                }}
                className={`min-h-52 rounded-3xl p-3 transition-colors ${
                  recebendoCartao
                    ? "bg-blue-100 ring-2 ring-inset ring-[#0b6fd6]/40"
                    : "bg-zinc-100/70"
                }`}
              >
                <header className="mb-3 flex items-center justify-between px-1">
                  <h2 className="font-semibold text-zinc-950">{NOMES_ETAPAS[etapa]}</h2>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-zinc-600">
                    {itens.length}
                  </span>
                </header>
                <ul className="space-y-3">
                  {itens.map((item) => (
                    <li
                      key={item.id}
                      draggable={salvandoId !== item.id}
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
                      className={`space-y-2 rounded-2xl border-2 p-3 shadow-sm transition-opacity ${
                        arrastandoId === item.id ? "cursor-grabbing opacity-50" : "cursor-grab"
                      } ${CLASSES_ETAPA[etapa]}`}
                    >
                      <div>
                        <p className="text-base font-semibold leading-5 text-zinc-950">
                          {item.cliente?.nome ?? "Cliente"}
                        </p>
                        <p className="mt-1 text-sm leading-5 text-zinc-800">
                          {[item.marca, item.modelo].filter(Boolean).join(" ") ||
                            "Veículo sem identificação"}
                        </p>
                        {item.placa || item.ano_modelo ? (
                          <p className="mt-1 text-xs font-medium text-zinc-700">
                            {item.placa ? (
                              <>
                                Placa <strong>{item.placa}</strong>
                              </>
                            ) : null}
                            {item.placa && item.ano_modelo ? " · " : ""}
                            {item.ano_modelo ? `Ano-modelo ${item.ano_modelo}` : ""}
                          </p>
                        ) : null}
                        {item.cotacao_id || item.rascunho_id ? (
                          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs font-semibold">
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
                      </div>
                      <label className="block text-xs font-semibold text-zinc-700">
                        Etapa
                        <select
                          value={etapa}
                          disabled={salvandoId === item.id}
                          onChange={(event) =>
                            void alterarEtapa(item.id, event.target.value as EtapaFunil)
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-400 bg-white px-2 py-1.5 text-sm"
                        >
                          {ETAPAS_FUNIL.map((opcao) => (
                            <option key={opcao} value={opcao}>
                              {NOMES_ETAPAS[opcao]}
                            </option>
                          ))}
                        </select>
                      </label>
                    </li>
                  ))}
                </ul>
                {itens.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-zinc-300 p-4 text-center text-xs text-zinc-500">
                    Nenhuma negociação
                  </p>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
