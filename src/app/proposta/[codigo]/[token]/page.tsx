import type { Metadata } from "next";
import { cache, Suspense } from "react";
import { io } from "next/cache";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PropostaPublica } from "@/components/app/proposta-publica";
import { MARCA } from "@/config/brand";
import { dataComercialHoje } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { SupabaseCotacaoRepository } from "@/modules/cotacoes/repositories/supabase-cotacao.repository";
import {
  analisarCodigoProposta,
  gerarCodigoProposta,
  obterPlanoSelecionadoParaProposta,
  validarTokenProposta,
} from "@/modules/cotacoes/services/proposta-publica";

type PropostaParams = Promise<{ codigo: string; token: string }>;

const buscarProposta = cache(async (codigo: string, token: string) => {
  const identificador = analisarCodigoProposta(codigo);

  if (!identificador || !validarTokenProposta(codigo, token)) {
    return null;
  }

  const repository = new SupabaseCotacaoRepository(createAdminClient());
  const registro = await repository.buscarPorNumero(identificador.numero);

  if (!registro || gerarCodigoProposta(registro) !== codigo) {
    return null;
  }

  const resultado = registro.snapshot.resultado;
  const plano = obterPlanoSelecionadoParaProposta(resultado);
  if (resultado.status !== "ok" || !plano) {
    return null;
  }

  return { registro, plano, dados: resultado.dados };
});

export async function generateMetadata({
  params,
}: {
  params: PropostaParams;
}): Promise<Metadata> {
  await connection();
  const { codigo, token } = await params;
  const proposta = await buscarProposta(codigo, token);
  const entrada = proposta?.registro.snapshot.entrada;
  const nomeVeiculo =
    [entrada?.marca, entrada?.modelo].filter(Boolean).join(" ") || "Veículo";

  return {
    title: `Proposta | ${nomeVeiculo} | ${MARCA.nome}`,
    robots: { index: false, follow: false },
  };
}

export default function PropostaPublicaPage({
  params,
}: {
  params: PropostaParams;
}) {
  return (
    <Suspense fallback={<CarregandoProposta />}>
      <ConteudoProposta params={params} />
    </Suspense>
  );
}

async function ConteudoProposta({
  params,
}: {
  params: PropostaParams;
}) {
  await io();
  const { codigo, token } = await params;
  const proposta = await buscarProposta(codigo, token);
  if (!proposta) notFound();

  return (
    <PropostaPublica
      registro={proposta.registro}
      plano={proposta.plano}
      dados={proposta.dados}
      dataAtual={dataComercialHoje()}
    />
  );
}

function CarregandoProposta() {
  return (
    <main
      role="status"
      aria-busy="true"
      className="min-h-screen bg-[linear-gradient(135deg,#dbeafe_0%,#f1f7ff_34%,#ffffff_78%)] p-6"
    >
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-16 animate-pulse rounded-2xl bg-white/80" />
        <div className="h-48 animate-pulse rounded-3xl bg-white/90" />
        <div className="h-80 animate-pulse rounded-3xl bg-white/90" />
        <span className="sr-only">Carregando a proposta...</span>
      </div>
    </main>
  );
}
