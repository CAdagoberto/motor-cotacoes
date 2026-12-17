"use client";

import { useState } from "react";

export function AcoesPropostaPublica({ href }: { href: string }) {
  const [mensagem, setMensagem] = useState("");

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).toString());
      setMensagem("Link copiado.");
    } catch {
      setMensagem("Não foi possível copiar automaticamente. Copie o endereço exibido.");
    }
  }

  function compartilharWhatsApp() {
    const url = new URL(href, window.location.origin).toString();
    const mensagemWhatsApp = `Confira sua proposta da Virelo Seguros: ${url}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(mensagemWhatsApp)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="sr-only">Link público da proposta</span>
        <input
          readOnly
          value={href}
          onFocus={(event) => event.currentTarget.select()}
          className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600 outline-none focus:border-[#0b6fd6]"
        />
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={copiarLink}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50"
        >
          Copiar link público
        </button>
        <button
          type="button"
          onClick={compartilharWhatsApp}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"
        >
          Compartilhar no WhatsApp
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50"
        >
          Imprimir / salvar PDF
        </button>
      </div>
      <p aria-live="polite" className="min-h-5 text-xs text-zinc-500">
        {mensagem}
      </p>
    </div>
  );
}
