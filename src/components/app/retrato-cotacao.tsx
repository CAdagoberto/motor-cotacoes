import { formatarDataHora, formatarReais } from "@/lib/format";
import type { CotacaoPersistida } from "@/modules/cotacoes/models/types/historico";

export function RetratoCotacao({ registro }: { registro: CotacaoPersistida }) {
  const resultado = registro.snapshot.resultado;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Cotação nº {registro.numero}</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Gravada em {formatarDataHora(registro.criado_em)} · data comercial {registro.data_comercial}
        </p>
      </div>
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <p className="text-sm text-zinc-600">
          {registro.snapshot.entrada.marca} {registro.snapshot.entrada.modelo} ·{" "}
          {registro.snapshot.entrada.tipo} · FIPE{" "}
          {formatarReais(registro.snapshot.entrada.valor_fipe_centavos)}
        </p>
        {resultado.status === "fora_da_tabela" ? (
          <p className="mt-3 text-sm text-zinc-800">{resultado.mensagem}</p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {resultado.dados.planos.map((plano) => (
              <article key={plano.plano} className="rounded-2xl border border-zinc-200 p-4">
                <h2 className="font-semibold text-zinc-950">{plano.nome}</h2>
                <p className="mt-2 text-sm">
                  Mensalidade {formatarReais(plano.mensalidade_final_centavos)}
                </p>
                <p className="text-sm">Adesão {formatarReais(plano.adesao_final_centavos)}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
