import { MARCA } from "@/config/brand";
import { formatarReais } from "@/lib/format";
import type { CotacaoPersistida } from "@/modules/cotacoes/models/types/historico";
import type {
  CotacaoCalculada,
  PlanoCotado,
} from "@/modules/cotacoes/models/types/cotacao";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faBolt,
  faCarBurst,
  faCarSide,
  faCircleCheck,
  faCloudBolt,
  faFire,
  faGasPump,
  faGlobe,
  faHouse,
  faKey,
  faShieldHalved,
  faTree,
  faTruckFast,
  faUsers,
  faWindowMaximize,
  faWrench,
} from "@fortawesome/free-solid-svg-icons";
import { BotaoBaixarPropostaPdf } from "./botao-baixar-proposta-pdf";
import { FundoLogosVirelo } from "../brand/fundo-logos-virelo";
import { MarcaVirelo } from "../brand/marca-virelo";

function dataPorExtenso(data: string): string {
  return new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
}

function iconeDoServico(texto: string): IconDefinition {
  const normalizado = texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");

  if (/roubo|furto|perda total/.test(normalizado)) return faShieldHalved;
  if (normalizado.includes("incendio")) return faFire;
  if (normalizado.includes("colisao")) return faCarBurst;
  if (/guincho|reboque/.test(normalizado)) return faTruckFast;
  if (normalizado.includes("chaveiro")) return faKey;
  if (normalizado.includes("assistencia")) return faWrench;
  if (normalizado.includes("borrachar")) return faWrench;
  if (/vidro|para-brisa|parabrisa|retrovisor/.test(normalizado)) return faWindowMaximize;
  if (/carro reserva|transporte alternativo/.test(normalizado)) return faCarSide;
  if (normalizado.includes("terceiros")) return faUsers;
  if (/natureza|enchente/.test(normalizado)) return faCloudBolt;
  if (normalizado.includes("raios")) return faBolt;
  if (normalizado.includes("arvore")) return faTree;
  if (normalizado.includes("pane eletrica")) return faBolt;
  if (normalizado.includes("pane seca")) return faGasPump;
  if (normalizado.includes("hospedagem")) return faHouse;
  if (/clube|desconto/.test(normalizado)) return faGlobe;
  return faCircleCheck;
}

export function PropostaPublica({
  registro,
  plano,
  dados,
  dataAtual,
}: {
  registro: CotacaoPersistida;
  plano: PlanoCotado;
  dados: CotacaoCalculada;
  dataAtual: string;
}) {
  const entrada = registro.snapshot.entrada;
  const validade = dados.valida_ate;
  const expirou = validade < dataAtual;
  const nomeVeiculo =
    [entrada.marca, entrada.modelo].filter(Boolean).join(" ") || "Veículo informado";
  const dataEmissao = dataPorExtenso(dataAtual);

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[linear-gradient(135deg,#dbeafe_0%,#f1f7ff_34%,#ffffff_78%)] print:min-h-0 print:overflow-visible print:bg-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden print:hidden">
        <FundoLogosVirelo densidade="cheia" tom="azul" />
      </div>
      <div className="relative z-10 min-h-screen print:min-h-0">
        <header className="sticky top-0 z-30 border-b border-white/70 bg-white/90 shadow-sm backdrop-blur print:static print:border-0 print:bg-white print:shadow-none print:backdrop-blur-none">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <MarcaVirelo tamanho="sm" />
            <span className="rounded-full border border-zinc-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-700">
              Proposta · {nomeVeiculo}
            </span>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:gap-3 print:px-0 print:py-0">
          <section className=" p-5 text-center ">
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#102744] sm:text-3xl">
              Proposta de proteção veicular
            </h1>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm">
              <p className={expirou ? "font-medium text-amber-700" : "font-medium text-emerald-700"}>
                {expirou
                  ? `Proposta vencida em ${dataPorExtenso(validade)}`
                  : `Válida até ${dataPorExtenso(validade)}`}
              </p>
              <span className="text-zinc-400" aria-hidden="true">·</span>
              <p className="text-zinc-600">Emitida em {dataEmissao}</p>
            </div>
            <div className="mt-4 flex justify-center print:hidden">
              <BotaoBaixarPropostaPdf
                nomeVeiculo={nomeVeiculo}
                dataEmissao={dataEmissao}
              />
            </div>
          </section>

          <section className="relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl border border-white/80 bg-white/90 p-5 shadow-sm backdrop-blur sm:p-6 print:break-inside-avoid print:rounded-xl print:border print:border-zinc-200 print:bg-white print:shadow-none print:backdrop-blur-none">
            <div className="relative z-10 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Veículo cotado
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#102744] sm:text-2xl">
                {nomeVeiculo}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2 text-sm text-zinc-700">
                {entrada.ano_modelo ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5">
                    Ano modelo: <strong className="font-bold">{entrada.ano_modelo}</strong>
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5">
                  Valor FIPE:
                  <strong className="font-bold text-[#102744]">
                    {formatarReais(dados.valor_fipe_centavos)}
                  </strong>
                </span>
              </div>
            </div>
            <FontAwesomeIcon
              icon={faCarSide}
              className="mr-2 h-auto shrink-0 text-[#0b6fd6]/30 print:text-[#0b6fd6]/40"
              style={{
                width: "clamp(88px, 12vw, 144px)",
                height: "clamp(70px, 9.6vw, 115px)",
              }}
              aria-hidden="true"
            />
          </section>

          <section
            aria-label="Valores comerciais da proposta"
            className="grid gap-3 md:grid-cols-3 print:grid-cols-3"
          >
            <article className="rounded-2xl border border-[#0b6fd6] bg-[#0b6fd6] p-5 text-white shadow-sm print:break-inside-avoid print:border print:bg-white print:text-[#102744] print:shadow-none">
              <p className="text-sm font-semibold text-white/90 print:text-zinc-600">
                Mensalidade
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl print:text-[#102744]">
                {formatarReais(plano.mensalidade_final_centavos)}
                <span className="ml-1 text-sm font-medium text-white/80 print:text-zinc-500">/ mês</span>
              </p>
              <p className="mt-1 text-sm text-white/80 print:text-zinc-600">{plano.nome}</p>
            </article>

            <article className="rounded-2xl border border-zinc-200 bg-white/90 p-5 shadow-sm print:break-inside-avoid print:shadow-none">
              <p className="text-sm font-semibold text-zinc-600">Taxa de adesão</p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-[#102744] sm:text-3xl">
                {formatarReais(plano.adesao_final_centavos)}
              </p>
              <p className="mt-1 text-sm text-zinc-500">Valor de adesão</p>
            </article>

            <article className="rounded-2xl border border-zinc-200 bg-white/90 p-5 shadow-sm print:break-inside-avoid print:shadow-none">
              <p className="text-sm font-semibold text-zinc-600">
                Participação em caso de evento coberto
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-[#102744] sm:text-3xl">
                {formatarReais(dados.participacao.valor_centavos)}
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Valor a cargo do associado; não compõe a mensalidade.
              </p>
            </article>
          </section>

          <section className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-sm backdrop-blur sm:p-6 print:rounded-xl print:border print:border-zinc-200 print:bg-white print:shadow-none print:backdrop-blur-none">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-[#102744]">Serviços incluídos</h2>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
              {plano.servicos.map((servico) => (
                <li
                  key={servico.id}
                  className="flex min-w-0 items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-3 print:break-inside-avoid print:bg-white"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#0b6fd6]">
                    <FontAwesomeIcon
                      icon={iconeDoServico(servico.texto)}
                      className="h-4 w-4"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 leading-relaxed text-zinc-700">
                    <span className="block text-sm font-semibold text-[#102744]">
                      {servico.nome}
                    </span>
                    {servico.detalhe ? (
                      <span className="mt-0.5 block text-xs text-zinc-600">
                        {servico.detalhe}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {plano.adicionais.some((adicional) => adicional.marcado) ? (
            <section className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-sm backdrop-blur sm:p-6 print:rounded-xl print:border print:border-zinc-200 print:bg-white print:shadow-none print:backdrop-blur-none">
              <h2 className="text-lg font-bold text-[#102744]">Adicionais incluídos</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
                {plano.adicionais
                  .filter((adicional) => adicional.marcado)
                  .map((adicional) => (
                    <li
                      key={adicional.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-3 print:break-inside-avoid print:bg-white"
                    >
                      <span className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                        <FontAwesomeIcon
                          icon={faCircleCheck}
                          className="h-4 w-4 text-[#0b6fd6]"
                          aria-hidden="true"
                        />
                        {adicional.nome}
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-[#102744]">
                        {formatarReais(adicional.preco_centavos)}/mês
                      </span>
                    </li>
                  ))}
              </ul>
            </section>
          ) : null}

          <footer className="pb-6 text-center text-xs text-zinc-500">
            {MARCA.nome}
          </footer>
        </div>
      </div>
    </main>
  );
}
