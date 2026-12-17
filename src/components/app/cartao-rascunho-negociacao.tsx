"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { NegociacaoRascunho } from "@/modules/negociacoes";

export function CartaoRascunhoNegociacao() {
  const [rascunho, setRascunho] = useState<NegociacaoRascunho | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    async function consultarRascunho() {
      try {
        const resposta = await fetch("/api/negociacoes/rascunho");
        const corpo = (await resposta.json()) as {
          rascunho?: NegociacaoRascunho | null;
          error?: { message?: string };
        };
        if (!resposta.ok) {
          throw new Error(corpo.error?.message ?? "Não foi possível consultar o rascunho.");
        }
        if (ativo) {
          setRascunho(corpo.rascunho ?? null);
        }
      } catch (erroConsulta: unknown) {
        if (ativo) {
          setErro(
            erroConsulta instanceof Error
              ? erroConsulta.message
              : "Não foi possível consultar o rascunho.",
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void consultarRascunho();
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <section className="rounded-3xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950">Rascunho de negociação</h2>
          {carregando ? (
            <p role="status" className="mt-1 text-sm text-zinc-600">
              Verificando se há uma negociação salva...
            </p>
          ) : erro ? (
            <p role="alert" className="mt-1 max-w-2xl text-sm text-amber-900">
              {erro}
            </p>
          ) : rascunho ? (
            <>
              <p className="mt-1 text-sm text-zinc-700">
                {[
                  rascunho.dados.marca,
                  rascunho.dados.modelo,
                  rascunho.dados.ano,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Negociação em andamento"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Atualizado em {new Date(rascunho.atualizadoEm).toLocaleString("pt-BR")}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-zinc-600">Você não tem rascunhos em andamento.</p>
          )}
        </div>
        {!carregando && !erro && rascunho ? (
          <Link
            href="/negociacoes/rascunho"
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Continuar rascunho
          </Link>
        ) : null}
      </div>
    </section>
  );
}
