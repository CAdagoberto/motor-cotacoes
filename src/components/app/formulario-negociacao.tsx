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
import { formatarReais, formatarReaisDigitando, reaisParaCentavos } from "@/lib/format";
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

type BaseOpcao = {
  id: string;
  nome: string;
};

type TipoVeiculo = CotacaoInput["tipo"];
type CupomSelecionado = "" | "5" | "10" | "15";
type PayloadNegociacao = Omit<CotacaoInput, "valor_fipe_centavos"> & {
  valor_fipe_centavos: number | null;
};

type OpcaoSelect<T extends string> = {
  value: T;
  label: string;
};

type FormularioNegociacaoProps = {
  bases: BaseOpcao[];
  ufs: string[];
  dataPadrao: string;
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

function mesmaOpcao(nome: string, valor: string): boolean {
  return nome.trim().toLocaleLowerCase("pt-BR") === valor.trim().toLocaleLowerCase("pt-BR");
}

function normalizarBusca(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}

function mensagemErroFipe(erro: unknown): string {
  if (erro instanceof Error && erro.message.includes("HTTP 429")) {
    return "A FIPE limitou as consultas. Você pode continuar digitando e informar o valor manualmente.";
  }
  return "Não foi possível consultar a FIPE. Você pode continuar digitando e informar o valor manualmente.";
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

export function FormularioNegociacao({ bases, ufs, dataPadrao }: FormularioNegociacaoProps) {
  const [data, setData] = useState(dataPadrao);
  const [base, setBase] = useState(bases[0]?.id ?? "");
  const [uf, setUf] = useState(ufs[0] ?? "");
  const [tipo, setTipo] = useState<TipoVeiculo>("carro");
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [ano, setAno] = useState("");
  const [valor, setValor] = useState("");
  const valorRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<CotacaoResult | null>(null);
  const [registroId, setRegistroId] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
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
  const [erroFipe, setErroFipe] = useState<string | null>(null);
  const valorEditadoManualmente = useRef(false);
  const requisicaoAjusteId = useRef(0);

  const payload = useMemo<PayloadNegociacao>(() => {
    const valorFipe = reaisParaCentavos(valor);
    const anoInformado = ano.match(/^\d{4}/)?.[0] ?? ano.trim();
    const anoModelo = ano.trim() ? Number(anoInformado) : undefined;
    const entrada: PayloadNegociacao = {
      data,
      base,
      uf,
      tipo,
      marca,
      modelo,
      ano_modelo: anoModelo,
      valor_fipe_centavos: valorFipe,
    };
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
    cupomSelecionado,
    data,
    marca,
    modelo,
    planoSelecionado,
    tipo,
    uf,
    valor,
  ]);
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
    () => anosFipe.find((opcao) => mesmaOpcao(opcao.name, ano)),
    [ano, anosFipe],
  );

  useEffect(() => {
    const modal = modalRef.current;
    if (!modal) {
      return;
    }

    if (modalAberto && !modal.open) {
      modal.showModal();
    } else if (!modalAberto && modal.open) {
      modal.close();
    }
  }, [modalAberto]);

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
  }, [tipo]);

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
  }, [marcaSelecionada, tipo]);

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
  }, [marcaSelecionada, modeloSelecionado, tipo]);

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
  }, [anoSelecionado, marcaSelecionada, modeloSelecionado, tipo]);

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
    setRegistroId(null);
    setErro(null);
    setModalAberto(false);
    setPlanoSelecionado("");
    setAdicionaisSelecionados({});
    setCupomSelecionado("");
    setAdesoes({});
    setAjustesPendentes(false);
    setRecalculando(false);
  }

  function limparFormularioParaNovaCotacao() {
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
    limparResultadoAnterior();
    const opcao = marcasFipe.find((item) => mesmaOpcao(item.name, valor));
    setMarca(opcao?.name ?? valor);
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
    limparResultadoAnterior();
    const opcao = modelosFipe.find((item) => mesmaOpcao(item.name, valor));
    setModelo(opcao?.name ?? valor);
    setAno("");
    setValor("");
    setCarregandoAnos(Boolean(opcao));
    setBuscandoValorFipe(false);
    setAnosFipe([]);
    setErroFipe(null);
    valorEditadoManualmente.current = false;
  }

  function alterarAno(valor: string) {
    limparResultadoAnterior();
    const opcao = anosFipe.find((item) => mesmaOpcao(item.name, valor));
    setAno(opcao?.name ?? valor);
    setValor("");
    setBuscandoValorFipe(Boolean(opcao));
    setErroFipe(null);
    valorEditadoManualmente.current = false;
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
    limparResultadoAnterior();
    setModalAberto(false);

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
      payload.ano_modelo !== undefined &&
      (!Number.isInteger(payload.ano_modelo) || payload.ano_modelo < 1900 || payload.ano_modelo > 2100)
    ) {
      setErro("Informe um ano de modelo válido.");
      return;
    }

    setEnviando(true);
    try {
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
      setModalAberto(true);
    } catch {
      setErro("Não foi possível cotar agora.");
    } finally {
      setEnviando(false);
    }
  }

  async function confirmar() {
    if (ajustesPendentes || recalculando) {
      setErro("Atualize os valores antes de gerar a cotação.");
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

    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch("/api/cotacoes/confirmar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify(payload),
      });
      const corpo = (await resposta.json()) as {
        registro?: { id: string; numero: number } | null;
        error?: { message?: string };
      };
      if (!resposta.ok || !corpo.registro) {
        setErro(corpo.error?.message ?? "A cotação não foi gravada.");
        return;
      }
      setRegistroId(corpo.registro.id);
      limparFormularioParaNovaCotacao();
    } catch {
      setErro("A cotação não foi gravada.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <form onSubmit={cotar} className="space-y-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <fieldset className="min-w-0 space-y-4">
          <legend className="text-lg font-semibold text-zinc-950">Dados da cotação</legend>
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
          <legend className="text-lg font-semibold text-zinc-950">Dados do veículo</legend>
          <div className="grid gap-4 sm:grid-cols-2">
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
                inputMode="numeric"
                placeholder="Digite ou selecione o ano"
              />
              {carregandoAnos ? (
                <span className="mt-1 block text-sm font-normal text-zinc-500">
                  Carregando anos disponíveis...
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
              <p className="text-sm font-normal text-amber-700 sm:col-span-2">{erroFipe}</p>
            ) : null}
          </div>
        </fieldset>
        {erro ? <p className="text-sm text-red-700">{erro}</p> : null}
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-xl bg-[#0b6fd6] px-4 py-3 text-base font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {enviando ? "Cotando..." : "Cotar planos"}
        </button>
      </form>
      {resultado && !modalAberto ? (
        <button
          type="button"
          onClick={() => setModalAberto(true)}
          className="mt-3 w-full rounded-xl border border-[#0b6fd6] px-4 py-3 text-sm font-semibold text-[#0b6fd6] transition hover:bg-blue-50"
        >
          {resultado.status === "ok" ? "Ver planos" : "Ver resultado"}
        </button>
      ) : null}
      <dialog
        ref={modalRef}
        aria-labelledby="resultado-cotacao-titulo"
        onClose={() => setModalAberto(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setModalAberto(false);
          }
        }}
        className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-3xl border-0 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/60"
      >
        {resultado ? (
          <div className="p-5 sm:p-7">
            <header className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-5">
              <div>
                <p className="text-sm font-medium text-[#0b6fd6]">Resultado da cotação</p>
                <h2
                  id="resultado-cotacao-titulo"
                  className="mt-1 text-2xl font-semibold text-zinc-950"
                >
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
              <button
                type="button"
                aria-label="Fechar resultado da cotação"
                onClick={() => setModalAberto(false)}
                className="rounded-full border border-zinc-200 p-2 text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-900"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  className="h-5 w-5"
                >
                  <path d="m5 5 10 10M15 5 5 15" />
                </svg>
              </button>
            </header>

            {resultado.status === "ok" ? (
              <>
                <section className="mt-5 grid gap-4 rounded-2xl bg-zinc-50 p-4 md:grid-cols-[1fr_15rem]">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">Plano desejado</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      A escolha é opcional e pode ser alterada antes de gerar a cotação.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        aria-pressed={!planoSelecionado}
                        disabled={ajustesBloqueados}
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
                    Cupom de desconto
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
                    className={`mt-4 rounded-xl border p-3 text-sm ${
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
                  className={`mt-5 grid gap-4 ${
                    resultado.dados.planos.length > 1 ? "md:grid-cols-2" : ""
                  }`}
                >
                  {resultado.dados.planos.map((plano) => (
                    <article
                      key={plano.plano}
                      className={`rounded-2xl border-2 p-5 transition-shadow ${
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
                          <span className="rounded-full bg-[#0b6fd6] px-3 py-1 text-sm font-semibold text-white">
                            Escolhido
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-5">
                        <p className="text-sm font-semibold uppercase tracking-wide text-zinc-600">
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
                          {planoSelecionado === plano.plano
                            ? "Plano selecionado"
                            : "Escolher este plano"}
                        </button>
                      </div>
                      <p className="mt-3 text-base font-medium text-zinc-800">
                        Adesão{" "}
                        <span className="font-bold text-[#12324a]">
                          {formatarReais(plano.adesao_final_centavos)}
                        </span>
                      </p>
                      <div className="mt-5 border-t border-zinc-100 pt-4">
                        <h4 className="text-base font-semibold text-zinc-950">Serviços inclusos</h4>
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
                        <h4 className="text-base font-semibold text-zinc-950">Adicionais</h4>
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
                        Adesão combinada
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
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-zinc-50 p-4">
                  <div>
                    <p className="text-base font-semibold text-zinc-950">Participação por evento</p>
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
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <h3 className="font-semibold text-amber-950">Sem planos disponíveis</h3>
                <p className="mt-2 text-sm text-amber-900">{resultado.mensagem}</p>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-5">
                <p className="text-sm text-red-800">{resultado.mensagem}</p>
              </div>
            )}

            {erro ? (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {erro}
              </p>
            ) : null}
            {registroId ? (
              <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">
                Cotação gravada com sucesso.
              </p>
            ) : null}

            <footer className="mt-6 flex flex-col-reverse gap-3 border-t border-zinc-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
              >
                Fechar
              </button>
              {registroId ? (
                <Link
                  href={`/cotacoes/${registroId}`}
                  className="rounded-xl bg-[#0b6fd6] px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Abrir cotação
                </Link>
              ) : resultado.status !== "erro" ? (
                <button
                  type="button"
                  onClick={confirmar}
                  disabled={enviando || recalculando || ajustesPendentes || adesaoInvalida}
                  className="rounded-xl bg-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {enviando
                    ? "Gravando..."
                    : recalculando || ajustesPendentes
                      ? "Aguardando valores..."
                      : "Gerar cotação"}
                </button>
              ) : null}
            </footer>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
