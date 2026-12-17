import { formatarDataHora, formatarReais } from "@/lib/format";
import type { CotacaoPersistida } from "@/modules/cotacoes/models/types/historico";
import {
  gerarCodigoProposta,
  gerarCaminhoPropostaPublica,
  obterPlanoSelecionadoParaProposta,
} from "@/modules/cotacoes/services/proposta-publica";
import { AcoesPropostaPublica } from "./acoes-proposta-publica";

export function RetratoCotacao({ registro }: { registro: CotacaoPersistida }) {
  const resultado = registro.snapshot.resultado;
  const codigo = gerarCodigoProposta(registro);
  const planoSelecionado = obterPlanoSelecionadoParaProposta(resultado);

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-950">Cotação nº {registro.numero}</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Gravada em {formatarDataHora(registro.criado_em)} · data comercial{" "}
            {registro.data_comercial}
          </p>
        </div>
        <p className="w-fit rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-900">
          Código da cotação: {codigo}
        </p>
      </header>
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
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-zinc-950">Compartilhar proposta pública</h2>
        {planoSelecionado ? (
          <>
            <p className="mb-4 mt-1 text-sm text-zinc-600">
              Plano selecionado: {planoSelecionado.nome}. O link abre o snapshot imutável sem exigir
              login.
            </p>
            <AcoesPropostaPublica href={gerarCaminhoPropostaPublica(registro)} />
          </>
        ) : (
          <p className="mt-1 text-sm text-zinc-600">
            Esta cotação não tem um plano selecionado e, por isso, ainda não possui uma proposta
            pública para compartilhar.
          </p>
        )}
      </section>
    </div>
  );
}
