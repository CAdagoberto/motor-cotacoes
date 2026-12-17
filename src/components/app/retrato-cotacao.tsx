import Link from "next/link";
import { formatarDataHora, formatarReais } from "@/lib/format";
import type { CotacaoPersistida } from "@/modules/cotacoes/models/types/historico";
import {
  gerarCodigoProposta,
  gerarCaminhoPropostaPublica,
  obterPlanoSelecionadoParaProposta,
} from "@/modules/cotacoes/services/proposta-publica";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faCarSide,
  faCircleCheck,
  faEnvelope,
  faLink,
  faListCheck,
  faMoneyBillWave,
  faPhone,
  faTag,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { AcoesPropostaPublica } from "./acoes-proposta-publica";

export function RetratoCotacao({ registro }: { registro: CotacaoPersistida }) {
  const resultado = registro.snapshot.resultado;
  const cliente = registro.snapshot.entrada.cliente;
  const entrada = registro.snapshot.entrada;
  const codigo = gerarCodigoProposta(registro);
  const planoSelecionado = obterPlanoSelecionadoParaProposta(resultado);
  const iniciaisCliente = cliente?.nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0] ?? "")
    .join("")
    .toLocaleUpperCase();

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <p className="w-fit rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-900">
          Cotação nº {registro.numero} · Código: {codigo}
        </p>
        <p className="text-sm text-zinc-600">
          <FontAwesomeIcon icon={faCalendarDays} className="mr-1.5 text-zinc-400" aria-hidden="true" />
          Gravada em {formatarDataHora(registro.criado_em)} · data comercial{" "}
          {registro.data_comercial}
        </p>
      </header>
      {cliente ? (
        <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-950">
            <FontAwesomeIcon icon={faUser} className="text-[#0b6fd6]" aria-hidden="true" />
            Dados do cliente
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-800">
                {iniciaisCliente}
              </span>
              <div className="min-w-0">
                <p className="text-sm text-zinc-500">Nome</p>
                <p className="truncate font-medium text-zinc-950">{cliente.nome}</p>
              </div>
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm text-zinc-500">
                <FontAwesomeIcon icon={faPhone} aria-hidden="true" />
                Celular
              </p>
              <p className="font-medium text-zinc-900">{cliente.celular}</p>
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm text-zinc-500">
                <FontAwesomeIcon icon={faEnvelope} aria-hidden="true" />
                E-mail
              </p>
              <p className="break-all font-medium text-zinc-900">{cliente.email}</p>
            </div>
          </div>
        </section>
      ) : null}
      <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-950">
          <FontAwesomeIcon icon={faCarSide} className="text-[#0b6fd6]" aria-hidden="true" />
          Veículo cotado
        </h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="font-medium text-zinc-900">
            {[entrada.marca, entrada.modelo].filter(Boolean).join(" ") || "Veículo informado"}
            {entrada.tipo ? ` · ${entrada.tipo}` : ""}
            {entrada.placa ? ` · Placa: ${entrada.placa}` : ""}
            {entrada.ano_modelo ? ` · Ano-modelo: ${entrada.ano_modelo}` : ""}
            {" · "}FIPE: {formatarReais(entrada.valor_fipe_centavos)}
          </p>
          <div className="flex flex-wrap gap-2 text-sm">
            {entrada.ano_modelo ? (
              <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-zinc-700">
                <FontAwesomeIcon icon={faCalendarDays} className="mr-1.5 text-zinc-400" aria-hidden="true" />
                Ano: {entrada.ano_modelo}
              </span>
            ) : null}
            <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-zinc-700">
              <FontAwesomeIcon icon={faMoneyBillWave} className="mr-1.5 text-zinc-400" aria-hidden="true" />
              FIPE: {formatarReais(entrada.valor_fipe_centavos)}
            </span>
            {entrada.placa ? (
              <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-zinc-700">
                <FontAwesomeIcon icon={faTag} className="mr-1.5 text-zinc-400" aria-hidden="true" />
                Placa: {entrada.placa}
              </span>
            ) : null}
          </div>
        </div>
      </section>
      <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-950">
          <FontAwesomeIcon icon={faListCheck} className="text-[#0b6fd6]" aria-hidden="true" />
          Planos disponíveis
        </h2>
        {resultado.status === "fora_da_tabela" ? (
          <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            {resultado.mensagem}
          </p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {resultado.dados.planos.map((plano) => {
              const selecionado =
                plano.plano === resultado.dados.plano_escolhido || plano.selecionado;
              return (
                <article
                  key={plano.plano}
                  className={`rounded-2xl border p-4 ${
                    selecionado
                      ? "border-[#0b6fd6] bg-blue-50/80 ring-1 ring-[#0b6fd6]/30"
                      : "border-zinc-200 bg-white"
                  }`}
                >
                  {selecionado ? (
                    <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-900">
                      <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
                      Plano selecionado para a proposta
                    </p>
                  ) : null}
                  <h3 className="font-semibold text-zinc-950">{plano.nome}</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm text-zinc-600">
                        <FontAwesomeIcon icon={faMoneyBillWave} aria-hidden="true" />
                        Mensalidade
                      </p>
                      <p className="mt-1 text-xl font-bold text-[#12324a]">
                        {formatarReais(plano.mensalidade_final_centavos)}
                        <span className="ml-1 text-sm font-medium">/ mês</span>
                      </p>
                    </div>
                    <div>
                      <p className="flex items-center gap-1.5 text-sm text-zinc-600">
                        <FontAwesomeIcon icon={faTag} aria-hidden="true" />
                        Taxa de adesão
                      </p>
                      <p className="mt-1 font-semibold text-zinc-900">
                        {formatarReais(plano.adesao_final_centavos)} (única)
                      </p>
                    </div>
                  </div>
                  {plano.servicos.length > 0 ? (
                    <details className="mt-4 border-t border-zinc-200 pt-3">
                      <summary className="cursor-pointer text-sm font-semibold text-[#0b6fd6] marker:text-[#0b6fd6]">
                        <FontAwesomeIcon icon={faListCheck} className="mr-2" aria-hidden="true" />
                        Coberturas e benefícios ({plano.servicos.length})
                      </summary>
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {plano.servicos.map((servico) => (
                          <li
                            key={servico.id}
                            className="rounded-xl border border-zinc-100 bg-white p-3 text-sm leading-5 text-zinc-700"
                          >
                            <span className="font-semibold text-zinc-900">{servico.nome}</span>
                            {servico.detalhe ? (
                              <span className="block text-zinc-600">{servico.detalhe}</span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
      <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-950">
          <FontAwesomeIcon icon={faLink} className="text-[#0b6fd6]" aria-hidden="true" />
          Compartilhar proposta pública
        </h2>
        {planoSelecionado ? (
          <>
            <p className="mb-4 mt-1 text-sm text-zinc-600">
              Plano selecionado: {planoSelecionado.nome}. O link abre o snapshot imutável sem exigir
              login.
            </p>
            <AcoesPropostaPublica href={gerarCaminhoPropostaPublica(registro)} />
          </>
        ) : (
          <div>
            <p className="mt-1 text-sm text-zinc-600">
              Esta cotação não tem um plano selecionado e, por isso, ainda não possui uma proposta
              pública para compartilhar.
            </p>
            {registro.status === "ok" && registro.negociacao_id ? (
              <Link
                href={`/negociacoes/nova?retomar_cotacao=${encodeURIComponent(registro.id)}`}
                className="mt-4 inline-flex rounded-xl bg-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Selecionar plano
              </Link>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
