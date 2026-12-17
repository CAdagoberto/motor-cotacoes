"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
      <section className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
        <h2 className="text-lg font-semibold text-zinc-950">Nenhum rascunho salvo</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Salve uma negociação durante o preenchimento para retomá-la mais tarde.
        </p>
        <Link
          href="/negociacoes/nova"
          className="mt-5 inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Criar negociação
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
      <ul className="space-y-3">
        {rascunhos.map((rascunho) => (
          <li
            key={rascunho.id}
            className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <h2 className="truncate font-semibold text-zinc-950">
                {resumoVeiculo(rascunho)}
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                {rascunho.dados.uf} ·{" "}
                {rascunho.dados.etapa === "planos" ? "Comparação de planos" : "Dados do veículo"}
                {rascunho.dados.planoSelecionado
                  ? ` · Plano: ${rascunho.dados.planoSelecionado}`
                  : ""}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Atualizado em {new Date(rascunho.atualizadoEm).toLocaleString("pt-BR")}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href={`/negociacoes/rascunho/${encodeURIComponent(rascunho.id)}`}
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Retomar
              </Link>
              <button
                type="button"
                onClick={() => void removerRascunho(rascunho.id)}
                disabled={removendoId !== null}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {removendoId === rascunho.id ? "Excluindo..." : "Excluir"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
