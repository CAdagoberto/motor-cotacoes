import { Suspense } from "react";
import { connection } from "next/server";
import { FormularioNegociacao } from "@/components/app/formulario-negociacao";
import { dataComercialHoje } from "@/lib/format";
import { listarBases, listarUfs } from "@/modules/configuracoes";

export default function RascunhoNegociacaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CarregandoRascunho />}>
      <DadosFormularioRascunho params={params} />
    </Suspense>
  );
}

async function DadosFormularioRascunho({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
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

function CarregandoRascunho() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="rounded-3xl bg-white p-6 text-sm text-zinc-600 shadow-sm"
    >
      Carregando os dados do rascunho...
    </div>
  );
}
