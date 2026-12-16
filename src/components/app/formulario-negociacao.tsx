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
import type { CotacaoResult } from "@/modules/cotacoes/models/types/cotacao";

type BaseOpcao = {
  id: string;
  nome: string;
};

type TipoVeiculo = "carro" | "moto" | "caminhao";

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

const classeSelect =
  "flex w-full items-center rounded-xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-left text-base text-zinc-900 outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/20 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-400";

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
};

function CampoAutocomplete({
  id,
  value,
  options,
  onChange,
  required = false,
  inputMode = "text",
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
        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/20"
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
  value: T;
  options: OpcaoSelect<T>[];
  onChange: (valor: T) => void;
  required?: boolean;
  placeholder?: string;
};

function CampoSelect<T extends string>({
  id,
  value,
  options,
  onChange,
  required = false,
  placeholder = "Selecione uma opção",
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
        aria-required={required}
        disabled={options.length === 0}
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
      {aberto && options.length > 0 ? (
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
  const [marcasFipe, setMarcasFipe] = useState<OpcaoFipe[]>([]);
  const [modelosFipe, setModelosFipe] = useState<OpcaoFipe[]>([]);
  const [anosFipe, setAnosFipe] = useState<OpcaoFipe[]>([]);
  const [carregandoMarcas, setCarregandoMarcas] = useState(true);
  const [carregandoModelos, setCarregandoModelos] = useState(false);
  const [carregandoAnos, setCarregandoAnos] = useState(false);
  const [buscandoValorFipe, setBuscandoValorFipe] = useState(false);
  const [erroFipe, setErroFipe] = useState<string | null>(null);
  const valorEditadoManualmente = useRef(false);

  const payload = useMemo(() => {
    const valorFipe = reaisParaCentavos(valor);
    const anoInformado = ano.match(/^\d{4}/)?.[0] ?? ano.trim();
    const anoModelo = ano.trim() ? Number(anoInformado) : undefined;
    return {
      data,
      base,
      uf,
      tipo,
      marca,
      modelo,
      ano_modelo: anoModelo,
      valor_fipe_centavos: valorFipe,
    };
  }, [ano, base, data, marca, modelo, tipo, uf, valor]);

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

  function limparResultadoAnterior() {
    setResultado(null);
    setRegistroId(null);
    setErro(null);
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
    setErro(null);
    setResultado(null);
    setRegistroId(null);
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
      setModalAberto(true);
    } catch {
      setErro("Não foi possível cotar agora.");
    } finally {
      setEnviando(false);
    }
  }

  async function confirmar() {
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
            <label className="block text-base font-medium text-zinc-700">
              Base
              <CampoSelect
                id="base"
                value={base}
                options={bases.map((item) => ({ value: item.id, label: item.nome }))}
                onChange={(valorBase) => {
                  limparResultadoAnterior();
                  setBase(valorBase);
                }}
                required
              />
            </label>
            <label className="block text-base font-medium text-zinc-700">
              Estado de circulação
              <CampoSelect
                id="uf"
                value={uf}
                options={ufs.map((item) => ({ value: item, label: item }))}
                onChange={(valorUf) => {
                  limparResultadoAnterior();
                  setUf(valorUf);
                }}
                required
              />
            </label>
            <label className="block text-base font-medium text-zinc-700">
              Tipo
              <CampoSelect
                id="tipo"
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
            </label>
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
                placeholder="45.000,00"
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
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {resultado.dados.planos.map((plano) => (
                    <article
                      key={plano.plano}
                      className={`rounded-2xl border p-5 ${
                        plano.selecionado
                          ? "border-[#0b6fd6] ring-2 ring-blue-100"
                          : "border-zinc-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold text-zinc-950">{plano.nome}</h3>
                          <p className="mt-1 text-xs text-zinc-500">Proteção veicular</p>
                        </div>
                        {plano.selecionado ? (
                          <span className="rounded-full bg-[#0b6fd6] px-3 py-1 text-xs font-semibold text-white">
                            Escolhido
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-5">
                        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                          Mensalidade
                        </p>
                        <p className="mt-1 text-3xl font-bold text-zinc-950">
                          {formatarReais(plano.mensalidade_final_centavos)}
                          <span className="ml-1 text-sm font-normal text-zinc-500">/mês</span>
                        </p>
                      </div>
                      <p className="mt-3 text-sm text-zinc-700">
                        Adesão{" "}
                        <span className="font-semibold">
                          {formatarReais(plano.adesao_final_centavos)}
                        </span>
                      </p>
                      <div className="mt-5 border-t border-zinc-100 pt-4">
                        <h4 className="text-sm font-semibold text-zinc-900">Serviços inclusos</h4>
                        <ul className="mt-2 max-h-56 space-y-2 overflow-y-auto text-sm text-zinc-600">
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
                    </article>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-zinc-50 p-4">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">Participação por evento</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Valor aplicado em caso de evento coberto.
                    </p>
                  </div>
                  <p className="text-lg font-bold text-zinc-950">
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
                  disabled={enviando}
                  className="rounded-xl bg-[#0b6fd6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {enviando ? "Gravando..." : "Gerar cotação"}
                </button>
              ) : null}
            </footer>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
