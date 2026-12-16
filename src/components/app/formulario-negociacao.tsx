"use client";

import { ChangeEvent, FormEvent, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { formatarReais, formatarReaisDigitando, reaisParaCentavos } from "@/lib/format";
import type { CotacaoResult } from "@/modules/cotacoes/models/types/cotacao";

type BaseOpcao = {
  id: string;
  nome: string;
};

type FormularioNegociacaoProps = {
  bases: BaseOpcao[];
  ufs: string[];
  dataPadrao: string;
};

function posicaoCursorReais(formatado: string, significativosAntes: number): number {
  if (significativosAntes <= 0) {
    return 0;
  }

  let vistos = 0;
  for (let indice = 0; indice < formatado.length; indice += 1) {
    if (formatado[indice] !== ".") {
      vistos += 1;
    }
    if (vistos >= significativosAntes) {
      return indice + 1;
    }
  }

  return formatado.length;
}

export function FormularioNegociacao({ bases, ufs, dataPadrao }: FormularioNegociacaoProps) {
  const [data, setData] = useState(dataPadrao);
  const [base, setBase] = useState(bases[0]?.id ?? "");
  const [uf, setUf] = useState(ufs[0] ?? "");
  const [tipo, setTipo] = useState("carro");
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [ano, setAno] = useState("");
  const [valor, setValor] = useState("");
  const valorRef = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<CotacaoResult | null>(null);
  const [registroId, setRegistroId] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const payload = useMemo(() => {
    const valorFipe = reaisParaCentavos(valor);
    const anoModelo = ano.trim() ? Number(ano) : undefined;
    return {
      data,
      base,
      uf,
      tipo,
      marca,
      modelo,
      ano_modelo: anoModelo,
      valor_fipe_centavos: valorFipe,
    };
  }, [ano, base, data, marca, modelo, tipo, uf, valor]);

  function aoDigitarValor(event: ChangeEvent<HTMLInputElement>) {
    const bruto = event.target.value;
    const caret = event.target.selectionStart ?? bruto.length;
    const significativosAntes = bruto.slice(0, caret).replace(/[^\d,]/g, "").length;
    const formatado = formatarReaisDigitando(bruto);
    setValor(formatado);

    requestAnimationFrame(() => {
      const campo = valorRef.current;
      if (!campo) {
        return;
      }
      const posicao = posicaoCursorReais(formatado, significativosAntes);
      campo.setSelectionRange(posicao, posicao);
    });
  }

  async function cotar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setRegistroId(null);

    if (payload.valor_fipe_centavos === null) {
      setErro("Informe o valor FIPE em reais.");
      return;
    }

    setEnviando(true);
    try {
      const resposta = await fetch("/api/cotacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const corpo = (await resposta.json()) as CotacaoResult & { error?: { message?: string } };
      if (!resposta.ok && "error" in corpo && corpo.error?.message) {
        setErro(corpo.error.message);
        setResultado(null);
        return;
      }
      setResultado(corpo);
    } catch {
      setErro("Não foi possível cotar agora.");
    } finally {
      setEnviando(false);
    }
  }

  async function confirmar() {
    if (payload.valor_fipe_centavos === null) {
      setErro("Informe o valor FIPE em reais.");
      return;
    }

    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch("/api/cotacoes/confirmar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify(payload),
      });
      const corpo = (await resposta.json()) as {
        registro?: { id: string; numero: number } | null;
        error?: { message?: string };
      };
      if (!resposta.ok || !corpo.registro) {
        setErro(corpo.error?.message ?? "A cotação não foi gravada.");
        return;
      }
      setRegistroId(corpo.registro.id);
    } catch {
      setErro("A cotação não foi gravada.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <form onSubmit={cotar} className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
        <label className="block text-sm">
          Data
          <input
            type="date"
            value={data}
            onChange={(event) => setData(event.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2"
            required
          />
        </label>
        <label className="block text-sm">
          Base
          <select
            value={base}
            onChange={(event) => setBase(event.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2"
            required
          >
            {bases.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Estado de circulação
          <select
            value={uf}
            onChange={(event) => setUf(event.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2"
            required
          >
            {ufs.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Tipo
          <select
            value={tipo}
            onChange={(event) => setTipo(event.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2"
          >
            <option value="carro">Carro</option>
            <option value="moto">Moto</option>
            <option value="caminhao">Caminhão</option>
          </select>
        </label>
        <label className="block text-sm">
          Marca
          <input
            value={marca}
            onChange={(event) => setMarca(event.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2"
            required
          />
        </label>
        <label className="block text-sm">
          Modelo
          <input
            value={modelo}
            onChange={(event) => setModelo(event.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2"
            required
          />
        </label>
        <label className="block text-sm">
          Ano do modelo
          <input
            value={ano}
            onChange={(event) => setAno(event.target.value)}
            inputMode="numeric"
            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Valor FIPE (R$)
          <input
            ref={valorRef}
            value={valor}
            onChange={aoDigitarValor}
            inputMode="decimal"
            placeholder="45.000,00"
            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2"
            required
          />
        </label>
        {erro ? <p className="text-sm text-red-700">{erro}</p> : null}
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-xl bg-[#0b6fd6] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {enviando ? "Cotando..." : "Cotar planos"}
        </button>
      </form>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-950">Planos</h2>
        {!resultado ? (
          <p className="mt-3 text-sm text-zinc-600">
            Preencha o veículo para ver mensalidade, adesão e participação.
          </p>
        ) : null}
        {resultado?.status === "erro" ? (
          <p className="mt-3 text-sm text-red-700">{resultado.mensagem}</p>
        ) : null}
        {resultado?.status === "fora_da_tabela" ? (
          <p className="mt-3 text-sm text-zinc-700">{resultado.mensagem}</p>
        ) : null}
        {resultado?.status === "ok" ? (
          <div className="mt-4 grid gap-3">
            {resultado.dados.planos.map((plano) => (
              <article key={plano.plano} className="rounded-2xl border border-zinc-200 p-4">
                <h3 className="font-semibold text-zinc-950">{plano.nome}</h3>
                <p className="mt-2 text-sm text-zinc-600">
                  Mensalidade {formatarReais(plano.mensalidade_final_centavos)}
                </p>
                <p className="text-sm text-zinc-600">
                  Adesão {formatarReais(plano.adesao_final_centavos)}
                </p>
                <ul className="mt-2 list-disc pl-5 text-xs text-zinc-500">
                  {plano.servicos.map((servico) => (
                    <li key={servico.id}>{servico.texto}</li>
                  ))}
                </ul>
              </article>
            ))}
            <p className="text-sm text-zinc-600">
              Participação {formatarReais(resultado.dados.participacao.valor_centavos)}
            </p>
          </div>
        ) : null}
        {resultado && resultado.status !== "erro" ? (
          <button
            type="button"
            onClick={confirmar}
            disabled={enviando}
            className="mt-4 w-full rounded-xl border border-[#0b6fd6] px-4 py-3 text-sm font-semibold text-[#0b6fd6] disabled:opacity-60"
          >
            Gerar cotação
          </button>
        ) : null}
        {registroId ? (
          <p className="mt-3 text-sm text-zinc-700">
            Cotação gravada.{" "}
            <Link href={`/cotacoes/${registroId}`} className="font-medium text-[#0b6fd6]">
              Abrir no histórico
            </Link>
          </p>
        ) : null}
      </section>
    </div>
  );
}
