"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";

export function BuscaCotacao() {
  const router = useRouter();
  const [numero, setNumero] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valor = Number(numero);
    if (!Number.isInteger(valor) || valor <= 0) {
      return;
    }
    router.push(`/cotacoes/numero/${valor}`);
  }

  return (
    <form onSubmit={onSubmit} className="relative w-full max-w-md">
      <FontAwesomeIcon
        icon={faMagnifyingGlass}
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
      />
      <input
        value={numero}
        onChange={(event) => setNumero(event.target.value)}
        inputMode="numeric"
        placeholder="Buscar cotação pelo número"
        className="w-full rounded-full border border-zinc-200 bg-white py-2 pr-4 pl-10 text-sm outline-none focus:border-[#0b6fd6]"
      />
    </form>
  );
}
