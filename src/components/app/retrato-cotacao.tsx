import Link from "next/link";
import { formatarCelularDigitando, formatarDataHora, formatarReais } from "@/lib/format";
import type { CotacaoPersistida } from "@/modules/cotacoes/models/types/historico";
import type { PlanoCotado } from "@/modules/cotacoes/models/types/cotacao";
import {
  gerarCodigoProposta,
  gerarCaminhoPropostaPublica,
  obterPlanoSelecionadoParaProposta,
} from "@/modules/cotacoes/services/proposta-publica";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck, faListCheck } from "@fortawesome/free-solid-svg-icons";
import { AcoesPropostaPublica } from "./acoes-proposta-publica";

const NOMES_UF: Record<string, string> = {
  AC: "Acre",
  AL: "Alagoas",
  AP: "Amapá",
  AM: "Amazonas",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MT: "Mato Grosso",
  MS: "Mato Grosso do Sul",
  MG: "Minas Gerais",
  PA: "Pará",
  PB: "Paraíba",
  PR: "Paraná",
  PE: "Pernambuco",
  PI: "Piauí",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul",
  RO: "Rondônia",
  RR: "Roraima",
  SC: "Santa Catarina",
  SP: "São Paulo",
  SE: "Sergipe",
  TO: "Tocantins",
};

function dataPorExtenso(data: string): string {
  return new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
}

function nomeEstado(uf: string | undefined): string | null {
  if (!uf) {
    return null;
  }

  const sigla = uf.trim().toUpperCase();
  return NOMES_UF[sigla] ?? sigla;
}

function rotuloTipo(tipo: string | undefined): string | null {
  if (tipo === "carro") {
    return "Carro";
  }
  if (tipo === "moto") {
    return "Moto";
  }
  if (tipo === "caminhao") {
    return "Caminhão";
  }
  return null;
}

function detalheParticipacao(participacao: {
  tipo: "fixa" | "percentual";
  bps: number | null;
}): string {
  if (participacao.tipo === "percentual" && participacao.bps !== null) {
    return `${(participacao.bps / 100).toLocaleString("pt-BR")}% da FIPE`;
  }

  return "Valor fixo, não compõe a mensalidade.";
}

function CampoIdentificacao({
  rotulo,
  valor,
  detalhe,
}: {
  rotulo: string;
  valor: string;
  detalhe?: string | null;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{rotulo}</p>
      <p className="mt-1 text-base font-semibold leading-snug text-[#102744]">{valor}</p>
      {detalhe ? <p className="mt-0.5 break-words text-sm text-zinc-600">{detalhe}</p> : null}
    </div>
  );
}

function CoberturasDoPlano({ plano }: { plano: PlanoCotado }) {
  if (plano.servicos.length === 0) {
    return null;
  }

  return (
    <details className="mt-5 border-t border-zinc-200 pt-4">
      <summary className="cursor-pointer text-sm font-semibold text-[#0b6fd6] marker:text-[#0b6fd6]">
        <FontAwesomeIcon icon={faListCheck} className="mr-2" aria-hidden="true" />
        Coberturas e benefícios ({plano.servicos.length})
      </summary>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {plano.servicos.map((servico) => (
          <li
            key={servico.id}
            className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm leading-5 text-zinc-700"
          >
            <span className="font-semibold text-[#102744]">{servico.nome}</span>
            {servico.detalhe ? (
              <span className="mt-0.5 block text-zinc-600">{servico.detalhe}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function RetratoCotacao({ registro }: { registro: CotacaoPersistida }) {
  const resultado = registro.snapshot.resultado;
  const entrada = registro.snapshot.entrada;
  const cliente = entrada.cliente;
  const codigo = gerarCodigoProposta(registro);
  const planoSelecionado = obterPlanoSelecionadoParaProposta(resultado);
  const planos = resultado.status === "ok" ? resultado.dados.planos : [];
  const outrosPlanos = planoSelecionado
    ? planos.filter((plano) => plano.plano !== planoSelecionado.plano)
    : planos;
  const validade =
    resultado.status === "ok" ? resultado.dados.valida_ate : resultado.valida_ate;
  const regionalBruta =
    resultado.status === "ok" ? resultado.dados.regional.nome : resultado.regional;
  const regional = regionalBruta
    ? regionalBruta.charAt(0).toLocaleUpperCase("pt-BR") + regionalBruta.slice(1)
    : null;
  const estado = nomeEstado(entrada.uf);
  const nomeVeiculo =
    [entrada.marca, entrada.modelo].filter(Boolean).join(" ") || "Veículo informado";
  const detalhesVeiculo = [
    rotuloTipo(entrada.tipo),
    entrada.ano_modelo ? `Ano-modelo ${entrada.ano_modelo}` : null,
    entrada.placa ? `Placa ${entrada.placa}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const telefone = cliente
    ? formatarCelularDigitando(cliente.celular) || cliente.celular
    : null;
  const adicionaisIncluidos =
    planoSelecionado?.adicionais.filter((adicional) => adicional.marcado) ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header>
        <p className="text-sm font-medium text-[#0b6fd6]">Retrato gravado</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
          Cotação nº {registro.numero}
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          Os valores abaixo são o retrato salvo, sem recálculo.
        </p>
      </header>

      <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <header className="bg-[#102744] px-5 py-4 text-white sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Virelo Seguros</p>
              <p className="mt-1 text-sm text-white/75">Código {codigo}</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-sm font-semibold">Válida até {dataPorExtenso(validade)}</p>
              <p className="mt-1 text-sm text-white/75">
                Gravada em {formatarDataHora(registro.criado_em)}
              </p>
            </div>
          </div>
        </header>

        <section className="grid gap-6 border-b border-zinc-200 px-5 py-5 sm:grid-cols-2 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Cliente</p>
            <p className="mt-1 text-base font-semibold text-[#102744]">
              {cliente?.nome || "Não informado"}
            </p>
            {telefone ? <p className="mt-0.5 text-sm text-zinc-600">{telefone}</p> : null}
            {cliente?.email ? (
              <p className="mt-0.5 break-words text-sm text-zinc-600">{cliente.email}</p>
            ) : !telefone ? (
              <p className="mt-0.5 text-sm text-zinc-600">Contato não informado</p>
            ) : null}
          </div>
          <CampoIdentificacao
            rotulo="Veículo"
            valor={nomeVeiculo}
            detalhe={detalhesVeiculo || null}
          />
          <CampoIdentificacao
            rotulo="Valor FIPE"
            valor={formatarReais(entrada.valor_fipe_centavos)}
          />
          <CampoIdentificacao
            rotulo="Circula em"
            valor={estado || "Não informado"}
            detalhe={regional}
          />
        </section>

        <section className="border-b border-zinc-200 px-5 py-5 sm:px-6">
          {resultado.status === "fora_da_tabela" ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              {resultado.mensagem}
            </p>
          ) : planoSelecionado ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Plano escolhido
                  </p>
                  <h3 className="mt-1 text-2xl font-bold text-[#102744]">
                    {planoSelecionado.nome}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-600">Proteção veicular</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#102744] px-3 py-1 text-sm font-semibold text-white">
                  <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
                  Selecionado
                </span>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-sm font-medium text-zinc-500">Mensalidade</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                    {formatarReais(planoSelecionado.mensalidade_final_centavos)}
                    <span className="ml-1 text-sm font-semibold text-zinc-500">/mês</span>
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-500">Adesão, uma vez</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                    {formatarReais(planoSelecionado.adesao_final_centavos)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-500">Participação em evento</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                    {formatarReais(resultado.dados.participacao.valor_centavos)}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    {detalheParticipacao(resultado.dados.participacao)}
                  </p>
                </div>
              </div>
              <CoberturasDoPlano plano={planoSelecionado} />
              {adicionaisIncluidos.length > 0 ? (
                <div className="mt-5 border-t border-zinc-200 pt-4">
                  <h3 className="text-sm font-semibold text-[#102744]">Adicionais incluídos</h3>
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                    {adicionaisIncluidos.map((adicional) => (
                      <li
                        key={adicional.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3"
                      >
                        <span className="text-sm font-medium text-zinc-700">{adicional.nome}</span>
                        <span className="shrink-0 text-sm font-semibold text-[#102744]">
                          {formatarReais(adicional.preco_centavos)}/mês
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          ) : (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Plano escolhido
              </p>
              <p className="mt-2 text-sm text-zinc-600">
                Esta cotação foi gravada sem um plano selecionado.
              </p>
              {registro.negociacao_id ? (
                <Link
                  href={`/negociacoes/nova?retomar_cotacao=${encodeURIComponent(registro.id)}`}
                  className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Selecionar plano
                </Link>
              ) : null}
            </div>
          )}
        </section>

        {outrosPlanos.length > 0 ? (
          <section className="border-b border-zinc-200 px-5 py-5 sm:px-6">
            <h3 className="text-base font-semibold text-[#102744]">
              {planoSelecionado ? "Outros planos do retrato" : "Planos disponíveis"}
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {outrosPlanos.map((plano) => (
                <article
                  key={plano.plano}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-4"
                >
                  <h4 className="font-semibold text-[#102744]">{plano.nome}</h4>
                  <p className="mt-2 text-xl font-bold text-[#102744]">
                    {formatarReais(plano.mensalidade_final_centavos)}
                    <span className="ml-1 text-sm font-semibold text-zinc-500">/mês</span>
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    Adesão {formatarReais(plano.adesao_final_centavos)}
                  </p>
                  <CoberturasDoPlano plano={plano} />
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="px-5 py-5 sm:px-6">
          <h3 className="text-base font-semibold text-[#102744]">Proposta pública</h3>
          {planoSelecionado ? (
            <div className="mt-3">
              <p className="mb-3 text-sm text-zinc-600">
                O link abre o retrato salvo do plano {planoSelecionado.nome} sem exigir login.
              </p>
              <AcoesPropostaPublica href={gerarCaminhoPropostaPublica(registro)} />
            </div>
          ) : (
            <p className="mt-3 text-sm text-amber-900">
              Esta cotação não tem um plano selecionado e, por isso, ainda não possui uma proposta
              pública para compartilhar.
            </p>
          )}
        </section>

        <footer className="grid gap-4 border-t border-zinc-200 bg-zinc-50 px-5 py-5 sm:grid-cols-3 sm:px-6">
          <CampoIdentificacao
            rotulo="Responsável"
            valor={registro.autor.nome}
            detalhe="Quem gravou esta cotação"
          />
          <CampoIdentificacao
            rotulo="Data comercial"
            valor={dataPorExtenso(registro.data_comercial)}
          />
          <CampoIdentificacao
            rotulo="Validade"
            valor={dataPorExtenso(validade)}
            detalhe="Valores do retrato gravado."
          />
        </footer>
      </article>
    </div>
  );
}
