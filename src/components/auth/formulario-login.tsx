"use client";

import { FormEvent, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightToBracket, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { FundoLogosVirelo } from "@/components/brand/fundo-logos-virelo";
import { MarcaVirelo } from "@/components/brand/marca-virelo";
import { MARCA } from "@/config/brand";

export function FormularioLogin({
  destino,
  entradaSimulacao,
}: {
  destino: string;
  entradaSimulacao: boolean;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnviando(true);
    setErro(null);

    try {
      const resposta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const corpo = (await resposta.json()) as { error?: { message?: string } };

      if (!resposta.ok) {
        setErro(corpo.error?.message ?? "Não foi possível entrar.");
        setEnviando(false);
        return;
      }

      window.location.assign(destino);
      return;
    } catch {
      setErro("Não foi possível entrar.");
      setEnviando(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-1 flex-col bg-white md:flex-row">
      <section className="relative hidden min-h-screen flex-col overflow-hidden bg-[linear-gradient(160deg,#0847a8_0%,#0b6fd6_48%,#2eb4ea_100%)] px-14 py-12 text-white md:flex md:w-[52%]">
        <FundoLogosVirelo />
        <div className="relative z-10 flex flex-1 items-center">
          <div className="max-w-xl">
            <h1 className="text-[clamp(3.25rem,7vw,7.5rem)] leading-[0.95] tracking-tight">
              <span className="block font-light whitespace-nowrap">Olá,</span>
              <span className="block font-bold whitespace-nowrap">bem-vindo!</span>
            </h1>
            <p className="mt-6 max-w-md text-sm leading-6 text-white/85 md:text-base">
              {entradaSimulacao
                ? "Identifique-se com e-mail e senha para abrir a negociação e realizar a simulação."
                : `Entre para começar uma simulação. Vendedor e administrador cotam, gravam a proposta e acompanham a negociação da ${MARCA.nome}.`}
            </p>
          </div>
        </div>
      </section>

      <section className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden px-6 py-12 md:min-h-0 md:px-12">
        <div className="absolute inset-0 md:hidden">
          <FundoLogosVirelo densidade="pouca" tom="azul" />
        </div>
        <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-8">
          <MarcaVirelo empilhada />
          {entradaSimulacao ? (
            <p className="text-center text-sm leading-6 text-zinc-600">
              Entre com e-mail e senha para identificar-se e realizar a simulação.
            </p>
          ) : null}
          <form className="flex w-full flex-col gap-4" onSubmit={onSubmit}>
            <label className="group relative flex flex-col overflow-hidden rounded-md border border-zinc-300 bg-white before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-[#0b6fd6] before:opacity-0 focus-within:border-[#0b6fd6] focus-within:before:opacity-100">
              <span className="px-4 pt-2 text-sm font-medium text-zinc-500 group-focus-within:text-[#0b6fd6]">
                E-mail
              </span>
              <input
                className="border-0 bg-transparent px-4 pb-2 text-base text-zinc-900 outline-none"
                type="email"
                autoComplete="username"
                placeholder="seu e-mail"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="group relative flex flex-col overflow-hidden rounded-md border border-zinc-300 bg-white before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-[#0b6fd6] before:opacity-0 focus-within:border-[#0b6fd6] focus-within:before:opacity-100">
              <span className="px-4 pt-2 text-sm font-medium text-zinc-500 group-focus-within:text-[#0b6fd6]">
                Senha
              </span>
              <input
                className="border-0 bg-transparent px-4 pb-2 text-base text-zinc-900 outline-none"
                type="password"
                autoComplete="current-password"
                placeholder="Digite sua senha"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            {erro ? <p className="text-sm text-red-700">{erro}</p> : null}
            <button
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-md bg-[#0b6fd6] px-4 py-3 text-lg font-semibold text-white disabled:opacity-60"
              type="submit"
              disabled={enviando}
            >
              <FontAwesomeIcon
                icon={enviando ? faSpinner : faRightToBracket}
                spin={enviando}
                className="h-4 w-4"
              />
              {enviando ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
