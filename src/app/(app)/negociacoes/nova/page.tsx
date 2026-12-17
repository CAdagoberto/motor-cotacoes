import { Suspense } from "react";
import { connection } from "next/server";
import { FormularioNegociacao } from "@/components/app/formulario-negociacao";
import { dataComercialHoje } from "@/lib/format";
import { listarBases, listarUfs } from "@/modules/configuracoes";

type NovaNegociacaoPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function NovaNegociacaoPage({ searchParams }: NovaNegociacaoPageProps) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Nova negociação</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Informe o veículo, compare os planos e grave a cotação.
        </p>
      </div>
      <Suspense fallback={<CarregandoFormulario />}>
        <DadosFormularioNegociacao searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function DadosFormularioNegociacao({
  searchParams,
}: {
  searchParams: NovaNegociacaoPageProps["searchParams"];
}) {
  await connection();
  const [parametros, [bases, ufs]] = await Promise.all([
    searchParams,
    Promise.all([listarBases(), listarUfs()]),
  ]);

  return (
    <FormularioNegociacao
      bases={bases.map((base) => ({ id: base.id, nome: base.nome }))}
      ufs={ufs}
      dataPadrao={dataComercialHoje()}
      cotacaoParaRetomarId={
        typeof parametros.retomar_cotacao === "string"
          ? parametros.retomar_cotacao
          : undefined
      }
    />
  );
}

function CarregandoFormulario() {
  return (
    <div
      aria-label="Carregando dados da negociação"
      aria-busy="true"
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
    >
      <div className="space-y-5 rounded-3xl bg-white p-5 shadow-sm">
        {Array.from({ length: 8 }, (_, indice) => (
          <div key={indice} className="space-y-2">
            <div className="h-4 w-28 animate-pulse rounded bg-zinc-200" />
            <div className="h-10 animate-pulse rounded-xl bg-zinc-100" />
          </div>
        ))}
      </div>
      <div className="rounded-3xl bg-white p-5 shadow-sm">
        <div className="h-6 w-24 animate-pulse rounded bg-zinc-200" />
        <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-zinc-100" />
      </div>
    </div>
  );
}
