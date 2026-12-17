"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRotateRight,
  faCarSide,
  faClock,
  faFileLines,
  faLocationDot,
  faPlus,
  faTrashCan,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import type { NegociacaoRascunho } from "@/modules/negociacoes";

type RespostaRascunhos = {
  rascunhos?: NegociacaoRascunho[];
  error?: { message?: string };
};

function resumoVeiculo(rascunho: NegociacaoRascunho): string {
  const { marca, modelo, ano, tipo } = rascunho.dados;
  const veiculo = [marca, modelo, ano].filter(Boolean).join(" ");
  const nomeTipo = tipo === "carro" ? "Carro" : tipo === "moto" ? "Moto" : "Caminhão";
  return veiculo ? `${nomeTipo} · ${veiculo}` : `${nomeTipo} · Veículo não definido`;
}

function statusRascunho(rascunho: NegociacaoRascunho): string {
  if (rascunho.dados.etapa === "planos") {
    return rascunho.dados.planoSelecionado
      ? "Rascunho · plano selecionado"
      : "Rascunho · aguardando plano";
  }
  return "Rascunho · dados do veículo";
}

function dataAtualizacao(valor: string): string {
  const data = new Date(valor);
  return Number.isNaN(data.getTime())
    ? "Data não disponível"
    : data.toLocaleString("pt-BR");
}

export function ListaRascunhosNegociacao() {
  const [rascunhos, setRascunhos] = useState<NegociacaoRascunho[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [removendoId, setRemovendoId] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function consultarRascunhos() {
      try {
        const resposta = await fetch("/api/negociacoes/rascunho");
        const corpo = (await resposta.json()) as RespostaRascunhos;
        if (!resposta.ok) {
          throw new Error(corpo.error?.message ?? "Não foi possível carregar os rascunhos.");
        }
        if (ativo) {
          setRascunhos(corpo.rascunhos ?? []);
        }
      } catch (erroConsulta: unknown) {
        if (ativo) {
          setErro(
            erroConsulta instanceof Error
              ? erroConsulta.message
              : "Não foi possível carregar os rascunhos.",
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void consultarRascunhos();
    return () => {
      ativo = false;
    };
  }, [tentativa]);

  function tentarCarregarRascunhos() {
    setCarregando(true);
    setErro(null);
    setTentativa((atual) => atual + 1);
  }

  async function removerRascunho(id: string) {
    if (!window.confirm("Deseja excluir este rascunho? Esta ação não pode ser desfeita.")) {
      return;
    }

    setRemovendoId(id);
    setErro(null);
    try {
      const resposta = await fetch(
        `/api/negociacoes/rascunho?id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      if (!resposta.ok) {
        const corpo = (await resposta.json()) as { error?: { message?: string } };
        throw new Error(corpo.error?.message ?? "Não foi possível excluir o rascunho.");
      }
      setRascunhos((atuais) => atuais.filter((rascunho) => rascunho.id !== id));
    } catch (erroRemocao: unknown) {
      setErro(
        erroRemocao instanceof Error
          ? erroRemocao.message
          : "Não foi possível excluir o rascunho.",
      );
    } finally {
      setRemovendoId(null);
    }
  }

  if (carregando) {
    return (
      <div role="status" aria-busy="true" className="space-y-3">
        <div className="h-28 animate-pulse rounded-2xl bg-zinc-100" />
        <div className="h-28 animate-pulse rounded-2xl bg-zinc-100" />
        <span className="sr-only">Carregando os rascunhos salvos...</span>
      </div>
    );
  }

  if (erro && rascunhos.length === 0) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <p role="alert" className="text-sm text-amber-950">
          {erro}
        </p>
        <button
          type="button"
          onClick={tentarCarregarRascunhos}
          className="mt-3 rounded-lg border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100"
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  if (rascunhos.length === 0) {
    return (
      <section className="rounded-3xl border border-dashed border-zinc-300 bg-white p-8 text-center shadow-sm">
        <FontAwesomeIcon
          icon={faFileLines}
          className="text-2xl text-zinc-400"
          aria-hidden="true"
        />
        <h2 className="mt-3 text-lg font-semibold text-zinc-950">Nenhum rascunho salvo</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Salve uma negociação durante o preenchimento para retomá-la mais tarde.
        </p>
        <Link
          href="/negociacoes/nova"
          className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
          Nova negociação
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-3">
      {erro ? (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          {erro}
        </p>
      ) : null}
      <section className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
        <header className="flex items-center gap-3 p-5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-[#0b6fd6]">
            <FontAwesomeIcon icon={faFileLines} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-zinc-950">Rascunhos salvos</h2>
            <p className="mt-1 text-sm text-zinc-500">
              {rascunhos.length} {rascunhos.length === 1 ? "rascunho" : "rascunhos"} para retomar
            </p>
          </div>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-500">
              <tr>
                <th className="px-5 py-3 font-medium">Cliente</th>
                <th className="px-5 py-3 font-medium">Veículo</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Atualizado</th>
                <th className="px-5 py-3 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {rascunhos.map((rascunho) => (
                <tr key={rascunho.id} className="border-t border-zinc-100">
                  <td className="px-5 py-3 font-medium text-zinc-900">
                    <span className="flex items-center gap-2">
                      <FontAwesomeIcon
                        icon={faUser}
                        className="text-zinc-400"
                        aria-hidden="true"
                      />
                      {rascunho.dados.clienteNome || "Cliente não informado"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-700">
                    <span className="flex items-center gap-2">
                      <FontAwesomeIcon
                        icon={faCarSide}
                        className="text-zinc-400"
                        aria-hidden="true"
                      />
                      {resumoVeiculo(rascunho)}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-700">
                    <span className="flex items-center gap-2">
                      <FontAwesomeIcon
                        icon={faLocationDot}
                        className="text-zinc-400"
                        aria-hidden="true"
                      />
                      {rascunho.dados.uf || "Não informado"}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-50 px-2.5 py-1 text-sm font-medium text-blue-800">
                      <FontAwesomeIcon icon={faFileLines} aria-hidden="true" />
                      {statusRascunho(rascunho)}
                    </span>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-zinc-600">
                    <span className="flex items-center gap-2">
                      <FontAwesomeIcon
                        icon={faClock}
                        className="text-zinc-400"
                        aria-hidden="true"
                      />
                      {dataAtualizacao(rascunho.atualizadoEm)}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/negociacoes/rascunho/${encodeURIComponent(rascunho.id)}`}
                        className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-[#0b6fd6] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                      >
                        <FontAwesomeIcon icon={faArrowRotateRight} aria-hidden="true" />
                        Retomar
                      </Link>
                      <button
                        type="button"
                        onClick={() => void removerRascunho(rascunho.id)}
                        disabled={removendoId !== null}
                        aria-label={
                          removendoId === rascunho.id
                            ? "Excluindo rascunho"
                            : "Excluir rascunho"
                        }
                        className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <FontAwesomeIcon icon={faTrashCan} aria-hidden="true" />
                        {removendoId === rascunho.id ? "Excluindo..." : "Excluir"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
