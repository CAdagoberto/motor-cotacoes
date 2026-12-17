"use client";

import {
  ChangeEvent,
  FormEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  formatarCelularDigitando,
  formatarReais,
  formatarReaisDigitando,
  reaisParaCentavos,
} from "@/lib/format";
import { ehAnoZeroKm, resolverAnoModelo, rotuloAnoFipe } from "@/lib/ano-modelo";
import { AcoesPropostaPublica } from "@/components/app/acoes-proposta-publica";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faBuilding,
  faCarSide,
  faCircleCheck,
  faFileCirclePlus,
  faFloppyDisk,
  faListCheck,
  faLocationDot,
  faMagnifyingGlass,
  faMoneyBillWave,
  faShieldHalved,
  faTag,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import {
  buscarValorFipe,
  listarAnosFipe,
  listarMarcasFipe,
  listarModelosFipe,
  type OpcaoFipe,
  type TipoVeiculoFipe,
} from "@/lib/fipe";
import type {
  CotacaoInput,
  CotacaoResult,
  CupomPercentual,
} from "@/modules/cotacoes/models/types/cotacao";
import type { CotacaoPersistida } from "@/modules/cotacoes/models/types/historico";
import type {
  DadosNegociacaoRascunho,
  EtapaNegociacao,
  NegociacaoRascunho,
} from "@/modules/negociacoes";

type BaseOpcao = {
  id: string;
  nome: string;
};

type TipoVeiculo = CotacaoInput["tipo"];
type CupomSelecionado = "" | "5" | "10" | "15";
type PayloadNegociacao = Omit<CotacaoInput, "valor_fipe_centavos"> & {
  valor_fipe_centavos: number | null;
};

type CotacaoConcluida = {
  entrada: CotacaoInput;
  resultado: Exclude<CotacaoResult, { status: "erro" }>;
};

type OpcaoSelect<T extends string> = {
  value: T;
  label: string;
};

type FormularioNegociacaoProps = {
  bases: BaseOpcao[];
  ufs: string[];
  dataPadrao: string;
  idRascunhoInicial?: string;
  cotacaoParaRetomarId?: string;
};

const TIPOS_FIPE: Record<TipoVeiculo, TipoVeiculoFipe> = {
  carro: "cars",
  moto: "motorcycles",
  caminhao: "trucks",
};

const TIPOS_VEICULO: OpcaoSelect<TipoVeiculo>[] = [
  { value: "carro", label: "Carro" },
  { value: "moto", label: "Moto" },
  { value: "caminhao", label: "Caminhão" },
];

const CUPONS: OpcaoSelect<CupomSelecionado>[] = [
  { value: "", label: "Sem cupom" },
  { value: "5", label: "5%" },
  { value: "10", label: "10%" },
  { value: "15", label: "15%" },
];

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

function nomeEstado(uf: string | undefined): string | null {
  if (!uf) {
    return null;
  }

  const sigla = uf.trim().toUpperCase();
  return NOMES_UF[sigla] ?? sigla;
}

function dataPorExtenso(data: string): string {
  return new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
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

function codigoDaProposta(link: string | null): string | null {
  if (!link) {
    return null;
  }

  const partes = link.split("/").filter(Boolean);
  return partes[1] ?? null;
}

const classeSelect =
  "flex w-full items-center rounded-xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-left text-base text-zinc-900 outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/20 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-400";

function cupomParaPercentual(cupom: CupomSelecionado): CupomPercentual | undefined {
  if (cupom === "5") {
    return 5;
  }
  if (cupom === "10") {
    return 10;
  }
  if (cupom === "15") {
    return 15;
  }
  return undefined;
}

function percentualParaCupom(cupom: CupomPercentual | null): CupomSelecionado {
  if (cupom === 5) {
    return "5";
  }
  if (cupom === 10) {
    return "10";
  }
  if (cupom === 15) {
    return "15";
  }
  return "";
}

function payloadDoRascunho(dados: DadosNegociacaoRascunho): PayloadNegociacao {
  const entrada: PayloadNegociacao = {
    placa: dados.placa,
    data: dados.data,
    base: dados.base,
    uf: dados.uf,
    tipo: dados.tipo,
    marca: dados.marca,
    modelo: dados.modelo,
    ano_modelo: resolverAnoModelo(dados.ano, dados.data),
    valor_fipe_centavos: reaisParaCentavos(dados.valor),
  };
  if (
    dados.clienteNome.trim() &&
    dados.clienteCelular.trim() &&
    dados.clienteEmail.trim()
  ) {
    entrada.cliente = {
      nome: dados.clienteNome,
      celular: dados.clienteCelular,
      email: dados.clienteEmail,
    };
  }
  if (dados.planoSelecionado) {
    entrada.plano = dados.planoSelecionado;
  }

  const adicionais = Object.fromEntries(
    Object.entries(dados.adicionaisSelecionados).filter(([, ids]) => ids.length > 0),
  );
  if (Object.keys(adicionais).length > 0) {
    entrada.adicionais = adicionais;
  }

  const cupomPct = cupomParaPercentual(dados.cupomSelecionado);
  if (cupomPct !== undefined) {
    entrada.cupom_pct = cupomPct;
  }

  const adesoesEmCentavos: Record<string, number> = {};
  for (const [plano, valorAdesao] of Object.entries(dados.adesoes)) {
    if (!valorAdesao.trim()) {
      continue;
    }
    const centavos = reaisParaCentavos(valorAdesao);
    if (centavos !== null) {
      adesoesEmCentavos[plano] = centavos;
    }
  }
  if (Object.keys(adesoesEmCentavos).length > 0) {
    entrada.adesoes = adesoesEmCentavos;
  }

  return entrada;
}

async function buscarRascunhoNoServidor(id: string): Promise<NegociacaoRascunho | null> {
  const resposta = await fetch(`/api/negociacoes/rascunho?id=${encodeURIComponent(id)}`);
  const corpo = (await resposta.json()) as {
    rascunho?: NegociacaoRascunho | null;
    error?: { message?: string };
  };
  if (!resposta.ok) {
    throw new Error(corpo.error?.message ?? "Não foi possível carregar o rascunho.");
  }
  return corpo.rascunho ?? null;
}

async function buscarCotacaoNoServidor(id: string): Promise<CotacaoPersistida> {
  const resposta = await fetch(`/api/cotacoes/${encodeURIComponent(id)}`);
  const corpo = (await resposta.json()) as CotacaoPersistida & {
    error?: { message?: string };
  };
  if (!resposta.ok) {
    throw new Error(corpo.error?.message ?? "Não foi possível carregar a cotação.");
  }
  return corpo;
}

async function salvarRascunhoNoServidor(
  dados: DadosNegociacaoRascunho,
  id: string | null,
): Promise<NegociacaoRascunho> {
  const resposta = await fetch("/api/negociacoes/rascunho", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(id ? { id, dados } : { dados }),
  });
  const corpo = (await resposta.json()) as {
    rascunho?: NegociacaoRascunho;
    error?: { message?: string };
  };
  if (!resposta.ok || !corpo.rascunho) {
    throw new Error(corpo.error?.message ?? "Não foi possível salvar o rascunho.");
  }
  return corpo.rascunho;
}

function enfileirarSalvamentoRascunho(
  fila: { current: Promise<void> },
  dados: DadosNegociacaoRascunho,
  id: string | null,
): Promise<NegociacaoRascunho> {
  const operacao = fila.current.then(() => salvarRascunhoNoServidor(dados, id));
  fila.current = operacao.then(
    () => undefined,
    () => undefined,
  );
  return operacao;
}

async function removerRascunhoDoServidor(id: string): Promise<void> {
  const resposta = await fetch(
    `/api/negociacoes/rascunho?id=${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  if (!resposta.ok) {
    const corpo = (await resposta.json()) as { error?: { message?: string } };
    throw new Error(corpo.error?.message ?? "Não foi possível remover o rascunho.");
  }
}

function mesmaOpcao(nome: string, valor: string): boolean {
  return nome.trim().toLocaleLowerCase("pt-BR") === valor.trim().toLocaleLowerCase("pt-BR");
}

function combustivelDoAno(ano: string): string {
  return ano
    .trim()
    .replace(/^(32000|zero\s*km)\s*/i, "")
    .toLocaleLowerCase("pt-BR");
}

function normalizarBusca(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}

function mensagemErroFipe(erro: unknown): string {
  if (!(erro instanceof Error)) {
    return "Não foi possível consultar a FIPE. Você pode informar o valor manualmente.";
  }
  if (erro.message.includes("HTTP 429")) {
    return "A FIPE limitou as consultas. Tente novamente em alguns instantes ou informe o valor manualmente.";
  }
  if (erro.message.includes("tempo limite")) {
    return "A consulta à FIPE demorou demais. Verifique a conexão e tente novamente.";
  }
  if (/HTTP 5\d\d/.test(erro.message)) {
    return "A FIPE está temporariamente indisponível. Tente novamente ou informe o valor manualmente.";
  }
  return "Não foi possível conectar à FIPE. Verifique a conexão e tente novamente ou informe o valor manualmente.";
}

function posicaoCursorReais(formatado: string, significativosAntes: number): number {
  if (significativosAntes <= 0) {
    return 0;
  }

  let vistos = 0;
  for (let indice = 0; indice < formatado.length; indice += 1) {
    if (formatado[indice] !== ".") {
      vistos += 1;
    }
    if (vistos >= significativosAntes) {
      return indice + 1;
    }
  }

  return formatado.length;
}

function SetaSelect() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
    >
      <path d="m6 8 4 4 4-4" />
    </svg>
  );
}

type CampoAutocompleteProps = {
  id: string;
  value: string;
  options: OpcaoFipe[];
  onChange: (valor: string) => void;
  required?: boolean;
  inputMode?: "numeric" | "decimal" | "text";
  placeholder?: string;
};

function CampoAutocomplete({
  id,
  value,
  options,
  onChange,
  required = false,
  inputMode = "text",
  placeholder = "Digite ou selecione uma opção",
}: CampoAutocompleteProps) {
  const [aberto, setAberto] = useState(false);
  const [indiceAtivo, setIndiceAtivo] = useState(0);
  const opcoesFiltradas = useMemo(() => {
    const busca = normalizarBusca(value);
    return options.filter((opcao) => normalizarBusca(opcao.name).includes(busca));
  }, [options, value]);
  const mostrarOpcoes = aberto && options.length > 0;
  const idLista = `${id}-opcoes`;

  function selecionar(opcao: OpcaoFipe) {
    onChange(opcao.name);
    setAberto(false);
  }

  function tratarTecla(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setAberto(false);
      return;
    }

    if (opcoesFiltradas.length === 0) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setAberto(true);
      setIndiceAtivo((atual) => (aberto ? Math.min(atual + 1, opcoesFiltradas.length - 1) : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setAberto(true);
      setIndiceAtivo((atual) =>
        aberto ? Math.max(atual - 1, 0) : opcoesFiltradas.length - 1,
      );
    } else if (event.key === "Enter" && aberto) {
      event.preventDefault();
      selecionar(opcoesFiltradas[indiceAtivo]);
    }
  }

  return (
    <div className="relative mt-1">
      <input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={mostrarOpcoes}
        aria-controls={idLista}
        aria-activedescendant={mostrarOpcoes ? `${id}-opcao-${indiceAtivo}` : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(event) => {
          onChange(event.target.value);
          setIndiceAtivo(0);
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onBlur={() => setAberto(false)}
        onKeyDown={tratarTecla}
        autoComplete="off"
        inputMode={inputMode}
        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base outline-none placeholder:text-zinc-400 transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/20"
        required={required}
      />
      {mostrarOpcoes ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg">
          {opcoesFiltradas.length > 0 ? (
            <ul id={idLista} role="listbox" className="max-h-56 overflow-y-auto py-1">
              {opcoesFiltradas.map((opcao, indice) => (
                <li
                  id={`${id}-opcao-${indice}`}
                  key={opcao.code}
                  role="option"
                  aria-selected={indice === indiceAtivo}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setIndiceAtivo(indice)}
                  onClick={() => selecionar(opcao)}
                  className={`cursor-pointer px-3 py-2 text-base ${
                    indice === indiceAtivo
                      ? "bg-blue-50 text-[#0b6fd6]"
                      : "text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  {opcao.name}
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="px-3 py-2 text-sm text-zinc-500">
              Nenhuma opção encontrada. Você pode continuar digitando.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

type CampoSelectProps<T extends string> = {
  id: string;
  ariaLabel: string;
  value: T;
  options: OpcaoSelect<T>[];
  onChange: (valor: T) => void;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
};

function CampoSelect<T extends string>({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  required = false,
  placeholder = "Selecione uma opção",
  disabled = false,
}: CampoSelectProps<T>) {
  const [aberto, setAberto] = useState(false);
  const selecionado = options.find((opcao) => opcao.value === value);
  const indiceSelecionado = options.findIndex((opcao) => opcao.value === value);
  const [indiceAtivo, setIndiceAtivo] = useState(Math.max(indiceSelecionado, 0));
  const indiceSeguro = Math.min(indiceAtivo, Math.max(options.length - 1, 0));
  const idLista = `${id}-opcoes`;

  function selecionar(indice: number) {
    const opcao = options[indice];
    if (!opcao) {
      return;
    }
    onChange(opcao.value);
    setAberto(false);
  }

  function tratarTecla(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape") {
      setAberto(false);
      return;
    }

    if (options.length === 0) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIndiceAtivo((atual) =>
        aberto ? Math.min(atual + 1, options.length - 1) : Math.max(indiceSelecionado, 0),
      );
      setAberto(true);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setIndiceAtivo((atual) =>
        aberto ? Math.max(atual - 1, 0) : Math.max(indiceSelecionado, 0),
      );
      setAberto(true);
    } else if (event.key === "Home") {
      event.preventDefault();
      setIndiceAtivo(0);
      setAberto(true);
    } else if (event.key === "End") {
      event.preventDefault();
      setIndiceAtivo(options.length - 1);
      setAberto(true);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (aberto) {
        selecionar(indiceSeguro);
      } else {
        setIndiceAtivo(Math.max(indiceSelecionado, 0));
        setAberto(true);
      }
    }
  }

  return (
    <div className="relative mt-1">
      <button
        id={id}
        type="button"
        role="combobox"
        aria-autocomplete="none"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={idLista}
        aria-activedescendant={aberto ? `${id}-opcao-${indiceSeguro}` : undefined}
        aria-label={ariaLabel}
        aria-required={required}
        disabled={disabled || options.length === 0}
        onClick={() => {
          if (aberto) {
            setAberto(false);
          } else {
            setIndiceAtivo(Math.max(indiceSelecionado, 0));
            setAberto(true);
          }
        }}
        onKeyDown={tratarTecla}
        onBlur={() => setAberto(false)}
        className={`${classeSelect} disabled:opacity-70`}
      >
        <span className={selecionado ? "" : "text-zinc-400"}>
          {selecionado?.label ?? placeholder}
        </span>
        <SetaSelect />
      </button>
      {aberto && !disabled && options.length > 0 ? (
        <ul
          id={idLista}
          role="listbox"
          aria-labelledby={id}
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-zinc-200 bg-white py-1 shadow-lg"
        >
          {options.map((opcao, indice) => (
            <li
              id={`${id}-opcao-${indice}`}
              key={opcao.value}
              role="option"
              aria-selected={opcao.value === value}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setIndiceAtivo(indice)}
              onClick={() => selecionar(indice)}
              className={`cursor-pointer px-3 py-2 text-base ${
                indice === indiceSeguro
                  ? "bg-blue-50 text-[#0b6fd6]"
                  : "text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {opcao.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function FormularioNegociacao({
  bases,
  ufs,
  dataPadrao,
  idRascunhoInicial,
  cotacaoParaRetomarId,
}: FormularioNegociacaoProps) {
  const router = useRouter();
  const [clienteNome, setClienteNome] = useState("");
  const [clienteCelular, setClienteCelular] = useState("");
  const [clienteEmail, setClienteEmail] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [negociacaoId, setNegociacaoId] = useState("");
  const [buscaCliente, setBuscaCliente] = useState("");
  const [clientesEncontrados, setClientesEncontrados] = useState<
    { id: string; nome: string; celular: string; email: string }[]
  >([]);
  const [buscandoClientes, setBuscandoClientes] = useState(false);
  const [clientesBuscados, setClientesBuscados] = useState(false);
  const [placa, setPlaca] = useState("");
  const [data, setData] = useState(dataPadrao);
  const [base, setBase] = useState(bases[0]?.id ?? "");
  const [uf, setUf] = useState(ufs[0] ?? "");
  const [tipo, setTipo] = useState<TipoVeiculo>("carro");
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [ano, setAno] = useState("");
  const [valor, setValor] = useState("");
  const valorRef = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<CotacaoResult | null>(null);
  const [registroId, setRegistroId] = useState<string | null>(null);
  const [numeroRegistro, setNumeroRegistro] = useState<number | null>(null);
  const [linkProposta, setLinkProposta] = useState<string | null>(null);
  const [cotacaoConcluida, setCotacaoConcluida] = useState<CotacaoConcluida | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [etapa, setEtapa] = useState<EtapaNegociacao | "conclusao">("dados");
  const [reabrindoCotacao, setReabrindoCotacao] = useState(false);
  const [planoSelecionado, setPlanoSelecionado] = useState("");
  const [adicionaisSelecionados, setAdicionaisSelecionados] = useState<Record<string, string[]>>({});
  const [cupomSelecionado, setCupomSelecionado] = useState<CupomSelecionado>("");
  const [adesoes, setAdesoes] = useState<Record<string, string>>({});
  const [ajustesPendentes, setAjustesPendentes] = useState(false);
  const [recalculando, setRecalculando] = useState(false);
  const [marcasFipe, setMarcasFipe] = useState<OpcaoFipe[]>([]);
  const [modelosFipe, setModelosFipe] = useState<OpcaoFipe[]>([]);
  const [anosFipe, setAnosFipe] = useState<OpcaoFipe[]>([]);
  const [carregandoMarcas, setCarregandoMarcas] = useState(true);
  const [carregandoModelos, setCarregandoModelos] = useState(false);
  const [carregandoAnos, setCarregandoAnos] = useState(false);
  const [buscandoValorFipe, setBuscandoValorFipe] = useState(false);
  const [tentativasFipe, setTentativasFipe] = useState({
    marcas: 0,
    modelos: 0,
    anos: 0,
    valor: 0,
  });
  const [erroFipe, setErroFipe] = useState<string | null>(null);
  const [rascunhoId, setRascunhoId] = useState<string | null>(null);
  const [rascunhoCarregando, setRascunhoCarregando] = useState(
    Boolean(idRascunhoInicial || cotacaoParaRetomarId),
  );
  const [rascunhoEncontrado, setRascunhoEncontrado] = useState(!idRascunhoInicial);
  const [rascunhoPronto, setRascunhoPronto] = useState(
    !idRascunhoInicial && !cotacaoParaRetomarId,
  );
  const [rascunhoStatus, setRascunhoStatus] = useState<
    "sem_alteracoes" | "salvando" | "salvo" | "erro"
  >("sem_alteracoes");
  const [rascunhoAtualizadoEm, setRascunhoAtualizadoEm] = useState<string | null>(null);
  const [erroRascunho, setErroRascunho] = useState<string | null>(null);
  const [assinaturaRascunhoSalva, setAssinaturaRascunhoSalva] = useState<string | null>(null);
  const valorEditadoManualmente = useRef(false);
  const requisicaoAjusteId = useRef(0);
  const buscaClienteRequestId = useRef(0);
  const dadosRascunhoRef = useRef<DadosNegociacaoRascunho | null>(null);
  const filaSalvamentoRascunhoRef = useRef<Promise<void>>(Promise.resolve());

  const payload = useMemo<PayloadNegociacao>(() => {
    const valorFipe = reaisParaCentavos(valor);
    const anoModelo = resolverAnoModelo(ano, data);
    const entrada: PayloadNegociacao = {
      placa,
      data,
      base,
      uf,
      tipo,
      marca,
      modelo,
      ano_modelo: anoModelo,
      valor_fipe_centavos: valorFipe,
    };
    if (clienteNome.trim() && clienteCelular.trim() && clienteEmail.trim()) {
      entrada.cliente = {
        nome: clienteNome,
        celular: clienteCelular,
        email: clienteEmail,
      };
    }
    if (planoSelecionado) {
      entrada.plano = planoSelecionado;
    }

    const adicionais = Object.fromEntries(
      Object.entries(adicionaisSelecionados).filter(([, ids]) => ids.length > 0),
    );
    if (Object.keys(adicionais).length > 0) {
      entrada.adicionais = adicionais;
    }

    const cupomPct = cupomParaPercentual(cupomSelecionado);
    if (cupomPct !== undefined) {
      entrada.cupom_pct = cupomPct;
    }

    const adesoesEmCentavos: Record<string, number> = {};
    for (const [plano, valorAdesao] of Object.entries(adesoes)) {
      if (!valorAdesao.trim()) {
        continue;
      }
      const centavos = reaisParaCentavos(valorAdesao);
      if (centavos !== null) {
        adesoesEmCentavos[plano] = centavos;
      }
    }
    if (Object.keys(adesoesEmCentavos).length > 0) {
      entrada.adesoes = adesoesEmCentavos;
    }

    return entrada;
  }, [
    adicionaisSelecionados,
    adesoes,
    ano,
    base,
    clienteCelular,
    clienteEmail,
    clienteNome,
    placa,
    cupomSelecionado,
    data,
    marca,
    modelo,
    planoSelecionado,
    tipo,
    uf,
    valor,
  ]);
  const dadosRascunho = useMemo<DadosNegociacaoRascunho>(
    () => ({
      clienteNome,
      clienteCelular,
      clienteEmail,
      clienteId,
      negociacaoId,
      placa,
      data,
      base,
      uf,
      tipo,
      marca,
      modelo,
      ano,
      valor,
      etapa: etapa === "planos" ? "planos" : "dados",
      reabrindoCotacao,
      planoSelecionado,
      adicionaisSelecionados,
      cupomSelecionado,
      adesoes,
    }),
    [
      adicionaisSelecionados,
      adesoes,
      ano,
      base,
      clienteCelular,
      clienteEmail,
      clienteNome,
      clienteId,
      negociacaoId,
      placa,
      cupomSelecionado,
      data,
      etapa,
      reabrindoCotacao,
      marca,
      modelo,
      planoSelecionado,
      tipo,
      uf,
      valor,
    ],
  );
  const rascunhoTemConteudo = Boolean(
    etapa === "planos" ||
    clienteNome.trim() ||
    clienteCelular.trim() ||
    clienteEmail.trim() ||
      placa.trim() ||
      marca.trim() ||
      modelo.trim() ||
      ano.trim() ||
      valor.trim() ||
      data !== dataPadrao ||
      base !== (bases[0]?.id ?? "") ||
      uf !== (ufs[0] ?? "") ||
      tipo !== "carro",
  );
  const deveSalvarRascunho = rascunhoTemConteudo || rascunhoId !== null;
  const temAlteracoesRascunho =
    etapa !== "conclusao" &&
    deveSalvarRascunho &&
    JSON.stringify(dadosRascunho) !== assinaturaRascunhoSalva;
  const rascunhoStatusAtual =
    rascunhoStatus === "salvando"
      ? "salvando"
      : rascunhoStatus === "erro" && temAlteracoesRascunho
        ? "erro"
        : temAlteracoesRascunho
          ? "alteracoes_pendentes"
          : deveSalvarRascunho
            ? "salvo"
            : "sem_alteracoes";
  const adesaoInvalida = useMemo(
    () =>
      Object.values(adesoes).some(
        (valorAdesao) =>
          valorAdesao.trim().length > 0 && reaisParaCentavos(valorAdesao) === null,
      ),
    [adesoes],
  );
  const ajustesBloqueados = registroId !== null || enviando;

  const marcaSelecionada = useMemo(
    () => marcasFipe.find((opcao) => mesmaOpcao(opcao.name, marca)),
    [marca, marcasFipe],
  );
  const modeloSelecionado = useMemo(
    () => modelosFipe.find((opcao) => mesmaOpcao(opcao.name, modelo)),
    [modelo, modelosFipe],
  );
  const anoSelecionado = useMemo(
    () =>
      anosFipe.find(
        (opcao) =>
          mesmaOpcao(opcao.name, ano) ||
          (ehAnoZeroKm(ano) &&
            ehAnoZeroKm(opcao.name) &&
            combustivelDoAno(opcao.name) === combustivelDoAno(ano)),
      ),
    [ano, anosFipe],
  );

  useEffect(() => {
    let ativo = true;

    listarMarcasFipe(TIPOS_FIPE[tipo])
      .then((opcoes) => {
        if (ativo) {
          setMarcasFipe(opcoes);
        }
      })
      .catch((erroConsulta: unknown) => {
        if (ativo) {
          setErroFipe(mensagemErroFipe(erroConsulta));
          setMarcasFipe([]);
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregandoMarcas(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [tentativasFipe.marcas, tipo]);

  useEffect(() => {
    let ativo = true;

    if (!marcaSelecionada) {
      return () => {
        ativo = false;
      };
    }

    listarModelosFipe(TIPOS_FIPE[tipo], marcaSelecionada.code)
      .then((opcoes) => {
        if (ativo) {
          setModelosFipe(opcoes);
        }
      })
      .catch((erroConsulta: unknown) => {
        if (ativo) {
          setErroFipe(mensagemErroFipe(erroConsulta));
          setModelosFipe([]);
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregandoModelos(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [marcaSelecionada, tentativasFipe.modelos, tipo]);

  useEffect(() => {
    let ativo = true;

    if (!marcaSelecionada || !modeloSelecionado) {
      return () => {
        ativo = false;
      };
    }

    listarAnosFipe(TIPOS_FIPE[tipo], marcaSelecionada.code, modeloSelecionado.code)
      .then((opcoes) => {
        if (ativo) {
          setAnosFipe(opcoes);
          setAno((atual) => {
            const rotulo = rotuloAnoFipe(atual);
            return opcoes.some((opcao) => mesmaOpcao(opcao.name, rotulo)) ? rotulo : atual;
          });
        }
      })
      .catch((erroConsulta: unknown) => {
        if (ativo) {
          setErroFipe(mensagemErroFipe(erroConsulta));
          setAnosFipe([]);
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregandoAnos(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [marcaSelecionada, modeloSelecionado, tentativasFipe.anos, tipo]);

  useEffect(() => {
    let ativo = true;

    if (!marcaSelecionada || !modeloSelecionado || !anoSelecionado) {
      return () => {
        ativo = false;
      };
    }

    buscarValorFipe(
      TIPOS_FIPE[tipo],
      marcaSelecionada.code,
      modeloSelecionado.code,
      anoSelecionado.code,
    )
      .then((dados) => {
        if (ativo && !valorEditadoManualmente.current) {
          setValor(formatarReaisDigitando(dados.price));
        }
      })
      .catch((erroConsulta: unknown) => {
        if (ativo) {
          setErroFipe(mensagemErroFipe(erroConsulta));
        }
      })
      .finally(() => {
        if (ativo) {
          setBuscandoValorFipe(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [anoSelecionado, marcaSelecionada, modeloSelecionado, tentativasFipe.valor, tipo]);

  useEffect(() => {
    if (!idRascunhoInicial) {
      return;
    }

    const rascunhoIdInicial = idRascunhoInicial;
    let ativo = true;

    async function carregarDadosRascunho() {
      try {
        const rascunho = await buscarRascunhoNoServidor(rascunhoIdInicial);
        if (!ativo) {
          return;
        }
        if (!rascunho) {
          setRascunhoEncontrado(false);
          setRascunhoStatus("sem_alteracoes");
          return;
        }

        const dados = rascunho.dados;
        setRascunhoEncontrado(true);
        setRascunhoId(rascunho.id);
        setRascunhoAtualizadoEm(rascunho.atualizadoEm);
        setAssinaturaRascunhoSalva(JSON.stringify(dados));
        setClienteNome(dados.clienteNome);
        setClienteCelular(formatarCelularDigitando(dados.clienteCelular));
        setClienteEmail(dados.clienteEmail);
        setClienteId(dados.clienteId);
        setNegociacaoId(dados.negociacaoId);
        setBuscaCliente(dados.clienteId ? dados.clienteNome : "");
        setPlaca(dados.placa);
        setData(dados.data);
        setBase(dados.base);
        setUf(dados.uf);
        setTipo(dados.tipo);
        setMarca(dados.marca);
        setModelo(dados.modelo);
        setAno(rotuloAnoFipe(dados.ano));
        setValor(dados.valor);
        setPlanoSelecionado(dados.planoSelecionado);
        setAdicionaisSelecionados(dados.adicionaisSelecionados);
        setCupomSelecionado(dados.cupomSelecionado);
        setAdesoes(dados.adesoes);
        setReabrindoCotacao(dados.reabrindoCotacao);
        setErroRascunho(null);
        valorEditadoManualmente.current = Boolean(dados.valor);

        if (dados.etapa === "planos") {
          const resposta = await fetch("/api/cotacoes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payloadDoRascunho(dados)),
          });
          const corpo = (await resposta.json()) as CotacaoResult & {
            error?: { message?: string };
          };
          if (!ativo) {
            return;
          }
          if (!resposta.ok && "error" in corpo && corpo.error?.message) {
            setErro(corpo.error.message);
            setEtapa("dados");
          } else {
            setResultado(corpo);
            setEtapa("planos");
          }
        } else {
          setEtapa("dados");
        }

        setAjustesPendentes(false);
        setRascunhoStatus("salvo");
      } catch (erroConsulta: unknown) {
        if (ativo) {
          setRascunhoEncontrado(false);
          setRascunhoStatus("erro");
          setErroRascunho(
            erroConsulta instanceof Error
              ? erroConsulta.message
              : "Não foi possível recuperar o rascunho.",
          );
        }
      } finally {
        if (ativo) {
          setRascunhoCarregando(false);
          setRascunhoPronto(true);
        }
      }
    }

    void carregarDadosRascunho();
    return () => {
      ativo = false;
    };
  }, [idRascunhoInicial]);

  useEffect(() => {
    if (!cotacaoParaRetomarId || idRascunhoInicial) {
      return;
    }

    let ativo = true;
    const cotacaoId = cotacaoParaRetomarId;

    async function carregarCotacaoSemPlano() {
      try {
        const registro = await buscarCotacaoNoServidor(cotacaoId);
        if (!ativo) {
          return;
        }
        const entrada = registro.snapshot.entrada;
        const resultadoSalvo = registro.snapshot.resultado;
        const negociacaoOriginalId = registro.negociacao_id;
        const clienteOriginalId = registro.cliente_id;
        if (
          registro.status !== "ok" ||
          resultadoSalvo.status !== "ok" ||
          entrada.plano ||
          resultadoSalvo.dados.plano_escolhido ||
          !negociacaoOriginalId ||
          !clienteOriginalId
        ) {
          throw new Error("Esta cotação não pode ser retomada para seleção de plano.");
        }
        if (!entrada.cliente) {
          throw new Error("Esta cotação não contém os dados necessários para retomar o plano.");
        }

        setClienteNome(entrada.cliente.nome);
        setClienteCelular(formatarCelularDigitando(entrada.cliente.celular));
        setClienteEmail(entrada.cliente.email);
        setClienteId(clienteOriginalId);
        setNegociacaoId(negociacaoOriginalId);
        setPlaca(entrada.placa ?? "");
        setData(entrada.data);
        setBase(entrada.base);
        setUf(entrada.uf ?? "");
        setTipo(entrada.tipo);
        setMarca(entrada.marca);
        setModelo(entrada.modelo);
        setAno(entrada.ano_modelo?.toString() ?? "");
        setValor(
          formatarReaisDigitando(
            `${Math.floor(entrada.valor_fipe_centavos / 100)},${String(
              entrada.valor_fipe_centavos % 100,
            ).padStart(2, "0")}`,
          ),
        );
        setPlanoSelecionado("");
        setAdicionaisSelecionados(
          Object.fromEntries(
            resultadoSalvo.dados.planos.map((plano) => [
              plano.plano,
              plano.adicionais_marcados,
            ]),
          ),
        );
        setCupomSelecionado(percentualParaCupom(resultadoSalvo.dados.cupom_pct));
        setAdesoes(
          Object.fromEntries(
            Object.entries(entrada.adesoes ?? {}).map(([plano, centavos]) => [
              plano,
              formatarReais(centavos).replace("R$", "").trim(),
            ]),
          ),
        );
        setResultado(resultadoSalvo);
        setReabrindoCotacao(true);
        setEtapa("planos");
        setAjustesPendentes(false);
        setRascunhoStatus("sem_alteracoes");
        setErroRascunho(null);
        valorEditadoManualmente.current = true;
      } catch (erroConsulta: unknown) {
        if (ativo) {
          setErro(
            erroConsulta instanceof Error
              ? erroConsulta.message
              : "Não foi possível retomar esta cotação.",
          );
        }
      } finally {
        if (ativo) {
          setRascunhoCarregando(false);
          setRascunhoPronto(true);
        }
      }
    }

    void carregarCotacaoSemPlano();
    return () => {
      ativo = false;
    };
  }, [cotacaoParaRetomarId, idRascunhoInicial]);

  useEffect(() => {
    dadosRascunhoRef.current = dadosRascunho;
  }, [dadosRascunho]);

  useEffect(() => {
    function avisarAlteracoesNaoSalvas(event: BeforeUnloadEvent) {
      if (
        !temAlteracoesRascunho &&
        !(rascunhoStatusAtual === "erro" && deveSalvarRascunho)
      ) {
        return;
      }

      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", avisarAlteracoesNaoSalvas);
    return () => {
      window.removeEventListener("beforeunload", avisarAlteracoesNaoSalvas);
    };
  }, [deveSalvarRascunho, rascunhoStatusAtual, temAlteracoesRascunho]);

  useEffect(() => {
    if (
      !ajustesPendentes ||
      !resultado ||
      resultado.status !== "ok" ||
      registroId ||
      adesaoInvalida
    ) {
      return;
    }

    let ativo = true;
    let controlador: AbortController | null = null;
    const requisicaoId = requisicaoAjusteId.current + 1;
    requisicaoAjusteId.current = requisicaoId;

    const temporizador = setTimeout(async () => {
      controlador = new AbortController();
      setRecalculando(true);
      setErro(null);

      try {
        const resposta = await fetch("/api/cotacoes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controlador.signal,
        });
        const corpo = (await resposta.json()) as CotacaoResult & {
          error?: { message?: string };
        };
        if (!ativo || requisicaoAjusteId.current !== requisicaoId) {
          return;
        }
        if (!resposta.ok && "error" in corpo && corpo.error?.message) {
          setErro(corpo.error.message);
          return;
        }
        if (corpo.status === "erro") {
          setErro(corpo.mensagem);
          return;
        }
        if (!resposta.ok) {
          setErro("Não foi possível atualizar os valores da cotação.");
          return;
        }

        setResultado(corpo);
        setAjustesPendentes(false);
      } catch {
        if (ativo && !controlador.signal.aborted) {
          setErro("Não foi possível atualizar os valores da cotação.");
        }
      } finally {
        if (ativo && requisicaoAjusteId.current === requisicaoId) {
          setRecalculando(false);
        }
      }
    }, 350);

    return () => {
      ativo = false;
      clearTimeout(temporizador);
      controlador?.abort();
    };
  }, [adesaoInvalida, ajustesPendentes, payload, registroId, resultado]);

  function limparResultadoAnterior() {
    requisicaoAjusteId.current += 1;
    setResultado(null);
    setCotacaoConcluida(null);
    setRegistroId(null);
    setNumeroRegistro(null);
    setErro(null);
    setPlanoSelecionado("");
    setAdicionaisSelecionados({});
    setCupomSelecionado("");
    setAdesoes({});
    setAjustesPendentes(false);
    setRecalculando(false);
  }

  function limparFormularioParaNovaCotacao() {
    buscaClienteRequestId.current += 1;
    setBuscandoClientes(false);
    setClienteNome("");
    setClienteCelular("");
    setClienteEmail("");
    setClienteId("");
    setNegociacaoId("");
    setReabrindoCotacao(false);
    setBuscaCliente("");
    setClientesEncontrados([]);
    setClientesBuscados(false);
    setPlaca("");
    setData(dataPadrao);
    setBase(bases[0]?.id ?? "");
    setUf(ufs[0] ?? "");
    if (tipo !== "carro") {
      setTipo("carro");
      setMarcasFipe([]);
      setCarregandoMarcas(true);
    }
    setMarca("");
    setModelo("");
    setAno("");
    setValor("");
    setModelosFipe([]);
    setAnosFipe([]);
    setCarregandoModelos(false);
    setCarregandoAnos(false);
    setBuscandoValorFipe(false);
    setErroFipe(null);
    valorEditadoManualmente.current = false;
  }

  async function buscarClientes() {
    const termo = buscaCliente.trim();
    if (termo.length < 2) {
      setErro("Digite pelo menos 2 caracteres para buscar um cliente.");
      return;
    }

    const requestId = ++buscaClienteRequestId.current;
    setBuscandoClientes(true);
    setErro(null);
    try {
      const resposta = await fetch(`/api/clientes?q=${encodeURIComponent(termo)}`);
      const corpo = (await resposta.json()) as {
        clientes?: { id: string; nome: string; celular: string; email: string }[];
        error?: { message?: string };
      };
      if (!resposta.ok) {
        throw new Error(corpo.error?.message ?? "Não foi possível buscar os clientes.");
      }
      if (requestId !== buscaClienteRequestId.current) {
        return;
      }
      setClientesEncontrados(corpo.clientes ?? []);
      setClientesBuscados(true);
    } catch (error) {
      if (requestId !== buscaClienteRequestId.current) {
        return;
      }
      setErro(error instanceof Error ? error.message : "Não foi possível buscar os clientes.");
    } finally {
      if (requestId === buscaClienteRequestId.current) {
        setBuscandoClientes(false);
      }
    }
  }

  function selecionarCliente(cliente: {
    id: string;
    nome: string;
    celular: string;
    email: string;
  }) {
    buscaClienteRequestId.current += 1;
    setBuscandoClientes(false);
    setErro(null);
    setClienteId(cliente.id);
    setClienteNome(cliente.nome);
    setClienteCelular(formatarCelularDigitando(cliente.celular));
    setClienteEmail(cliente.email);
    setBuscaCliente(cliente.nome);
    setClientesEncontrados([]);
    setClientesBuscados(false);
  }

  function limparClienteSelecionado() {
    buscaClienteRequestId.current += 1;
    setBuscandoClientes(false);
    setClienteId("");
    setClienteNome("");
    setClienteCelular("");
    setClienteEmail("");
    setBuscaCliente("");
    setClientesEncontrados([]);
    setClientesBuscados(false);
  }

  async function persistirLead(): Promise<{ id: string; clienteId: string }> {
    buscaClienteRequestId.current += 1;
    setBuscandoClientes(false);
    const resposta = await fetch(
      negociacaoId ? `/api/negociacoes/${negociacaoId}` : "/api/negociacoes",
      {
        method: negociacaoId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cliente_id: clienteId || null, cotacao: payload }),
      },
    );
    const corpo = (await resposta.json()) as {
      negociacao?: { id: string; cliente_id: string };
      error?: { message?: string };
    };
    if (!resposta.ok || !corpo.negociacao) {
      throw new Error(corpo.error?.message ?? "Não foi possível salvar o lead.");
    }

    setNegociacaoId(corpo.negociacao.id);
    setClienteId(corpo.negociacao.cliente_id);
    setBuscaCliente(clienteNome);
    setClientesEncontrados([]);
    setClientesBuscados(false);
    return {
      id: corpo.negociacao.id,
      clienteId: corpo.negociacao.cliente_id,
    };
  }

  function marcarAjustesPendentes() {
    requisicaoAjusteId.current += 1;
    setRecalculando(false);
    setAjustesPendentes(true);
    setErro(null);
  }

  function selecionarPlano(plano: string) {
    if (ajustesBloqueados) {
      return;
    }
    setPlanoSelecionado((atual) => (atual === plano ? "" : plano));
    marcarAjustesPendentes();
  }

  function alternarAdicional(plano: string, adicional: string) {
    if (ajustesBloqueados) {
      return;
    }
    setAdicionaisSelecionados((atuais) => {
      const selecionados = atuais[plano] ?? [];
      const atualizados = selecionados.includes(adicional)
        ? selecionados.filter((item) => item !== adicional)
        : [...selecionados, adicional];
      return { ...atuais, [plano]: atualizados };
    });
    marcarAjustesPendentes();
  }

  function alterarAdesao(plano: string, valor: string) {
    if (ajustesBloqueados) {
      return;
    }
    setAdesoes((atuais) => ({ ...atuais, [plano]: valor }));
    marcarAjustesPendentes();
  }

  function alterarMarca(valor: string) {
    const opcao = marcasFipe.find((item) => mesmaOpcao(item.name, valor));
    const proximaMarca = opcao?.name ?? valor;
    if (proximaMarca === marca) {
      return;
    }

    limparResultadoAnterior();
    setMarca(proximaMarca);
    setModelo("");
    setAno("");
    setValor("");
    setCarregandoModelos(Boolean(opcao));
    setCarregandoAnos(false);
    setBuscandoValorFipe(false);
    setModelosFipe([]);
    setAnosFipe([]);
    setErroFipe(null);
    valorEditadoManualmente.current = false;
  }

  function alterarModelo(valor: string) {
    const opcao = modelosFipe.find((item) => mesmaOpcao(item.name, valor));
    const proximoModelo = opcao?.name ?? valor;
    if (proximoModelo === modelo) {
      return;
    }

    limparResultadoAnterior();
    setModelo(proximoModelo);
    setAno("");
    setValor("");
    setCarregandoAnos(Boolean(opcao));
    setBuscandoValorFipe(false);
    setAnosFipe([]);
    setErroFipe(null);
    valorEditadoManualmente.current = false;
  }

  function alterarAno(valor: string) {
    const rotulo = rotuloAnoFipe(valor);
    const opcao = anosFipe.find(
      (item) =>
        mesmaOpcao(item.name, rotulo) ||
        (ehAnoZeroKm(valor) && ehAnoZeroKm(item.name) && combustivelDoAno(item.name) === combustivelDoAno(rotulo)),
    );
    const proximoAno = opcao?.name ?? rotulo;
    if (proximoAno === ano) {
      return;
    }

    limparResultadoAnterior();
    setAno(proximoAno);
    setValor("");
    setBuscandoValorFipe(Boolean(opcao));
    setErroFipe(null);
    valorEditadoManualmente.current = false;
  }

  function tentarNovamenteFipe() {
    setErroFipe(null);
    if (marcaSelecionada && modeloSelecionado && anoSelecionado) {
      setBuscandoValorFipe(true);
      setTentativasFipe((atual) => ({ ...atual, valor: atual.valor + 1 }));
    } else if (marcaSelecionada && modeloSelecionado) {
      setCarregandoAnos(true);
      setTentativasFipe((atual) => ({ ...atual, anos: atual.anos + 1 }));
    } else if (marcaSelecionada) {
      setCarregandoModelos(true);
      setTentativasFipe((atual) => ({ ...atual, modelos: atual.modelos + 1 }));
    } else {
      setCarregandoMarcas(true);
      setTentativasFipe((atual) => ({ ...atual, marcas: atual.marcas + 1 }));
    }
  }

  function aoDigitarValor(event: ChangeEvent<HTMLInputElement>) {
    limparResultadoAnterior();
    const bruto = event.target.value;
    const caret = event.target.selectionStart ?? bruto.length;
    const significativosAntes = bruto.slice(0, caret).replace(/[^\d,]/g, "").length;
    const formatado = formatarReaisDigitando(bruto);
    setValor(formatado);
    valorEditadoManualmente.current = true;

    requestAnimationFrame(() => {
      const campo = valorRef.current;
      if (!campo) {
        return;
      }
      const posicao = posicaoCursorReais(formatado, significativosAntes);
      campo.setSelectionRange(posicao, posicao);
    });
  }

  async function cotar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setResultado(null);

    if (!clienteNome.trim() || !clienteCelular.trim() || !clienteEmail.trim()) {
      setErro("Informe o nome, celular e e-mail do cliente.");
      return;
    }
    if (!/^(?:[A-Z]{3}\d{4}|[A-Z]{3}\d[A-Z0-9]\d{2})$/.test(placa)) {
      setErro("Informe uma placa válida, no formato ABC1D23.");
      return;
    }
    if (!base) {
      setErro("Selecione uma base.");
      return;
    }
    if (!uf) {
      setErro("Selecione o estado de circulação.");
      return;
    }
    if (payload.valor_fipe_centavos === null) {
      setErro("Informe o valor FIPE em reais.");
      return;
    }
    if (
      payload.ano_modelo === undefined ||
      !Number.isInteger(payload.ano_modelo) ||
      payload.ano_modelo < 1900 ||
      payload.ano_modelo > 2100
    ) {
      setErro("Informe um ano-modelo válido.");
      return;
    }

    setEnviando(true);
    try {
      if (!reabrindoCotacao) {
        await persistirLead();
      }
      const resposta = await fetch("/api/cotacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const corpo = (await resposta.json()) as CotacaoResult & { error?: { message?: string } };
      if (!resposta.ok && "error" in corpo && corpo.error?.message) {
        setErro(corpo.error.message);
        return;
      }
      if (corpo.status === "erro") {
        setErro(corpo.mensagem);
        return;
      }
      setResultado(corpo);
      if (corpo.status === "ok") {
        setPlanoSelecionado(corpo.dados.plano_escolhido ?? "");
        setAdicionaisSelecionados(
          Object.fromEntries(
            corpo.dados.planos.map((plano) => [plano.plano, plano.adicionais_marcados]),
          ),
        );
        setCupomSelecionado(percentualParaCupom(corpo.dados.cupom_pct));
      }
      setAjustesPendentes(false);
      setEtapa("planos");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível cotar agora.");
    } finally {
      setEnviando(false);
    }
  }

  async function confirmar() {
    if (!resultado || resultado.status === "erro") {
      setErro("Gere a cotação antes de concluir a negociação.");
      return;
    }
    if (reabrindoCotacao && !planoSelecionado) {
      setErro("Selecione um plano antes de gravar a nova versão da cotação.");
      return;
    }
    if (ajustesPendentes || recalculando) {
      setErro("Atualize os valores antes de gerar a cotação.");
      return;
    }
    if (!clienteNome.trim() || !clienteCelular.trim() || !clienteEmail.trim()) {
      setErro("Informe o nome, celular e e-mail do cliente.");
      setEtapa("dados");
      return;
    }
    if (adesaoInvalida) {
      setErro("Informe um valor válido para a adesão combinada.");
      return;
    }
    if (payload.valor_fipe_centavos === null) {
      setErro("Informe o valor FIPE em reais.");
      return;
    }
    const entradaConcluida: CotacaoInput = {
      ...payload,
      valor_fipe_centavos: payload.valor_fipe_centavos,
    };

    const removerRascunhoSalvo = rascunhoId !== null;
    setEnviando(true);
    setErro(null);
    try {
      if (reabrindoCotacao && (!negociacaoId || !clienteId)) {
        throw new Error("Não foi possível localizar a negociação original desta cotação.");
      }
      const lead = reabrindoCotacao
        ? { id: negociacaoId, clienteId }
        : await persistirLead();
      const resposta = await fetch("/api/cotacoes/confirmar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          cotacao: payload,
          cliente_id: lead.clienteId,
          negociacao_id: lead.id,
        }),
      });
      const corpo = (await resposta.json()) as {
        registro?: { id: string; numero: number } | null;
        link_publico?: string;
        error?: { message?: string };
      };
      if (!resposta.ok || !corpo.registro) {
        setErro(corpo.error?.message ?? "A cotação não foi gravada.");
        return;
      }
      setRegistroId(corpo.registro.id);
      setNumeroRegistro(corpo.registro.numero);
      setLinkProposta(corpo.link_publico ?? null);
      setCotacaoConcluida({ entrada: entradaConcluida, resultado });
      limparFormularioParaNovaCotacao();
      try {
        await filaSalvamentoRascunhoRef.current;
        if (removerRascunhoSalvo && rascunhoId) {
         await removerRascunhoDoServidor(rascunhoId);
        }
        setRascunhoId(null);
        setRascunhoAtualizadoEm(null);
        setRascunhoStatus("sem_alteracoes");
        setErroRascunho(null);
      } catch (erroRemocao: unknown) {
        setRascunhoStatus("erro");
        setErroRascunho(
          erroRemocao instanceof Error
            ? `Cotação salva, mas o rascunho não foi removido: ${erroRemocao.message}`
            : "Cotação salva, mas não foi possível remover o rascunho.",
        );
      }
      setEtapa("conclusao");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "A cotação não foi gravada.");
    } finally {
      setEnviando(false);
    }
  }

  async function salvarRascunhoManualmente() {
    if (!rascunhoPronto || !deveSalvarRascunho || etapa === "conclusao") {
      return;
    }

    const dadosSalvos = dadosRascunho;
    const assinaturaSalva = JSON.stringify(dadosSalvos);
    setRascunhoStatus("salvando");
    setErroRascunho(null);
    try {
      const rascunho = await enfileirarSalvamentoRascunho(
        filaSalvamentoRascunhoRef,
        dadosSalvos,
        rascunhoId,
      );
      setAssinaturaRascunhoSalva(assinaturaSalva);
      setRascunhoId(rascunho.id);
      setRascunhoAtualizadoEm(rascunho.atualizadoEm);
      setRascunhoStatus("salvo");
    } catch (erroSalvamento: unknown) {
      setRascunhoStatus("erro");
      setErroRascunho(
        erroSalvamento instanceof Error
          ? erroSalvamento.message
          : "Não foi possível salvar o rascunho.",
      );
    }
  }

  function voltarAoFunil() {
    const naoSalvo = temAlteracoesRascunho;
    if (
      naoSalvo &&
      !window.confirm("Há alterações não salvas. Deseja sair sem salvar o rascunho?")
    ) {
      return;
    }
    router.push("/negociacoes/funil");
  }

  function iniciarNovaNegociacao() {
    limparFormularioParaNovaCotacao();
    setResultado(null);
    setCotacaoConcluida(null);
    setRegistroId(null);
    setNumeroRegistro(null);
    setPlanoSelecionado("");
    setAdicionaisSelecionados({});
    setCupomSelecionado("");
    setAdesoes({});
    setAjustesPendentes(false);
    setEtapa("dados");
    setRascunhoId(null);
    setRascunhoAtualizadoEm(null);
    setRascunhoStatus("sem_alteracoes");
    setAssinaturaRascunhoSalva(null);
    setErroRascunho(null);
    setErro(null);
    setRegistroId(null);
    setNumeroRegistro(null);
    setLinkProposta(null);
  }

  if (idRascunhoInicial && !rascunhoCarregando && !rascunhoEncontrado) {
    return (
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-zinc-950">
          {erroRascunho ? "Rascunho indisponível" : "Nenhum rascunho salvo"}
        </h2>
        <p
          role={erroRascunho ? "alert" : undefined}
          className={`mt-2 text-sm ${
            erroRascunho ? "text-amber-900" : "text-zinc-600"
          }`}
        >
          {erroRascunho ??
            "Não há uma negociação em andamento para retomar. Você pode iniciar uma nova negociação."}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/negociacoes/funil"
            className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            Voltar ao funil
          </Link>
          <Link
            href="/negociacoes/nova"
            className="rounded-xl bg-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Iniciar nova negociação
          </Link>
        </div>
      </section>
    );
  }

  const etapasDoFluxo = [
    {
      id: "dados",
      titulo: "Dados do veículo",
      descricao: "Identificação e FIPE",
      icone: faCarSide,
    },
    {
      id: "planos",
      titulo: "Comparar planos",
      descricao: "Escolhas e valores",
      icone: faListCheck,
    },
    {
      id: "conclusao",
      titulo: "Concluir",
      descricao: "Cotação registrada",
      icone: faCircleCheck,
    },
  ] as const;
  const indiceEtapaAtual = etapasDoFluxo.findIndex((item) => item.id === etapa);
  const resultadoConcluido = cotacaoConcluida?.resultado;
  const planoConcluido =
    resultadoConcluido?.status === "ok"
      ? resultadoConcluido.dados.planos.find(
          (plano) =>
            plano.plano === resultadoConcluido.dados.plano_escolhido || plano.selecionado,
        ) ?? null
      : null;
  const entradaConcluida = cotacaoConcluida?.entrada;
  const estadoConcluido = nomeEstado(entradaConcluida?.uf);
  const regionalConcluida =
    resultadoConcluido?.status === "ok"
      ? resultadoConcluido.dados.regional.nome
      : resultadoConcluido?.status === "fora_da_tabela"
        ? resultadoConcluido.regional
        : null;
  const validadeConcluida =
    resultadoConcluido?.status === "ok"
      ? resultadoConcluido.dados.valida_ate
      : resultadoConcluido?.status === "fora_da_tabela"
        ? resultadoConcluido.valida_ate
        : null;
  const codigoPropostaConcluida = codigoDaProposta(linkProposta);
  const adicionaisConcluidos =
    planoConcluido?.adicionais.filter((adicional) => adicional.marcado) ?? [];
  const detalhesVeiculoConcluido = [
    entradaConcluida?.tipo === "carro"
      ? "Carro"
      : entradaConcluida?.tipo === "moto"
        ? "Moto"
        : entradaConcluida?.tipo === "caminhao"
          ? "Caminhão"
          : null,
    entradaConcluida?.ano_modelo ? `Ano-modelo ${entradaConcluida.ano_modelo}` : null,
    entradaConcluida?.placa ? `Placa ${entradaConcluida.placa}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <nav aria-label="Etapas da negociação">
        <ol className="grid gap-3 sm:grid-cols-3">
          {etapasDoFluxo.map((item, indice) => {
            const atual = item.id === etapa;
            const concluida = indice < indiceEtapaAtual;
            return (
              <li
                key={item.id}
                aria-current={atual ? "step" : undefined}
                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                  atual
                    ? "border-[#0b6fd6] bg-blue-50"
                    : concluida
                      ? "border-blue-100 bg-white"
                      : "border-zinc-200 bg-white"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    atual || concluida
                      ? "bg-[#0b6fd6] text-white"
                      : "bg-zinc-100 text-zinc-500"
                  }`}
                >
                  <FontAwesomeIcon
                    icon={concluida ? faCircleCheck : item.icone}
                    aria-hidden="true"
                  />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-zinc-900">
                    {item.titulo}
                  </span>
                  <span className="block text-sm text-zinc-600">{item.descricao}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      {rascunhoCarregando ? (
        <div
          role="status"
          className="rounded-3xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600 shadow-sm"
        >
          {cotacaoParaRetomarId ? "Carregando a cotação..." : "Recuperando seu rascunho..."}
        </div>
      ) : null}

      {!rascunhoCarregando && etapa === "dados" ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
          <form onSubmit={cotar} className="space-y-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <fieldset className="min-w-0 space-y-4">
          <legend className="flex items-center gap-2 text-lg font-semibold text-zinc-950">
            <FontAwesomeIcon icon={faUser} className="text-[#0b6fd6]" aria-hidden="true" />
            Dados do cliente
          </legend>
              <div className="rounded-2xl bg-blue-50/70 p-4">
                <label
                  htmlFor="buscar-cliente"
                  className="block text-sm font-medium text-zinc-800"
                >
                  Buscar cliente cadastrado por nome, celular ou e-mail
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="buscar-cliente"
                    value={buscaCliente}
                    disabled={enviando}
                    onChange={(event) => {
                      buscaClienteRequestId.current += 1;
                      setBuscandoClientes(false);
                      setBuscaCliente(event.target.value);
                      setClientesBuscados(false);
                      setClientesEncontrados([]);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void buscarClientes();
                      }
                    }}
                    maxLength={100}
                    placeholder="Digite para buscar"
                    className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => void buscarClientes()}
                    disabled={buscandoClientes || enviando}
                    className="rounded-xl bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    <FontAwesomeIcon icon={faMagnifyingGlass} className="mr-2" aria-hidden="true" />
                    {buscandoClientes ? "Buscando..." : "Buscar"}
                  </button>
                </div>
                {clienteId ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-zinc-700">
                      Cliente vinculado: <strong>{clienteNome}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={limparClienteSelecionado}
                      className="text-sm font-semibold text-[#0b6fd6] hover:underline"
                    >
                      Trocar cliente
                    </button>
                  </div>
                ) : null}
                {clientesEncontrados.length > 0 ? (
                  <ul className="mt-3 max-h-52 space-y-1 overflow-y-auto">
                    {clientesEncontrados.map((cliente) => (
                      <li key={cliente.id}>
                        <button
                          type="button"
                          onClick={() => selecionarCliente(cliente)}
                          className="w-full rounded-xl bg-white px-3 py-2 text-left text-sm hover:bg-blue-100"
                        >
                          <span className="block font-semibold text-zinc-900">{cliente.nome}</span>
                          <span className="mt-0.5 block text-sm text-zinc-600">
                            {formatarCelularDigitando(cliente.celular) || cliente.celular} · {cliente.email}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {!buscandoClientes &&
                clientesBuscados &&
                !clienteId &&
                buscaCliente.trim().length >= 2 &&
                clientesEncontrados.length === 0 ? (
                  <p className="mt-2 text-sm text-zinc-600">
                    Nenhum resultado exibido. Use os campos abaixo para informar um novo cliente.
                  </p>
                ) : null}
              </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-base font-medium text-zinc-700">
              Nome completo
              <input
                type="text"
                autoComplete="name"
                value={clienteNome}
                onChange={(event) => setClienteNome(event.target.value)}
                readOnly={Boolean(clienteId)}
                maxLength={120}
                placeholder="Nome do cliente"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-base font-normal text-zinc-950"
                required
              />
            </label>
            <label className="block text-base font-medium text-zinc-700">
              Celular
              <input
                type="tel"
                autoComplete="tel"
                value={clienteCelular}
                onChange={(event) => setClienteCelular(formatarCelularDigitando(event.target.value))}
                readOnly={Boolean(clienteId)}
                maxLength={30}
                placeholder="(11) 99999-9999"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-base font-normal text-zinc-950"
                required
              />
            </label>
            <label className="block text-base font-medium text-zinc-700 sm:col-span-2">
              E-mail
              <input
                type="email"
                autoComplete="email"
                value={clienteEmail}
                onChange={(event) => setClienteEmail(event.target.value)}
                readOnly={Boolean(clienteId)}
                maxLength={254}
                placeholder="cliente@exemplo.com"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-base font-normal text-zinc-950"
                required
              />
            </label>
          </div>
        </fieldset>
        <fieldset className="min-w-0 space-y-4">
          <legend className="flex items-center gap-2 text-lg font-semibold text-zinc-950">
            <FontAwesomeIcon icon={faFileCirclePlus} className="text-[#0b6fd6]" aria-hidden="true" />
            Dados da cotação
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-base font-medium text-zinc-700">
              Data
              <input
                type="date"
                value={data}
                onChange={(event) => {
                  limparResultadoAnterior();
                  setData(event.target.value);
                }}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-base font-normal text-zinc-950"
                required
              />
            </label>
            <div className="block text-base font-medium text-zinc-700">
              Base
              <CampoSelect
                id="base"
                ariaLabel="Base"
                value={base}
                options={bases.map((item) => ({ value: item.id, label: item.nome }))}
                onChange={(valorBase) => {
                  limparResultadoAnterior();
                  setBase(valorBase);
                }}
                required
              />
            </div>
            <div className="block text-base font-medium text-zinc-700">
              Estado de circulação
              <CampoSelect
                id="uf"
                ariaLabel="Estado de circulação"
                value={uf}
                options={ufs.map((item) => ({ value: item, label: item }))}
                onChange={(valorUf) => {
                  limparResultadoAnterior();
                  setUf(valorUf);
                }}
                required
              />
            </div>
            <div className="block text-base font-medium text-zinc-700">
              Tipo
              <CampoSelect
                id="tipo"
                ariaLabel="Tipo de veículo"
                value={tipo}
                options={TIPOS_VEICULO}
                onChange={(novoTipo) => {
                  limparResultadoAnterior();
                  setTipo(novoTipo);
                  setMarca("");
                  setModelo("");
                  setAno("");
                  setValor("");
                  setCarregandoMarcas(true);
                  setCarregandoModelos(false);
                  setCarregandoAnos(false);
                  setBuscandoValorFipe(false);
                  setMarcasFipe([]);
                  setModelosFipe([]);
                  setAnosFipe([]);
                  setErroFipe(null);
                  valorEditadoManualmente.current = false;
                }}
              />
            </div>
          </div>
        </fieldset>
        <fieldset className="min-w-0 space-y-4 border-t border-zinc-100 pt-5">
          <legend className="flex items-center gap-2 text-lg font-semibold text-zinc-950">
            <FontAwesomeIcon icon={faCarSide} className="text-[#0b6fd6]" aria-hidden="true" />
            Dados do veículo
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-base font-medium text-zinc-700">
              Placa
              <input
                type="text"
                autoCapitalize="characters"
                autoComplete="off"
                value={placa}
                onChange={(event) => {
                  limparResultadoAnterior();
                  setPlaca(event.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 7));
                }}
                maxLength={7}
                placeholder="ABC1D23"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-base font-normal text-zinc-950"
                required
              />
            </label>
            <label className="block text-base font-medium text-zinc-700">
              Marca
              <CampoAutocomplete
                id="fipe-marca"
                value={marca}
                options={marcasFipe}
                onChange={alterarMarca}
                placeholder="Digite ou selecione a marca"
                required
              />
              {carregandoMarcas ? (
                <span className="mt-1 block text-sm font-normal text-zinc-500">
                  Carregando marcas FIPE...
                </span>
              ) : null}
            </label>
            <label className="block text-base font-medium text-zinc-700">
              Modelo
              <CampoAutocomplete
                id="fipe-modelo"
                value={modelo}
                options={modelosFipe}
                onChange={alterarModelo}
                placeholder="Digite ou selecione o modelo"
                required
              />
              {carregandoModelos ? (
                <span className="mt-1 block text-sm font-normal text-zinc-500">
                  Carregando modelos da marca...
                </span>
              ) : null}
            </label>
            <label className="block text-base font-medium text-zinc-700">
              Ano do modelo
              <CampoAutocomplete
                id="fipe-ano"
                value={ano}
                options={anosFipe}
                onChange={alterarAno}
                inputMode="text"
                placeholder="Digite ou selecione o ano"
                required
              />
              {carregandoAnos ? (
                <span className="mt-1 block text-sm font-normal text-zinc-500">
                  Carregando anos disponíveis...
                </span>
              ) : null}
              {ehAnoZeroKm(ano) && resolverAnoModelo(ano, data) ? (
                <span className="mt-1 block text-sm font-normal text-zinc-500">
                  Zero km entra na cotação com o ano {resolverAnoModelo(ano, data)}.
                </span>
              ) : null}
            </label>
            <label className="block text-base font-medium text-zinc-700">
              Valor FIPE (R$)
              <input
                ref={valorRef}
                value={valor}
                onChange={aoDigitarValor}
                inputMode="decimal"
                placeholder="Ex.: 45.000,00"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-base font-normal text-zinc-950"
                required
              />
              {buscandoValorFipe ? (
                <span className="mt-1 block text-sm font-normal text-zinc-500">
                  Buscando valor FIPE...
                </span>
              ) : null}
            </label>
            {erroFipe ? (
              <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                <p role="alert" className="text-sm font-normal text-amber-700">
                  {erroFipe}
                </p>
                <button
                  type="button"
                  onClick={tentarNovamenteFipe}
                  className="rounded-lg border border-amber-300 px-3 py-1.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-50"
                >
                  Tentar novamente
                </button>
              </div>
            ) : null}
          </div>
        </fieldset>
        {erro ? <p className="text-sm text-red-700">{erro}</p> : null}
            <div className="flex flex-col-reverse gap-3 border-t border-zinc-100 pt-5 sm:flex-row sm:justify-between">
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={voltarAoFunil}
                  disabled={enviando || rascunhoStatusAtual === "salvando"}
                  className="rounded-xl border border-zinc-200 px-4 py-3 text-base font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Voltar ao funil
                </button>
                <button
                  type="button"
                  onClick={salvarRascunhoManualmente}
                  disabled={
                    enviando ||
                    !rascunhoPronto ||
                    !deveSalvarRascunho ||
                    rascunhoStatusAtual === "salvando" ||
                    rascunhoStatusAtual === "salvo"
                  }
                  className="rounded-xl border border-[#0b6fd6] px-4 py-3 text-base font-semibold text-[#0b6fd6] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FontAwesomeIcon icon={faFloppyDisk} className="mr-2" aria-hidden="true" />
                  {rascunhoStatusAtual === "salvando"
                    ? "Salvando..."
                    : rascunhoStatusAtual === "salvo"
                      ? "Rascunho salvo"
                      : "Salvar rascunho"}
                </button>
              </div>
              <button
                type="submit"
                disabled={enviando}
                className="rounded-xl bg-[#0b6fd6] px-5 py-3 text-base font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} className="mr-2" aria-hidden="true" />
                {enviando ? "Cotando..." : "Buscar e comparar planos"}
              </button>
            </div>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:z-10 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
            <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[#12324a]">
                <FontAwesomeIcon icon={faCarSide} aria-hidden="true" />
                Resumo do veículo
              </p>
              <h2 className="mt-3 text-xl font-bold text-zinc-950">
                {marca || "Marca não informada"}
              </h2>
              <p className="mt-1 text-base text-zinc-700">
                {modelo || "Modelo não informado"}
                {ano ? ` · ${ano}` : ""}
              </p>
              <dl className="mt-5 space-y-3 border-t border-zinc-100 pt-4 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-zinc-500">
                    <FontAwesomeIcon icon={faMoneyBillWave} aria-hidden="true" />
                    Valor FIPE
                  </dt>
                  <dd className="font-semibold text-[#12324a]">{valor || "Aguardando valor"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-zinc-500">Tipo</dt>
                  <dd className="font-medium text-zinc-800">
                    {TIPOS_VEICULO.find((opcao) => opcao.value === tipo)?.label ?? tipo}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-zinc-500">
                    <FontAwesomeIcon icon={faLocationDot} aria-hidden="true" />
                    Estado
                  </dt>
                  <dd className="font-medium text-zinc-800">{uf || "Não informado"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-zinc-500">
                    <FontAwesomeIcon icon={faBuilding} aria-hidden="true" />
                    Base
                  </dt>
                  <dd className="text-right font-medium text-zinc-800">
                    {bases.find((opcao) => opcao.id === base)?.nome ?? "Não informada"}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-3xl border border-blue-100 bg-blue-50 p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#12324a]">
                <FontAwesomeIcon icon={faFloppyDisk} aria-hidden="true" />
                Salvar rascunho
              </h2>
              <p className="mt-1 text-sm text-zinc-700">
                {rascunhoStatusAtual === "salvando"
                  ? "Salvando o rascunho..."
                  : rascunhoStatusAtual === "salvo"
                    ? "Este rascunho está salvo e poderá ser retomado pelo funil."
                    : rascunhoStatusAtual === "alteracoes_pendentes"
                      ? "Há alterações não salvas. Use o botão para guardar seu rascunho."
                      : rascunhoStatusAtual === "erro"
                        ? "Não foi possível salvar o rascunho."
                        : "As alterações só são guardadas quando você clicar em Salvar rascunho."}
              </p>
              {rascunhoAtualizadoEm ? (
                <p className="mt-2 text-sm text-zinc-600">
                  Último salvamento:{" "}
                  {new Date(rascunhoAtualizadoEm).toLocaleString("pt-BR")}
                </p>
              ) : null}
            </section>
          </aside>
        </div>
      ) : null}

      {!rascunhoCarregando && etapa === "planos" && resultado ? (
        <section aria-labelledby="resultado-cotacao-titulo" className="space-y-4">
            <header className="flex items-start justify-between gap-4 rounded-3xl bg-white p-5 shadow-sm sm:p-7">
              <div>
                <p className="text-sm font-medium text-[#0b6fd6]">Etapa 2 · Comparação</p>
                <h2
                  id="resultado-cotacao-titulo"
                  className="mt-1 flex items-center gap-2 text-2xl font-semibold text-zinc-950"
                >
                  <FontAwesomeIcon
                    icon={resultado.status === "ok" ? faListCheck : faCarSide}
                    className="text-[#0b6fd6]"
                    aria-hidden="true"
                  />
                  {resultado.status === "ok"
                    ? "Planos disponíveis"
                    : resultado.status === "fora_da_tabela"
                      ? "Veículo fora da tabela"
                      : "Não foi possível cotar"}
                </h2>
                {resultado.status === "ok" ? (
                  <p className="mt-1 text-sm text-zinc-600">
                    {resultado.dados.categoria.nome} · {resultado.dados.regional.nome}
                  </p>
                ) : null}
              </div>
              {!reabrindoCotacao ? (
                <button
                  type="button"
                  onClick={() => setEtapa("dados")}
                  className="shrink-0 rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
                >
                  Voltar aos dados
                </button>
              ) : null}
            </header>

            {reabrindoCotacao ? (
              <p className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">
                Escolha um plano para gravar uma nova versão. A cotação original será mantida.
              </p>
            ) : null}

            {resultado.status === "ok" ? (
              <>
                <section className="grid gap-4 rounded-3xl bg-white p-4 shadow-sm md:grid-cols-[1fr_15rem] sm:p-5">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                      <FontAwesomeIcon icon={faTag} className="text-[#0b6fd6]" aria-hidden="true" />
                      Plano desejado
                    </p>
                    <p className="mt-1 text-sm text-zinc-500">
                      Selecione um plano para gerar uma proposta pública para o cliente. Sem preferência,
                      a cotação será gravada sem link de proposta.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        aria-pressed={!planoSelecionado}
                        disabled={ajustesBloqueados || reabrindoCotacao}
                        onClick={() => {
                          if (!ajustesBloqueados) {
                            setPlanoSelecionado("");
                            marcarAjustesPendentes();
                          }
                        }}
                        className={`rounded-xl border px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                          !planoSelecionado
                            ? "border-[#0b6fd6] bg-blue-50 text-[#0b6fd6]"
                            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                        }`}
                      >
                        Sem preferência
                      </button>
                      {resultado.dados.planos.map((plano) => (
                        <button
                          key={plano.plano}
                          type="button"
                          aria-pressed={planoSelecionado === plano.plano}
                          disabled={ajustesBloqueados}
                          onClick={() => selecionarPlano(plano.plano)}
                          className={`rounded-xl border px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                            planoSelecionado === plano.plano
                              ? "border-[#0b6fd6] bg-blue-50 text-[#0b6fd6]"
                              : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                          }`}
                        >
                          {plano.nome}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="block text-sm font-medium text-zinc-700">
                    <span className="mb-1 flex items-center gap-2">
                      <FontAwesomeIcon icon={faTag} className="text-[#0b6fd6]" aria-hidden="true" />
                      Cupom de desconto
                    </span>
                    <CampoSelect
                      id="cupom-cotacao"
                      ariaLabel="Cupom de desconto"
                      value={cupomSelecionado}
                      options={CUPONS}
                      disabled={ajustesBloqueados}
                      onChange={(cupom) => {
                        if (!ajustesBloqueados) {
                          setCupomSelecionado(cupom);
                          marcarAjustesPendentes();
                        }
                      }}
                    />
                  </div>
                </section>

                {ajustesPendentes ? (
                  <p
                    role={adesaoInvalida ? "alert" : "status"}
                    className={`rounded-xl border p-3 text-sm ${
                      adesaoInvalida
                        ? "border-red-200 bg-red-50 text-red-800"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    {adesaoInvalida
                      ? "Informe valores válidos para a adesão combinada."
                      : recalculando
                        ? "Atualizando os valores da cotação..."
                        : "Recalcularemos os valores automaticamente após suas alterações."}
                  </p>
                ) : null}

                <div
                  className={`grid gap-4 ${
                    resultado.dados.planos.length > 1 ? "md:grid-cols-2" : ""
                  }`}
                >
                  {resultado.dados.planos.map((plano) => (
                    <article
                      key={plano.plano}
                      className={`rounded-2xl border-2 bg-white p-5 shadow-sm transition-shadow ${
                        planoSelecionado === plano.plano
                          ? "border-[#0b6fd6] ring-4 ring-blue-200 shadow-md"
                          : "border-zinc-200"
                      } ${
                        resultado.dados.planos.length === 1
                          ? "mx-auto w-full max-w-xl"
                          : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold text-zinc-950">{plano.nome}</h3>
                          <p className="mt-1 text-sm text-zinc-600">Proteção veicular</p>
                        </div>
                        {planoSelecionado === plano.plano ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0b6fd6] px-3 py-1 text-sm font-semibold text-white">
                            <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
                            Escolhido
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-5">
                        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-zinc-600">
                          <FontAwesomeIcon icon={faMoneyBillWave} aria-hidden="true" />
                          Mensalidade
                        </p>
                        <p className="mt-1 text-3xl font-bold text-[#12324a]">
                          {formatarReais(plano.mensalidade_final_centavos)}
                          <span className="ml-1 text-base font-semibold text-[#12324a]">/mês</span>
                        </p>
                      </div>
                      <div className="mt-4">
                        <button
                          type="button"
                          disabled={ajustesBloqueados}
                          aria-pressed={planoSelecionado === plano.plano}
                          onClick={() => selecionarPlano(plano.plano)}
                          className="rounded-lg border border-[#0b6fd6] px-3 py-2 text-base font-semibold text-[#0b6fd6] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {planoSelecionado === plano.plano ? (
                            <>
                              <FontAwesomeIcon
                                icon={faCircleCheck}
                                className="mr-2"
                                aria-hidden="true"
                              />
                              Plano selecionado
                            </>
                          ) : (
                            "Escolher este plano"
                          )}
                        </button>
                      </div>
                      <p className="mt-3 text-base font-medium text-zinc-800">
                        <FontAwesomeIcon
                          icon={faTag}
                          className="mr-1.5 text-zinc-500"
                          aria-hidden="true"
                        />
                        Adesão{" "}
                        <span className="font-bold text-[#12324a]">
                          {formatarReais(plano.adesao_final_centavos)}
                        </span>
                      </p>
                      <div className="mt-5 border-t border-zinc-100 pt-4">
                        <h4 className="flex items-center gap-2 text-base font-semibold text-zinc-950">
                          <FontAwesomeIcon
                            icon={faListCheck}
                            className="text-[#0b6fd6]"
                            aria-hidden="true"
                          />
                          Serviços inclusos
                        </h4>
                        <ul className="mt-2 max-h-56 space-y-3 overflow-y-auto text-base leading-relaxed text-zinc-700">
                          {plano.servicos.map((servico) => (
                            <li key={servico.id} className="flex gap-2">
                              <span aria-hidden="true" className="text-[#0b6fd6]">
                                ✓
                              </span>
                              <span>{servico.texto}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="mt-5 border-t border-zinc-100 pt-4">
                        <h4 className="flex items-center gap-2 text-base font-semibold text-zinc-950">
                          <FontAwesomeIcon
                            icon={faTag}
                            className="text-[#0b6fd6]"
                            aria-hidden="true"
                          />
                          Adicionais
                        </h4>
                        {plano.adicionais.length > 0 ? (
                          <div className="mt-2 space-y-2">
                            {plano.adicionais.map((adicional) => (
                              <label
                                key={adicional.id}
                                className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-zinc-100 p-3 text-base leading-relaxed hover:bg-zinc-50"
                              >
                                <span className="flex items-start gap-2 text-zinc-700">
                                  <input
                                    type="checkbox"
                                    checked={
                                      adicionaisSelecionados[plano.plano]?.includes(adicional.id) ??
                                      adicional.marcado
                                    }
                                    disabled={ajustesBloqueados}
                                    onChange={() =>
                                      alternarAdicional(plano.plano, adicional.id)
                                    }
                                    className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-[#0b6fd6]"
                                  />
                                  <span>{adicional.nome}</span>
                                </span>
                                <span className="shrink-0 font-bold text-[#12324a]">
                                  {formatarReais(adicional.preco_centavos)}
                                </span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-base text-zinc-600">
                            Nenhum adicional disponível para este plano.
                          </p>
                        )}
                      </div>
                      <label className="mt-4 block text-base font-semibold text-zinc-800">
                        <span className="flex items-center gap-2">
                          <FontAwesomeIcon
                            icon={faMoneyBillWave}
                            className="text-[#0b6fd6]"
                            aria-hidden="true"
                          />
                          Adesão combinada
                        </span>
                        <span className="mt-1 flex items-center rounded-xl border border-zinc-200 bg-white focus-within:border-[#0b6fd6] focus-within:ring-2 focus-within:ring-[#0b6fd6]/20">
                          <span className="pl-3 text-base font-semibold text-[#12324a]">R$</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={adesoes[plano.plano] ?? ""}
                            placeholder={formatarReais(plano.adesao_final_centavos)
                              .replace("R$", "")
                              .trim()}
                            disabled={ajustesBloqueados}
                            onChange={(event) =>
                              alterarAdesao(
                                plano.plano,
                                formatarReaisDigitando(event.target.value),
                              )
                            }
                            onBlur={(event) => {
                              const centavos = reaisParaCentavos(event.target.value);
                              if (centavos !== null) {
                                const formatado = formatarReais(centavos)
                                  .replace("R$", "")
                                  .trim();
                                setAdesoes((atuais) => ({
                                  ...atuais,
                                  [plano.plano]: formatado,
                                }));
                              }
                            }}
                            aria-invalid={
                              (adesoes[plano.plano]?.trim().length ?? 0) > 0 &&
                              reaisParaCentavos(adesoes[plano.plano] ?? "") === null
                            }
                            className="w-full rounded-xl bg-transparent px-2 py-2 text-lg font-semibold text-[#12324a] outline-none placeholder:text-zinc-400 disabled:cursor-not-allowed disabled:bg-zinc-50"
                          />
                        </span>
                        <span className="mt-1 block text-sm font-normal text-zinc-600">
                          Deixe em branco para manter a adesão calculada.
                        </span>
                      </label>
                    </article>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
                  <div>
                    <p className="flex items-center gap-2 text-base font-semibold text-zinc-950">
                      <FontAwesomeIcon
                        icon={faShieldHalved}
                        className="text-[#0b6fd6]"
                        aria-hidden="true"
                      />
                      Participação por evento
                    </p>
                    <p className="mt-1 text-sm text-zinc-600">
                      Valor aplicado em caso de evento coberto.
                    </p>
                  </div>
                  <p className="text-xl font-bold text-[#12324a]">
                    {formatarReais(resultado.dados.participacao.valor_centavos)}
                  </p>
                </div>
              </>
            ) : resultado.status === "fora_da_tabela" ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <h3 className="font-semibold text-amber-950">Sem planos disponíveis</h3>
                <p className="mt-2 text-sm text-amber-900">{resultado.mensagem}</p>
              </div>
            ) : (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
                <p className="text-sm text-red-800">{resultado.mensagem}</p>
              </div>
            )}

            {erro ? (
              <p role="alert" className="rounded-2xl bg-white px-4 py-3 text-sm text-red-700 shadow-sm">
                {erro}
              </p>
            ) : null}
            <footer className="flex flex-col-reverse gap-3 rounded-3xl bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                {!reabrindoCotacao ? (
                  <button
                    type="button"
                    onClick={() => setEtapa("dados")}
                    className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
                  >
                    Voltar aos dados
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={voltarAoFunil}
                  disabled={enviando || rascunhoStatusAtual === "salvando"}
                  className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Voltar ao funil
                </button>
                <button
                  type="button"
                  onClick={salvarRascunhoManualmente}
                  disabled={
                    enviando ||
                    !rascunhoPronto ||
                    !deveSalvarRascunho ||
                    rascunhoStatusAtual === "salvando" ||
                    rascunhoStatusAtual === "salvo"
                  }
                  className="rounded-xl border border-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-[#0b6fd6] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FontAwesomeIcon icon={faFloppyDisk} className="mr-2" aria-hidden="true" />
                  {rascunhoStatusAtual === "salvando"
                    ? "Salvando..."
                    : rascunhoStatusAtual === "salvo"
                      ? "Rascunho salvo"
                      : "Salvar rascunho"}
                </button>
              </div>
              {resultado.status !== "erro" ? (
                <button
                  type="button"
                  onClick={confirmar}
                  disabled={
                    enviando ||
                    recalculando ||
                    ajustesPendentes ||
                    adesaoInvalida ||
                    rascunhoStatusAtual === "salvando"
                  }
                  className="rounded-xl bg-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FontAwesomeIcon icon={faArrowRight} className="mr-2" aria-hidden="true" />
                  {enviando
                    ? "Gravando..."
                    : recalculando || ajustesPendentes
                      ? "Aguardando valores..."
                      : reabrindoCotacao
                        ? "Salvar plano na nova versão"
                        : "Gerar cotação"}
                </button>
              ) : null}
            </footer>
        </section>
      ) : null}

      {!rascunhoCarregando && etapa === "planos" && !resultado ? (
        <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6">
          <p role="alert" className="text-sm text-amber-900">
            Não há uma comparação carregada para este rascunho. Volte aos dados para buscar os planos novamente.
          </p>
          <button
            type="button"
            onClick={() => setEtapa("dados")}
            className="mt-4 rounded-xl border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-950 transition hover:bg-amber-100"
          >
            Voltar aos dados
          </button>
        </section>
      ) : null}

      {!rascunhoCarregando && etapa === "conclusao" && registroId ? (
        <section className="space-y-4">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#0b6fd6]">Etapa 3 · Concluída</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                Negociação concluída
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                A cotação foi registrada e a proposta está pronta para compartilhar.
              </p>
            </div>
            <p className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-sm font-semibold text-[#102744] shadow-sm">
              Cotação nº {numeroRegistro ?? "registrada"}
            </p>
          </header>

          {erroRascunho ? (
            <p
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
            >
              {erroRascunho}
            </p>
          ) : null}

          <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <header className="bg-[#102744] px-5 py-4 text-white sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Virelo Seguros</p>
                  <p className="mt-1 text-sm text-white/75">
                    {codigoPropostaConcluida
                      ? `Proposta nº ${codigoPropostaConcluida}`
                      : `Cotação nº ${numeroRegistro ?? "registrada"}`}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p role="status" className="inline-flex items-center gap-2 text-sm font-semibold">
                    <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
                    Cotação registrada
                  </p>
                  {validadeConcluida ? (
                    <p className="mt-1 text-sm text-white/75">
                      Válida até {dataPorExtenso(validadeConcluida)}
                    </p>
                  ) : null}
                </div>
              </div>
            </header>

            <section className="grid gap-6 border-b border-zinc-200 px-5 py-5 sm:grid-cols-2 sm:px-6">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Cliente</p>
                <p className="mt-1 text-base font-semibold text-[#102744]">
                  {entradaConcluida?.cliente?.nome || "Não informado"}
                </p>
                {entradaConcluida?.cliente?.celular ? (
                  <p className="mt-0.5 text-sm text-zinc-600">
                    {formatarCelularDigitando(entradaConcluida.cliente.celular) ||
                      entradaConcluida.cliente.celular}
                  </p>
                ) : null}
                {entradaConcluida?.cliente?.email ? (
                  <p className="mt-0.5 break-words text-sm text-zinc-600">
                    {entradaConcluida.cliente.email}
                  </p>
                ) : !entradaConcluida?.cliente?.celular ? (
                  <p className="mt-0.5 text-sm text-zinc-600">Contato não informado</p>
                ) : null}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Veículo</p>
                <p className="mt-1 text-base font-semibold leading-snug text-[#102744]">
                  {[entradaConcluida?.marca, entradaConcluida?.modelo].filter(Boolean).join(" ") ||
                    "Não informado"}
                </p>
                <p className="mt-0.5 text-sm text-zinc-600">
                  {detalhesVeiculoConcluido || "Detalhes não informados"}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Valor FIPE</p>
                <p className="mt-1 text-base font-semibold text-[#102744]">
                  {entradaConcluida
                    ? formatarReais(entradaConcluida.valor_fipe_centavos)
                    : "Não informado"}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Circula em</p>
                <p className="mt-1 text-base font-semibold text-[#102744]">
                  {estadoConcluido || "Não informado"}
                </p>
                {regionalConcluida ? (
                  <p className="mt-0.5 text-sm text-zinc-600">{regionalConcluida}</p>
                ) : null}
              </div>
            </section>

            <section className="border-b border-zinc-200 px-5 py-5 sm:px-6">
              {planoConcluido ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        Plano escolhido
                      </p>
                      <h3 className="mt-1 text-2xl font-bold text-[#102744]">{planoConcluido.nome}</h3>
                      <p className="mt-1 text-sm text-zinc-600">Proteção veicular</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#102744] px-3 py-1 text-sm font-semibold text-white">
                      <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
                      Registrado
                    </span>
                  </div>
                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div>
                      <p className="text-sm font-medium text-zinc-500">Mensalidade</p>
                      <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                        {formatarReais(planoConcluido.mensalidade_final_centavos)}
                        <span className="ml-1 text-sm font-semibold text-zinc-500">/mês</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-500">Adesão, uma vez</p>
                      <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                        {formatarReais(planoConcluido.adesao_final_centavos)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-500">Participação em evento</p>
                      <p className="mt-1 text-2xl font-bold tracking-tight text-[#102744]">
                        {resultadoConcluido?.status === "ok"
                          ? formatarReais(resultadoConcluido.dados.participacao.valor_centavos)
                          : "Não informada"}
                      </p>
                      {resultadoConcluido?.status === "ok" ? (
                        <p className="mt-1 text-sm text-zinc-600">
                          {detalheParticipacao(resultadoConcluido.dados.participacao)}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {planoConcluido.servicos.length > 0 ? (
                    <details className="mt-5 border-t border-zinc-200 pt-4">
                      <summary className="cursor-pointer text-sm font-semibold text-[#0b6fd6] marker:text-[#0b6fd6]">
                        <FontAwesomeIcon icon={faListCheck} className="mr-2" aria-hidden="true" />
                        Coberturas e benefícios ({planoConcluido.servicos.length})
                      </summary>
                      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                        {planoConcluido.servicos.map((servico) => (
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
                  ) : null}
                  {adicionaisConcluidos.length > 0 ? (
                    <div className="mt-5 border-t border-zinc-200 pt-4">
                      <h3 className="text-sm font-semibold text-[#102744]">Adicionais incluídos</h3>
                      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                        {adicionaisConcluidos.map((adicional) => (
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
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  {resultadoConcluido?.status === "fora_da_tabela"
                    ? resultadoConcluido.mensagem
                    : "A cotação foi registrada sem um plano selecionado."}
                </p>
              )}
            </section>

            <section className="px-5 py-5 sm:px-6">
              <h3 className="text-base font-semibold text-[#102744]">Proposta pública</h3>
              {linkProposta ? (
                <div className="mt-3">
                  <p className="mb-3 text-sm text-zinc-600">
                    Compartilhe este link com o cliente. Ele abre a proposta sem exigir login.
                  </p>
                  <AcoesPropostaPublica href={linkProposta} />
                </div>
              ) : (
                <p className="mt-3 text-sm text-amber-900">
                  Esta cotação não possui um plano selecionado e, por isso, não gerou uma proposta
                  pública.
                </p>
              )}
            </section>

            <footer className="flex flex-col gap-3 border-t border-zinc-200 bg-zinc-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="text-sm text-zinc-600">
                <p className="font-semibold text-[#102744]">
                  Cotação nº {numeroRegistro ?? "registrada"}
                </p>
                {entradaConcluida?.data ? (
                  <p className="mt-0.5">Data comercial {dataPorExtenso(entradaConcluida.data)}</p>
                ) : null}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href={`/cotacoes/${registroId}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0b6fd6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Abrir cotação
                </Link>
                <button
                  type="button"
                  onClick={iniciarNovaNegociacao}
                  disabled={enviando}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Nova simulação
                </button>
              </div>
            </footer>
          </article>
        </section>
      ) : null}

      {!rascunhoCarregando && erroRascunho && etapa !== "conclusao" ? (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {erroRascunho}
        </p>
      ) : null}
    </div>
  );
}
