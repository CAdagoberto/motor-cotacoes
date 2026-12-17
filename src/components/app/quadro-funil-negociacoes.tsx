"use client";

import { useState } from "react";
import Link from "next/link";
import { formatarDataHora, formatarReais } from "@/lib/format";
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
  novo_lead: "border-sky-200 bg-sky-50",
  cotacao: "border-blue-200 bg-blue-50",
  em_negociacao: "border-amber-200 bg-amber-50",
  venda: "border-emerald-200 bg-emerald-50",
  perdida: "border-zinc-200 bg-zinc-50",
};

export function QuadroFunilNegociacoes({
  negociacoes: iniciais,
}: {
  negociacoes: NegociacaoFunil[];
}) {
  const [negociacoes, setNegociacoes] = useState(iniciais);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function alterarEtapa(id: string, etapa: EtapaFunil) {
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
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[1200px] grid-cols-5 gap-3">
          {ETAPAS_FUNIL.map((etapa) => {
            const itens = negociacoes.filter((item) => item.etapa === etapa);
            return (
              <section key={etapa} className="min-h-52 rounded-3xl bg-zinc-100/70 p-3">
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
                      className={`space-y-3 rounded-2xl border p-3 shadow-sm ${CLASSES_ETAPA[etapa]}`}
                    >
                      <div>
                        <p className="font-semibold text-zinc-950">
                          {item.cliente?.nome ?? "Cliente"}
                        </p>
                        <p className="mt-1 text-xs text-zinc-700">
                          {item.placa ? `${item.placa} · ` : ""}
                          {[item.marca, item.modelo].filter(Boolean).join(" ") ||
                            "Veículo sem identificação"}
                          {item.ano_modelo ? ` · ${item.ano_modelo}` : ""}
                        </p>
                        {item.valor_fipe_centavos !== null ? (
                          <p className="mt-1 text-xs text-zinc-700">
                            FIPE {formatarReais(item.valor_fipe_centavos)}
                          </p>
                        ) : null}
                        {item.cliente?.celular ? (
                          <p className="mt-2 text-xs text-zinc-600">{item.cliente.celular}</p>
                        ) : null}
                        {item.cotacao_id ? (
                          <Link
                            href={`/cotacoes/${item.cotacao_id}`}
                            className="mt-2 inline-block text-xs font-semibold text-[#0b6fd6] hover:underline"
                          >
                            Abrir cotação
                          </Link>
                        ) : null}
                        <p className="mt-2 text-[11px] text-zinc-500">
                          Atualizada {formatarDataHora(item.atualizado_em)}
                        </p>
                      </div>
                      <label className="block text-xs font-medium text-zinc-700">
                        Etapa
                        <select
                          value={etapa}
                          disabled={salvandoId === item.id}
                          onChange={(event) =>
                            void alterarEtapa(item.id, event.target.value as EtapaFunil)
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs"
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
