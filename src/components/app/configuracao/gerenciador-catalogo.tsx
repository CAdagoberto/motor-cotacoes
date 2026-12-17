"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFloppyDisk,
  faPen,
  faPlus,
  faTrashCan,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { formatarReais } from "@/lib/format";
import type {
  AdicionalLeitura,
  BaseLeitura,
  CategoriaLeitura,
  ListaVeiculosLeitura,
  PlanoLeitura,
  RegionalLeitura,
  ServicoLeitura,
  TabelaLeitura,
} from "@/modules/configuracoes";
import {
  CLASSE_CARTAO_TABELA,
  CLASSE_LINHA_TABELA,
  CLASSE_TD,
  CLASSE_TH,
} from "@/components/app/classes-tabela";
import { EditorTabelaPreco } from "./tabela-preco-editor";

const UFS_BRASIL = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

type Coluna<T> = {
  titulo: string;
  exibir: (item: T) => ReactNode;
};

type FormularioProps<T> = {
  item: T;
  alterar: (item: T) => void;
};

type PropsRegionais = { tipo: "regionais"; itens: RegionalLeitura[] };
type PropsBases = {
  tipo: "bases";
  itens: BaseLeitura[];
  regionais: RegionalLeitura[];
};
type PropsServicos = { tipo: "servicos"; itens: ServicoLeitura[] };
type PropsAdicionais = { tipo: "adicionais"; itens: AdicionalLeitura[] };
type PropsPlanos = {
  tipo: "planos";
  itens: PlanoLeitura[];
  regionais: RegionalLeitura[];
  servicos: ServicoLeitura[];
  adicionais: AdicionalLeitura[];
};
type PropsTabelas = {
  tipo: "tabelas";
  itens: TabelaLeitura[];
  regionais: RegionalLeitura[];
  categorias: CategoriaLeitura[];
  planos: PlanoLeitura[];
  listasVeiculos: ListaVeiculosLeitura[];
};

type Props =
  | PropsRegionais
  | PropsBases
  | PropsServicos
  | PropsAdicionais
  | PropsPlanos
  | PropsTabelas;

function alternar<T extends string>(valores: T[], valor: T): T[] {
  return valores.includes(valor)
    ? valores.filter((item) => item !== valor)
    : [...valores, valor];
}

function CampoTexto({
  rotulo,
  valor,
  aoAlterar,
  obrigatorio = true,
  tipo = "text",
  passo,
  minimo,
  desabilitado = false,
}: {
  rotulo: string;
  valor: string | number;
  aoAlterar: (valor: string) => void;
  obrigatorio?: boolean;
  tipo?: string;
  passo?: string;
  minimo?: string;
  desabilitado?: boolean;
}) {
  return (
    <label className="block min-w-0 text-sm font-medium text-zinc-700">
      {rotulo}
      <input
        type={tipo}
        required={obrigatorio}
        step={passo}
        min={minimo}
        disabled={desabilitado}
        value={valor}
        onChange={(event) => aoAlterar(event.currentTarget.value)}
        className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-normal text-zinc-950 outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/15 disabled:bg-zinc-100"
      />
    </label>
  );
}

function CampoDescricao({
  valor,
  aoAlterar,
}: {
  valor: string;
  aoAlterar: (valor: string) => void;
}) {
  return (
    <label className="block text-sm font-medium text-zinc-700">
      Descrição
      <textarea
        rows={2}
        value={valor}
        onChange={(event) => aoAlterar(event.currentTarget.value)}
        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal text-zinc-950 outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/15"
      />
    </label>
  );
}

function CampoSelecao({
  rotulo,
  valor,
  opcoes,
  aoAlterar,
  opcaoVazia,
}: {
  rotulo: string;
  valor: string;
  opcoes: { valor: string; rotulo: string }[];
  aoAlterar: (valor: string) => void;
  opcaoVazia?: string;
}) {
  return (
    <label className="block min-w-0 text-sm font-medium text-zinc-700">
      {rotulo}
      <select
        required={!opcaoVazia}
        value={valor}
        onChange={(event) => aoAlterar(event.currentTarget.value)}
        className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-normal text-zinc-950 outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/15"
      >
        {opcaoVazia ? <option value="">{opcaoVazia}</option> : null}
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
    </label>
  );
}

function GrupoCheckbox({
  rotulo,
  opcoes,
  selecionados,
  aoAlterar,
}: {
  rotulo: string;
  opcoes: { valor: string; rotulo: string }[];
  selecionados: string[];
  aoAlterar: (selecionados: string[]) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium text-zinc-700">{rotulo}</legend>
      {opcoes.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">Nenhuma opção cadastrada.</p>
      ) : (
        <div className="mt-2 grid max-h-52 gap-2 overflow-y-auto rounded-xl border border-zinc-200 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {opcoes.map((opcao) => (
            <label key={opcao.valor} className="flex items-start gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={selecionados.includes(opcao.valor)}
                onChange={() => aoAlterar(alternar(selecionados, opcao.valor))}
                className="mt-0.5 accent-[#0b6fd6]"
              />
              <span>{opcao.rotulo}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}

function CampoDinheiro({
  rotulo,
  centavos,
  aoAlterar,
  obrigatorio = true,
}: {
  rotulo: string;
  centavos: number | null;
  aoAlterar: (centavos: number | null) => void;
  obrigatorio?: boolean;
}) {
  return (
    <label className="block min-w-0 text-sm font-medium text-zinc-700">
      {rotulo}
      <span className="mt-1 flex h-10 items-center overflow-hidden rounded-lg border border-zinc-300 bg-white focus-within:border-[#0b6fd6] focus-within:ring-2 focus-within:ring-[#0b6fd6]/15">
        <span className="border-r border-zinc-200 px-2.5 text-sm text-zinc-500">R$</span>
        <input
          type="number"
          min="0"
          step="0.01"
          required={obrigatorio}
          value={centavos === null ? "" : centavos / 100}
          onChange={(event) => {
            const valor = event.currentTarget.value;
            aoAlterar(valor === "" ? null : Math.round(Number(valor) * 100));
          }}
          className="h-full min-w-0 flex-1 border-0 bg-transparent px-2.5 text-sm font-normal text-zinc-950 outline-none"
        />
      </span>
    </label>
  );
}

function FormularioRegional({
  item,
  alterar,
}: FormularioProps<RegionalLeitura>) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CampoTexto
        rotulo="Nome da regional"
        valor={item.nome}
        aoAlterar={(nome) => alterar({ ...item, nome })}
      />
      <div className="md:col-span-2">
        <GrupoCheckbox
          rotulo="Estados atendidos"
          opcoes={UFS_BRASIL.map((uf) => ({ valor: uf, rotulo: uf }))}
          selecionados={item.ufs}
          aoAlterar={(ufs) => alterar({ ...item, ufs })}
        />
      </div>
    </div>
  );
}

function FormularioBase({
  item,
  regionais,
  alterar,
}: FormularioProps<BaseLeitura> & { regionais: RegionalLeitura[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CampoTexto
        rotulo="Nome da base"
        valor={item.nome}
        aoAlterar={(nome) => alterar({ ...item, nome })}
      />
      <CampoSelecao
        rotulo="Público"
        valor={item.publico}
        opcoes={[
          { valor: "interno", rotulo: "Interno" },
          { valor: "externo", rotulo: "Externo" },
        ]}
        aoAlterar={(publico) => alterar({ ...item, publico })}
      />
      <div className="md:col-span-2">
        <GrupoCheckbox
          rotulo="Regionais atendidas"
          opcoes={regionais.map((regional) => ({
            valor: regional.id,
            rotulo: regional.nome,
          }))}
          selecionados={item.regionais}
          aoAlterar={(selecionadas) => alterar({ ...item, regionais: selecionadas })}
        />
      </div>
    </div>
  );
}

function FormularioServico({
  item,
  alterar,
}: FormularioProps<ServicoLeitura>) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CampoTexto
        rotulo="Nome do serviço"
        valor={item.nome}
        aoAlterar={(nome) => alterar({ ...item, nome })}
      />
      <CampoTexto
        rotulo="Tipo"
        valor={item.tipo}
        aoAlterar={(tipo) => alterar({ ...item, tipo })}
      />
      <div className="md:col-span-2">
        <CampoDescricao
          valor={item.descricao ?? ""}
          aoAlterar={(descricao) => alterar({ ...item, descricao: descricao || null })}
        />
      </div>
    </div>
  );
}

function FormularioAdicional({
  item,
  alterar,
}: FormularioProps<AdicionalLeitura>) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CampoTexto
        rotulo="Nome do adicional"
        valor={item.nome}
        aoAlterar={(nome) => alterar({ ...item, nome })}
      />
      <CampoDinheiro
        rotulo="Preço mensal do adicional"
        centavos={item.preco_centavos}
        aoAlterar={(preco_centavos) =>
          alterar({ ...item, preco_centavos: preco_centavos ?? 0 })
        }
      />
    </div>
  );
}

function FormularioPlano({
  item,
  regionais,
  servicos,
  adicionais,
  alterar,
}: FormularioProps<PlanoLeitura> & {
  regionais: RegionalLeitura[];
  servicos: ServicoLeitura[];
  adicionais: AdicionalLeitura[];
}) {
  function definirRegionais(selecionadas: string[]) {
    const composicao = { ...item.composicao };
    for (const regionalId of selecionadas) {
      composicao[regionalId] ??= { servicos: [], adicionais: [] };
    }
    alterar({ ...item, regionais: selecionadas, composicao });
  }

  function definirComposicao(
    regionalId: string,
    composicaoRegional: PlanoLeitura["composicao"][string],
  ) {
    alterar({
      ...item,
      composicao: { ...item.composicao, [regionalId]: composicaoRegional },
    });
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <CampoTexto
          rotulo="Nome do plano"
          valor={item.nome}
          aoAlterar={(nome) => alterar({ ...item, nome })}
        />
        <CampoSelecao
          rotulo="Tipo de veículo"
          valor={item.tipo_veiculo}
          opcoes={[
            { valor: "carro", rotulo: "Carro" },
            { valor: "moto", rotulo: "Moto" },
            { valor: "caminhao", rotulo: "Caminhão" },
          ]}
          aoAlterar={(tipo_veiculo) => {
            if (
              tipo_veiculo === "carro" ||
              tipo_veiculo === "moto" ||
              tipo_veiculo === "caminhao"
            ) {
              alterar({ ...item, tipo_veiculo });
            }
          }}
        />
        <CampoTexto
          rotulo="Ordem de exibição"
          tipo="number"
          minimo="1"
          valor={item.ordem}
          aoAlterar={(valor) => alterar({ ...item, ordem: Number(valor) })}
        />
        <CampoDescricao
          valor={item.descricao ?? ""}
          aoAlterar={(descricao) => alterar({ ...item, descricao: descricao || null })}
        />
        <div className="md:col-span-2">
          <GrupoCheckbox
            rotulo="Regionais em que o plano está disponível"
            opcoes={regionais.map((regional) => ({
              valor: regional.id,
              rotulo: regional.nome,
            }))}
            selecionados={item.regionais}
            aoAlterar={definirRegionais}
          />
        </div>
      </div>

      {item.regionais.map((regionalId) => {
        const regional = regionais.find((itemRegional) => itemRegional.id === regionalId);
        const composicao = item.composicao[regionalId] ?? { servicos: [], adicionais: [] };
        return (
          <section
            key={regionalId}
            className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4"
          >
            <h4 className="font-semibold text-zinc-950">
              Composição em {regional?.nome ?? regionalId}
            </h4>
            <div>
              <p className="text-sm font-medium text-zinc-700">Serviços incluídos</p>
              <div className="mt-2 space-y-2">
                {servicos.map((servico) => {
                  const selecionado = composicao.servicos.find(
                    (itemServico) => itemServico.servico === servico.id,
                  );
                  return (
                    <div
                      key={servico.id}
                      className="grid gap-2 rounded-xl border border-zinc-200 bg-white p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
                    >
                      <label className="flex items-start gap-2 text-sm text-zinc-800">
                        <input
                          type="checkbox"
                          checked={Boolean(selecionado)}
                          onChange={(event) => {
                            const novosServicos = event.currentTarget.checked
                              ? [...composicao.servicos, { servico: servico.id, detalhe: null }]
                              : composicao.servicos.filter(
                                  (itemServico) => itemServico.servico !== servico.id,
                                );
                            definirComposicao(regionalId, {
                              ...composicao,
                              servicos: novosServicos,
                            });
                          }}
                          className="mt-0.5 accent-[#0b6fd6]"
                        />
                        <span>{servico.nome}</span>
                      </label>
                      {selecionado ? (
                        <input
                          type="text"
                          aria-label={`Detalhe de ${servico.nome} em ${regional?.nome ?? regionalId}`}
                          placeholder="Detalhe ou limite, se houver"
                          value={selecionado.detalhe ?? ""}
                          onChange={(event) =>
                            definirComposicao(regionalId, {
                              ...composicao,
                              servicos: composicao.servicos.map((itemServico) =>
                                itemServico.servico === servico.id
                                  ? { ...itemServico, detalhe: event.currentTarget.value || null }
                                  : itemServico,
                              ),
                            })
                          }
                          className="h-9 w-full rounded-lg border border-zinc-300 px-3 text-sm outline-none focus:border-[#0b6fd6]"
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-700">Adicionais oferecidos</p>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {adicionais.map((adicional) => {
                  const selecionado = composicao.adicionais.find(
                    (itemAdicional) => itemAdicional.adicional === adicional.id,
                  );
                  return (
                    <div
                      key={adicional.id}
                      className="flex min-w-0 items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3"
                    >
                      <input
                        type="checkbox"
                        aria-label={`Oferecer ${adicional.nome} em ${regional?.nome ?? regionalId}`}
                        checked={Boolean(selecionado)}
                        onChange={(event) => {
                          const novosAdicionais = event.currentTarget.checked
                            ? [
                                ...composicao.adicionais,
                                {
                                  adicional: adicional.id,
                                  preco_centavos: adicional.preco_centavos,
                                },
                              ]
                            : composicao.adicionais.filter(
                                (itemAdicional) => itemAdicional.adicional !== adicional.id,
                              );
                          definirComposicao(regionalId, {
                            ...composicao,
                            adicionais: novosAdicionais,
                          });
                        }}
                        className="accent-[#0b6fd6]"
                      />
                      <span className="min-w-0 flex-1 text-sm text-zinc-800">
                        {adicional.nome}
                        <span className="block text-xs text-zinc-500">
                          Preço base: {formatarReais(adicional.preco_centavos)}
                        </span>
                      </span>
                      {selecionado ? (
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          aria-label={`Preço de ${adicional.nome} em ${regional?.nome ?? regionalId}`}
                          value={selecionado.preco_centavos / 100}
                          onChange={(event) => {
                            const valor = Number(event.currentTarget.value);
                            definirComposicao(regionalId, {
                              ...composicao,
                              adicionais: composicao.adicionais.map((itemAdicional) =>
                                itemAdicional.adicional === adicional.id
                                  ? {
                                      ...itemAdicional,
                                      preco_centavos: Math.round(valor * 100),
                                    }
                                  : itemAdicional,
                              ),
                            });
                          }}
                          className="h-9 w-28 rounded-lg border border-zinc-300 px-2 text-sm outline-none focus:border-[#0b6fd6]"
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function CrudLista<T extends { id: string }>({
  recurso,
  titulo,
  descricao,
  itensIniciais,
  colunas,
  criarNovo,
  formulario,
  avisoExclusao,
}: {
  recurso: string;
  titulo: string;
  descricao: string;
  itensIniciais: T[];
  colunas: Coluna<T>[];
  criarNovo: () => T;
  formulario: (props: FormularioProps<T>) => ReactNode;
  avisoExclusao: string;
}) {
  const [itens, setItens] = useState(itensIniciais);
  const [itemAtivo, setItemAtivo] = useState<T | null>(null);
  const [criando, setCriando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<{ tipo: "erro" | "sucesso"; texto: string } | null>(
    null,
  );

  function iniciarCriacao() {
    setItemAtivo(criarNovo());
    setCriando(true);
    setMensagem(null);
  }

  function iniciarEdicao(item: T) {
    setItemAtivo(item);
    setCriando(false);
    setMensagem(null);
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!itemAtivo || salvando) {
      return;
    }
    if (!itemAtivo.id.trim()) {
      setMensagem({ tipo: "erro", texto: "Informe um código único para o registro." });
      return;
    }

    setSalvando(true);
    setMensagem(null);
    try {
      const resposta = await fetch("/api/configuracao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recurso, dados: itemAtivo }),
      });
      const corpo = (await resposta.json()) as { error?: { message?: string } };
      if (!resposta.ok) {
        throw new Error(corpo.error?.message ?? "Não foi possível salvar a configuração.");
      }

      setItens((atuais) => {
        const existe = atuais.some((item) => item.id === itemAtivo.id);
        return existe
          ? atuais.map((item) => (item.id === itemAtivo.id ? itemAtivo : item))
          : [...atuais, itemAtivo];
      });
      setItemAtivo(null);
      setCriando(false);
      setMensagem({ tipo: "sucesso", texto: "Configuração salva." });
    } catch (erro: unknown) {
      setMensagem({
        tipo: "erro",
        texto:
          erro instanceof Error ? erro.message : "Não foi possível salvar a configuração.",
      });
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(item: T) {
    if (!window.confirm(`${avisoExclusao}\n\nDeseja excluir "${item.id}"?`)) {
      return;
    }

    setExcluindoId(item.id);
    setMensagem(null);
    try {
      const resposta = await fetch("/api/configuracao", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recurso, id: item.id }),
      });
      const corpo = (await resposta.json()) as { error?: { message?: string } };
      if (!resposta.ok) {
        throw new Error(corpo.error?.message ?? "Não foi possível excluir a configuração.");
      }
      setItens((atuais) => atuais.filter((atual) => atual.id !== item.id));
      setMensagem({ tipo: "sucesso", texto: "Registro excluído." });
    } catch (erro: unknown) {
      setMensagem({
        tipo: "erro",
        texto:
          erro instanceof Error ? erro.message : "Não foi possível excluir a configuração.",
      });
    } finally {
      setExcluindoId(null);
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#102744]">{titulo}</h2>
            <p className="mt-1 text-sm text-zinc-600">{descricao}</p>
          </div>
          <button
            type="button"
            onClick={iniciarCriacao}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
            Novo registro
          </button>
        </header>
        {mensagem ? (
          <p
            role={mensagem.tipo === "erro" ? "alert" : "status"}
            className={`mt-4 rounded-xl border p-3 text-sm ${
              mensagem.tipo === "erro"
                ? "border-rose-200 bg-rose-50 text-rose-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-900"
            }`}
          >
            {mensagem.texto}
          </p>
        ) : null}
      </section>

      {itemAtivo ? (
        <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
          <form onSubmit={(event) => void salvar(event)} className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-zinc-950">
                  {criando ? "Novo registro" : `Editar ${itemAtivo.id}`}
                </h3>
                <p className="mt-1 text-sm text-zinc-600">
                  Os identificadores existentes não podem ser alterados.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setItemAtivo(null);
                  setCriando(false);
                }}
                aria-label="Fechar formulário"
                className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
              >
                <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
              </button>
            </div>
            <CampoTexto
              rotulo="Código"
              valor={itemAtivo.id}
              desabilitado={!criando}
              aoAlterar={(id) => setItemAtivo((atual) => (atual ? { ...atual, id } : atual))}
            />
            {formulario({ item: itemAtivo, alterar: setItemAtivo })}
            <div className="flex flex-wrap gap-2 border-t border-zinc-100 pt-4">
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#0b6fd6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FontAwesomeIcon icon={faFloppyDisk} aria-hidden="true" />
                {salvando ? "Salvando..." : "Salvar"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setItemAtivo(null);
                  setCriando(false);
                }}
                disabled={salvando}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className={CLASSE_CARTAO_TABELA}>
        {itens.length === 0 ? (
          <p className="px-5 py-5 text-sm text-zinc-600">Nenhum registro cadastrado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  {colunas.map((coluna) => (
                    <th key={coluna.titulo} className={CLASSE_TH}>
                      {coluna.titulo}
                    </th>
                  ))}
                  <th className={`${CLASSE_TH} text-right`}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((item) => (
                  <tr key={item.id} className={CLASSE_LINHA_TABELA}>
                    {colunas.map((coluna, indice) => (
                      <td
                        key={coluna.titulo}
                        className={`${CLASSE_TD} max-w-[360px] ${
                          indice === 0 ? "font-medium text-[#102744]" : "text-zinc-700"
                        }`}
                      >
                        {coluna.exibir(item)}
                      </td>
                    ))}
                    <td className={CLASSE_TD}>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => iniciarEdicao(item)}
                          aria-label={`Editar ${item.id}`}
                          className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-zinc-300 px-3 text-sm font-medium text-zinc-700 hover:bg-white"
                        >
                          <FontAwesomeIcon icon={faPen} aria-hidden="true" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => void excluir(item)}
                          disabled={excluindoId !== null}
                          aria-label={`Excluir ${item.id}`}
                          className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-rose-200 px-3 text-sm font-medium text-rose-800 hover:bg-rose-50 disabled:opacity-60"
                        >
                          <FontAwesomeIcon icon={faTrashCan} aria-hidden="true" />
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function GerenciadorCatalogo(props: Props) {
  switch (props.tipo) {
    case "regionais":
      return (
        <CrudLista
          recurso="regional"
          titulo="Regionais"
          descricao="Defina o nome de cada regional e os estados de circulação que ela atende."
          itensIniciais={props.itens}
          criarNovo={() => ({ id: "", nome: "", ufs: [] })}
          avisoExclusao="Uma regional vinculada a bases, planos ou tabelas não poderá ser excluída."
          colunas={[
            { titulo: "Regional", exibir: (item) => item.nome },
            { titulo: "Estados", exibir: (item) => item.ufs.join(", ") || "Nenhum estado" },
          ]}
          formulario={(formularioProps) => <FormularioRegional {...formularioProps} />}
        />
      );
    case "bases":
      return (
        <CrudLista
          recurso="base"
          titulo="Bases"
          descricao="Associe cada base de venda às regionais que ela atende."
          itensIniciais={props.itens}
          criarNovo={() => ({ id: "", nome: "", publico: "interno", regionais: [] })}
          avisoExclusao="Uma base que já está vinculada a negociações não poderá ser excluída."
          colunas={[
            { titulo: "Base", exibir: (item) => item.nome },
            {
              titulo: "Público",
              exibir: (item) => (item.publico === "externo" ? "Externo" : "Interno"),
            },
            {
              titulo: "Regionais",
              exibir: (item) =>
                item.regionais
                  .map((id) => props.regionais.find((regional) => regional.id === id)?.nome ?? id)
                  .join(", ") || "Nenhuma regional",
            },
          ]}
          formulario={(formularioProps) => (
            <FormularioBase {...formularioProps} regionais={props.regionais} />
          )}
        />
      );
    case "servicos":
      return (
        <CrudLista
          recurso="servico"
          titulo="Serviços"
          descricao="Mantenha os serviços e detalhes que podem compor os planos."
          itensIniciais={props.itens}
          criarNovo={() => ({ id: "", nome: "", tipo: "", descricao: null })}
          avisoExclusao="Um serviço usado na composição de planos não poderá ser excluído."
          colunas={[
            { titulo: "Serviço", exibir: (item) => item.nome },
            { titulo: "Tipo", exibir: (item) => item.tipo },
            { titulo: "Descrição", exibir: (item) => item.descricao ?? "—" },
          ]}
          formulario={(formularioProps) => <FormularioServico {...formularioProps} />}
        />
      );
    case "adicionais":
      return (
        <CrudLista
          recurso="adicional"
          titulo="Adicionais"
          descricao="Defina o preço base; o valor pode ser ajustado por plano e regional."
          itensIniciais={props.itens}
          criarNovo={() => ({ id: "", nome: "", preco_centavos: 0, conflita_com: [] })}
          avisoExclusao="Um adicional oferecido por algum plano não poderá ser excluído."
          colunas={[
            { titulo: "Adicional", exibir: (item) => item.nome },
            { titulo: "Preço base", exibir: (item) => formatarReais(item.preco_centavos) },
          ]}
          formulario={(formularioProps) => <FormularioAdicional {...formularioProps} />}
        />
      );
    case "planos":
      return (
        <CrudLista
          recurso="plano"
          titulo="Planos"
          descricao="Configure disponibilidade, serviços e adicionais oferecidos em cada regional."
          itensIniciais={props.itens}
          criarNovo={(): PlanoLeitura => ({
            id: "",
            nome: "",
            descricao: null,
            tipo_veiculo: "carro",
            ordem: props.itens.length + 1,
            regionais: [],
            composicao: {},
          })}
          avisoExclusao="Um plano usado por faixas de preço não poderá ser excluído."
          colunas={[
            { titulo: "Plano", exibir: (item) => item.nome },
            {
              titulo: "Tipo de veículo",
              exibir: (item) =>
                item.tipo_veiculo === "moto"
                  ? "Moto"
                  : item.tipo_veiculo === "caminhao"
                    ? "Caminhão"
                    : "Carro",
            },
            {
              titulo: "Regionais",
              exibir: (item) =>
                item.regionais
                  .map((id) => props.regionais.find((regional) => regional.id === id)?.nome ?? id)
                  .join(", ") || "Nenhuma regional",
            },
          ]}
          formulario={(formularioProps) => (
            <FormularioPlano
              {...formularioProps}
              regionais={props.regionais}
              servicos={props.servicos}
              adicionais={props.adicionais}
            />
          )}
        />
      );
    case "tabelas":
      return (
        <CrudLista
          recurso="tabela"
          titulo="Tabelas de preços"
          descricao="Edite a vigência, os tetos por categoria e os valores de cada faixa."
          itensIniciais={props.itens}
          criarNovo={() => ({
            id: "",
            nome: "",
            regional_id: props.regionais[0]?.id ?? "",
            vigente_de: new Date().toISOString().slice(0, 10),
            vigente_ate: null,
            adesao_padrao_centavos: 0,
            lista_veiculos_id: props.listasVeiculos[0]?.id ?? "",
            teto_centavos: {},
            faixas: [],
          })}
          avisoExclusao="Excluir uma tabela também exclui todas as suas faixas e mensalidades."
          colunas={[
            { titulo: "Tabela", exibir: (item) => item.nome },
            {
              titulo: "Regional",
              exibir: (item) =>
                props.regionais.find((regional) => regional.id === item.regional_id)?.nome ??
                item.regional_id,
            },
            { titulo: "Vigência", exibir: (item) => `${item.vigente_de} – ${item.vigente_ate ?? "Sem fim"}` },
            { titulo: "Faixas", exibir: (item) => String(item.faixas.length) },
          ]}
          formulario={(formularioProps) => (
            <EditorTabelaPreco
              {...formularioProps}
              regionais={props.regionais}
              categorias={props.categorias}
              planos={props.planos}
              listasVeiculos={props.listasVeiculos}
            />
          )}
        />
      );
  }
}
