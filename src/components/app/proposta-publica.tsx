import { MARCA } from "@/config/brand";
import { formatarCelularDigitando, formatarReais } from "@/lib/format";
import type { CotacaoPersistida } from "@/modules/cotacoes/models/types/historico";
import type {
  CotacaoCalculada,
  PlanoCotado,
} from "@/modules/cotacoes/models/types/cotacao";
import { gerarCodigoProposta } from "@/modules/cotacoes/services/proposta-publica";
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
import { MarcaVirelo } from "../brand/marca-virelo";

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

function detalheParticipacao(dados: CotacaoCalculada): string {
  if (dados.participacao.tipo === "percentual" && dados.participacao.bps !== null) {
    const percentual = (dados.participacao.bps / 100).toLocaleString("pt-BR");
    return `${percentual}% da FIPE`;
  }

  return "Valor fixo, não compõe a mensalidade.";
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
      <p className="mt-1 text-base font-semibold text-[#102744]">{valor}</p>
      {detalhe ? <p className="mt-0.5 text-sm text-zinc-600">{detalhe}</p> : null}
    </div>
  );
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
  const cliente = entrada.cliente;
  const validade = dados.valida_ate;
  const expirou = validade < dataAtual;
  const nomeVeiculo =
    [entrada.marca, entrada.modelo].filter(Boolean).join(" ") || "Veículo informado";
  const dataEmissao = dataPorExtenso(dataAtual);
  const codigo = gerarCodigoProposta(registro);
  const estado = nomeEstado(entrada.uf);
  const detalhesVeiculo = [
    entrada.ano_modelo ? `Ano-modelo ${entrada.ano_modelo}` : null,
    entrada.placa ? `Placa ${entrada.placa}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const contatoCliente = cliente
    ? [formatarCelularDigitando(cliente.celular), cliente.email].filter(Boolean).join(" · ")
    : null;
  const adicionaisIncluidos = plano.adicionais.filter((adicional) => adicional.marcado);
  const consultorEhEmail = registro.autor.nome.includes("@");
  const nomeConsultor = consultorEhEmail ? MARCA.nome : registro.autor.nome;

  return (
    <main className="min-h-screen bg-[#f4f7fb] print:min-h-0 print:bg-white">
      <header className="bg-[#102744] text-white print:bg-white print:text-[#102744]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <MarcaVirelo tamanho="sm" tom="escuro" />
          <div className="text-left sm:text-right">
            <p className="text-sm font-semibold">Proposta nº {codigo}</p>
            <p className={`text-sm ${expirou ? "text-amber-200 print:text-amber-700" : "text-white/75 print:text-zinc-600"}`}>
              {expirou
                ? `Vencida em ${dataPorExtenso(validade)}`
                : `Válida até ${dataPorExtenso(validade)}`}
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:gap-3 print:px-0 print:py-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#0b6fd6]">Documento da cotação</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#102744] sm:text-3xl">
              Proposta de proteção veicular
            </h1>
            <p className="mt-1 text-sm text-zinc-600">Emitida em {dataEmissao}</p>
          </div>
          <BotaoBaixarPropostaPdf nomeVeiculo={nomeVeiculo} dataEmissao={dataEmissao} />
        </div>

        <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm print:rounded-none print:border-zinc-300 print:shadow-none">
          <section className="grid gap-5 border-b border-zinc-200 px-5 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            <CampoIdentificacao
              rotulo="Cliente"
              valor={cliente?.nome || "Cliente não informado"}
              detalhe={contatoCliente}
            />
            <CampoIdentificacao
              rotulo="Veículo"
              valor={nomeVeiculo}
              detalhe={detalhesVeiculo || null}
            />
            <CampoIdentificacao
              rotulo="Valor FIPE"
              valor={formatarReais(dados.valor_fipe_centavos)}
            />
            <CampoIdentificacao
              rotulo="Circula em"
              valor={estado || "Estado não informado"}
              detalhe={dados.regional.nome}
            />
          </section>

          <section className="border-b border-zinc-200 px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Plano escolhido
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#102744]">{plano.nome}</h2>
                <p className="mt-1 text-sm text-zinc-600">Proteção veicular</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#102744] px-3 py-1 text-sm font-semibold text-white print:border print:border-[#102744] print:bg-white print:text-[#102744]">
                <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
                Escolhido
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-sm font-medium text-zinc-500">Mensalidade</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                  {formatarReais(plano.mensalidade_final_centavos)}
                  <span className="ml-1 text-sm font-semibold text-zinc-500">/mês</span>
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Adesão, uma vez</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                  {formatarReais(plano.adesao_final_centavos)}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Participação em evento</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                  {formatarReais(dados.participacao.valor_centavos)}
                </p>
                <p className="mt-1 text-sm text-zinc-600">{detalheParticipacao(dados)}</p>
              </div>
            </div>
          </section>

          <section className="px-5 py-5 sm:px-6">
            <h2 className="text-lg font-bold text-[#102744]">Serviços incluídos</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {plano.servicos.map((servico) => (
                <li
                  key={servico.id}
                  className="flex min-w-0 items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 print:break-inside-avoid print:bg-white"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#0b6fd6] ring-1 ring-zinc-200">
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
                      <span className="mt-0.5 block text-sm text-zinc-600">{servico.detalhe}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {adicionaisIncluidos.length > 0 ? (
            <section className="border-t border-zinc-200 px-5 py-5 sm:px-6">
              <h2 className="text-lg font-bold text-[#102744]">Adicionais incluídos</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {adicionaisIncluidos.map((adicional) => (
                  <li
                    key={adicional.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 print:break-inside-avoid print:bg-white"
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

          <footer className="grid gap-4 border-t border-zinc-200 bg-zinc-50 px-5 py-5 sm:grid-cols-3 sm:px-6 print:bg-white">
            <CampoIdentificacao
              rotulo="Consultor"
              valor={nomeConsultor}
              detalhe={consultorEhEmail ? "Equipe comercial" : MARCA.nome}
            />
            <CampoIdentificacao
              rotulo="Cotação"
              valor={`nº ${registro.numero}`}
              detalhe={`Data comercial ${dataPorExtenso(registro.data_comercial)}`}
            />
            <CampoIdentificacao
              rotulo="Validade"
              valor={expirou ? "Proposta vencida" : dataPorExtenso(validade)}
              detalhe="Os valores seguem o retrato gravado nesta cotação."
            />
          </footer>
        </article>
      </div>
    </main>
  );
}
