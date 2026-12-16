import Link from "next/link";
import { connection } from "next/server";
import { formatarDataHora } from "@/lib/format";
import { obterUsuarioAutenticado } from "@/modules/auth";
import { criarCotacaoHistoryController } from "@/modules/cotacoes/services/cotacao.factory";

export default async function CotacoesPage() {
  await connection();
  const usuario = await obterUsuarioAutenticado();
  const controller = criarCotacaoHistoryController();
  const { body: cotacoes } = await controller.listar(usuario.id, { limite: 50 });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Histórico e propostas</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Cada cotação abre o retrato gravado, sem recalcular o motor.
        </p>
      </div>
      <section className="overflow-hidden rounded-3xl bg-white shadow-sm">
        {cotacoes.length === 0 ? (
          <p className="p-5 text-sm text-zinc-600">Nenhuma cotação gravada para esta conta.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Número</th>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {cotacoes.map((item) => (
                <tr key={item.id} className="border-t border-zinc-100">
                  <td className="px-4 py-3">
                    <Link href={`/cotacoes/${item.id}`} className="font-medium text-[#0b6fd6]">
                      {item.numero}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{formatarDataHora(item.criado_em)}</td>
                  <td className="px-4 py-3 text-zinc-600">
                    {item.status === "ok" ? "Com planos" : "Fora da tabela"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
