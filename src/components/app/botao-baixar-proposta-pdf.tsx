"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilePdf } from "@fortawesome/free-solid-svg-icons";

export function BotaoBaixarPropostaPdf({
  nomeVeiculo,
  dataEmissao,
}: {
  nomeVeiculo: string;
  dataEmissao: string;
}) {
  function imprimirProposta() {
    const tituloOriginal = document.title;
    document.title = `Proposta - ${nomeVeiculo} - ${dataEmissao}`;

    window.addEventListener(
      "afterprint",
      () => {
        document.title = tituloOriginal;
      },
      { once: true },
    );

    window.print();
  }

  return (
    <button
      type="button"
      onClick={imprimirProposta}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#095db5] print:hidden"
    >
      <FontAwesomeIcon icon={faFilePdf} aria-hidden="true" />
      Baixar PDF
    </button>
  );
}
