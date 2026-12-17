import { Suspense } from "react";
import { io } from "next/cache";
import { CarregandoNegociacao } from "@/components/app/carregando-negociacao";
import { FormularioNegociacao } from "@/components/app/formulario-negociacao";
import { dataComercialHoje } from "@/lib/format";
import { listarBases, listarUfs } from "@/modules/configuracoes";

type NovaNegociacaoPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function NovaNegociacaoPage({ searchParams }: NovaNegociacaoPageProps) {
  return (
    <Suspense fallback={<CarregandoNegociacao />}>
      <DadosFormularioNegociacao searchParams={searchParams} />
    </Suspense>
  );
}

async function DadosFormularioNegociacao({
  searchParams,
}: {
  searchParams: NovaNegociacaoPageProps["searchParams"];
}) {
  await io();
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
