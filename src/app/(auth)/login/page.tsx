"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { FundoLogosVirelo } from "@/components/brand/fundo-logos-virelo";
import { MarcaVirelo } from "@/components/brand/marca-virelo";
import { MARCA } from "@/config/brand";

export default function LoginPage() {
  const router = useRouter();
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
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErro("Não foi possível entrar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-1 flex-col bg-white md:flex-row">
      <section className="relative flex min-h-[280px] flex-col overflow-hidden bg-[linear-gradient(160deg,#0847a8_0%,#0b6fd6_48%,#2eb4ea_100%)] px-8 py-8 text-white md:min-h-screen md:w-[52%] md:px-14 md:py-12">
        <FundoLogosVirelo />
        <div className="relative z-10 flex flex-1 items-center">
          <div className="max-w-xl">
            <h1 className="text-[clamp(3.25rem,7vw,7.5rem)] leading-[0.95] tracking-tight">
              <span className="block font-light whitespace-nowrap">Olá,</span>
              <span className="block font-bold whitespace-nowrap">bem-vindo!</span>
            </h1>
            <p className="mt-6 max-w-md text-sm leading-6 text-white/85 md:text-base">
              Entre para emitir a cotação, gravar a proposta e acompanhar a negociação da{" "}
              {MARCA.nome}.
            </p>
          </div>
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center px-6 py-12 md:px-12">
        <div className="flex w-full max-w-sm flex-col items-center gap-8">
          <MarcaVirelo empilhada />
          <form className="flex w-full flex-col gap-4" onSubmit={onSubmit}>
            <label className="group relative flex flex-col overflow-hidden rounded-md border border-zinc-300 bg-white before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-[#0b6fd6] before:opacity-0 focus-within:border-[#0b6fd6] focus-within:before:opacity-100">
              <span className="px-4 pt-2 text-xs font-medium text-zinc-500 group-focus-within:text-[#0b6fd6]">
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
              <span className="px-4 pt-2 text-xs font-medium text-zinc-500 group-focus-within:text-[#0b6fd6]">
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
              className="mt-2 rounded-md bg-[#0b6fd6] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              type="submit"
              disabled={enviando}
            >
              {enviando ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
