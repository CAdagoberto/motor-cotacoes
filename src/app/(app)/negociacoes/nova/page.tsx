import { connection } from "next/server";
import { FormularioNegociacao } from "@/components/app/formulario-negociacao";
import { dataComercialHoje } from "@/lib/format";
import { listarBases, listarUfs } from "@/modules/configuracoes";

export default async function NovaNegociacaoPage() {
  await connection();
  const [bases, ufs] = await Promise.all([listarBases(), listarUfs()]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Nova negociação</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Informe o veículo, compare os planos e grave a cotação.
        </p>
      </div>
      <FormularioNegociacao
        bases={bases.map((base) => ({ id: base.id, nome: base.nome }))}
        ufs={ufs}
        dataPadrao={dataComercialHoje()}
      />
    </div>
  );
}
