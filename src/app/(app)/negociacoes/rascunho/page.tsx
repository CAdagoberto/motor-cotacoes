import { Suspense } from "react";
import { connection } from "next/server";
import { FormularioNegociacao } from "@/components/app/formulario-negociacao";
import { dataComercialHoje } from "@/lib/format";
import { listarBases, listarUfs } from "@/modules/configuracoes";

export default function RascunhoNegociacaoPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Retomar rascunho</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Revise os dados salvos, atualize a comparação e continue a negociação.
        </p>
      </div>
      <Suspense fallback={<CarregandoRascunho />}>
        <DadosFormularioRascunho />
      </Suspense>
    </div>
  );
}

async function DadosFormularioRascunho() {
  await connection();
  const [bases, ufs] = await Promise.all([listarBases(), listarUfs()]);

  return (
    <FormularioNegociacao
      bases={bases.map((base) => ({ id: base.id, nome: base.nome }))}
      ufs={ufs}
      dataPadrao={dataComercialHoje()}
      carregarRascunho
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
