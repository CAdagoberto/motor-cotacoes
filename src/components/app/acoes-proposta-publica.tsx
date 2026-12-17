"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowUpRightFromSquare,
  faCopy,
  faPrint,
} from "@fortawesome/free-solid-svg-icons";
import {
  caminhoPropostaPublica,
  urlCompletaPropostaPublica,
} from "@/lib/url-proposta-publica";

export function AcoesPropostaPublica({ href }: { href: string }) {
  const [mensagem, setMensagem] = useState("");
  const urlCompleta = urlCompletaPropostaPublica(href);
  const caminhoLocal = caminhoPropostaPublica(href);

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(urlCompleta);
      setMensagem("Link copiado.");
      return;
    } catch {
      const campo = document.createElement("textarea");
      campo.value = urlCompleta;
      campo.setAttribute("readonly", "");
      campo.style.position = "fixed";
      campo.style.left = "-9999px";
      document.body.appendChild(campo);
      campo.select();
      const copiou = document.execCommand("copy");
      document.body.removeChild(campo);
      setMensagem(
        copiou
          ? "Link copiado."
          : "Não foi possível copiar automaticamente. Copie o endereço exibido.",
      );
    }
  }

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="sr-only">Link público da proposta</span>
        <input
          readOnly
          value={urlCompleta}
          onFocus={(event) => event.currentTarget.select()}
          className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600 outline-none focus:border-[#0b6fd6]"
        />
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={copiarLink}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <FontAwesomeIcon icon={faCopy} aria-hidden="true" />
          Copiar link público
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50"
        >
          <FontAwesomeIcon icon={faPrint} aria-hidden="true" />
          Imprimir / salvar PDF
        </button>
        <a
          href={caminhoLocal}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50"
        >
          <FontAwesomeIcon icon={faArrowUpRightFromSquare} aria-hidden="true" />
          Visualizar proposta pública
        </a>
      </div>
      <p aria-live="polite" className="min-h-5 text-sm text-zinc-500">
        {mensagem}
      </p>
    </div>
  );
}
