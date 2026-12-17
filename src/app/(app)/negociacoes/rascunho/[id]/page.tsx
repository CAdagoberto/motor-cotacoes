import { Suspense } from "react";
import { io } from "next/cache";
import { CarregandoNegociacao } from "@/components/app/carregando-negociacao";
import { FormularioNegociacao } from "@/components/app/formulario-negociacao";
import { dataComercialHoje } from "@/lib/format";
import { listarBases, listarUfs } from "@/modules/configuracoes";

export default function RascunhoNegociacaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CarregandoNegociacao />}>
      <DadosFormularioRascunho params={params} />
    </Suspense>
  );
}

async function DadosFormularioRascunho({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const [{ id }, bases, ufs] = await Promise.all([params, listarBases(), listarUfs()]);

  return (
    <FormularioNegociacao
      bases={bases.map((base) => ({ id: base.id, nome: base.nome }))}
      ufs={ufs}
      dataPadrao={dataComercialHoje()}
      idRascunhoInicial={id}
    />
  );
}
