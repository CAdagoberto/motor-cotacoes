"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import type {
  CategoriaLeitura,
  FaixaPrecoLeitura,
  ListaVeiculosLeitura,
  PlanoLeitura,
  RegionalLeitura,
  TabelaLeitura,
} from "@/modules/configuracoes";

function Campo({
  rotulo,
  valor,
  aoAlterar,
  tipo = "text",
  passo,
  minimo,
  obrigatorio = true,
}: {
  rotulo: string;
  valor: string | number;
  aoAlterar: (valor: string) => void;
  tipo?: string;
  passo?: string;
  minimo?: string;
  obrigatorio?: boolean;
}) {
  return (
    <label className="block min-w-0 text-sm font-medium text-zinc-700">
      {rotulo}
      <input
        type={tipo}
        required={obrigatorio}
        min={minimo}
        step={passo}
        value={valor}
        onChange={(event) => aoAlterar(event.currentTarget.value)}
        className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-normal text-zinc-950 outline-none transition focus:border-[#0b6fd6] focus:ring-2 focus:ring-[#0b6fd6]/15"
      />
    </label>
  );
}

function Dinheiro({
  rotulo,
  centavos,
  alterar,
  obrigatorio = true,
}: {
  rotulo: string;
  centavos: number | null;
  alterar: (valor: number | null) => void;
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
            alterar(valor === "" ? null : Math.round(Number(valor) * 100));
          }}
          className="h-full min-w-0 flex-1 border-0 bg-transparent px-2.5 text-sm font-normal text-zinc-950 outline-none"
        />
      </span>
    </label>
  );
}

function criarFaixa(categoriaId: string): FaixaPrecoLeitura {
  return {
    id: crypto.randomUUID(),
    categoria_id: categoriaId,
    fipe_de_centavos: 0,
    fipe_ate_centavos: 0,
    adesao_centavos: null,
    participacao_tipo: "fixa",
    participacao_centavos: 0,
    participacao_bps: null,
    cobra_rastreador: false,
    mensalidades: {},
  };
}

export function EditorTabelaPreco({
  item,
  alterar,
  regionais,
  categorias,
  planos,
  listasVeiculos,
}: {
  item: TabelaLeitura;
  alterar: (item: TabelaLeitura) => void;
  regionais: RegionalLeitura[];
  categorias: CategoriaLeitura[];
  planos: PlanoLeitura[];
  listasVeiculos: ListaVeiculosLeitura[];
}) {
  const [categoriaFiltro, setCategoriaFiltro] = useState("");

  function alterarFaixa(id: string, atualizada: FaixaPrecoLeitura) {
    alterar({
      ...item,
      faixas: item.faixas.map((faixa) => (faixa.id === id ? atualizada : faixa)),
    });
  }

  function adicionarFaixa() {
    if (!categorias[0]) {
      return;
    }
    const nova = criarFaixa(categoriaFiltro || categorias[0].id);
    alterar({ ...item, faixas: [...item.faixas, nova] });
  }

  function alterarTeto(categoriaId: string, valor: number | null) {
    const tetos = { ...item.teto_centavos };
    if (valor === null) {
      delete tetos[categoriaId];
    } else {
      tetos[categoriaId] = valor;
    }
    alterar({ ...item, teto_centavos: tetos });
  }

  const faixasVisiveis = categoriaFiltro
    ? item.faixas.filter((faixa) => faixa.categoria_id === categoriaFiltro)
    : item.faixas;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Campo
          rotulo="Nome da tabela"
          valor={item.nome}
          aoAlterar={(nome) => alterar({ ...item, nome })}
        />
        <label className="block min-w-0 text-sm font-medium text-zinc-700">
          Regional
          <select
            required
            value={item.regional_id}
            onChange={(event) => alterar({ ...item, regional_id: event.currentTarget.value })}
            className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-normal text-zinc-950 outline-none focus:border-[#0b6fd6]"
          >
            <option value="">Selecione</option>
            {regionais.map((regional) => (
              <option key={regional.id} value={regional.id}>
                {regional.nome}
              </option>
            ))}
          </select>
        </label>
        <Campo
          rotulo="Vigente de"
          tipo="date"
          valor={item.vigente_de}
          aoAlterar={(vigente_de) => alterar({ ...item, vigente_de })}
        />
        <Campo
          rotulo="Vigente até (opcional)"
          tipo="date"
          obrigatorio={false}
          valor={item.vigente_ate ?? ""}
          aoAlterar={(valor) => alterar({ ...item, vigente_ate: valor || null })}
        />
        <Dinheiro
          rotulo="Adesão padrão"
          centavos={item.adesao_padrao_centavos}
          alterar={(adesao_padrao_centavos) =>
            alterar({ ...item, adesao_padrao_centavos: adesao_padrao_centavos ?? 0 })
          }
        />
        <label className="block min-w-0 text-sm font-medium text-zinc-700">
          Lista de veículos
          <select
            required
            value={item.lista_veiculos_id}
            onChange={(event) =>
              alterar({ ...item, lista_veiculos_id: event.currentTarget.value })
            }
            className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-normal text-zinc-950 outline-none focus:border-[#0b6fd6]"
          >
            <option value="">Selecione</option>
            {listasVeiculos.map((lista) => (
              <option key={lista.id} value={lista.id}>
                {lista.id}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="rounded-2xl border border-zinc-200 p-4">
        <h4 className="font-semibold text-zinc-950">Tetos por categoria</h4>
        <p className="mt-1 text-sm text-zinc-600">
          O valor máximo coberto também determina o limite da tabela para cada categoria.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categorias.map((categoria) => (
            <Dinheiro
              key={categoria.id}
              rotulo={categoria.nome}
              centavos={item.teto_centavos[categoria.id] ?? null}
              obrigatorio={false}
              alterar={(valor) => alterarTeto(categoria.id, valor)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-zinc-200 p-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h4 className="font-semibold text-zinc-950">Faixas de preço</h4>
            <p className="mt-1 text-sm text-zinc-600">
              {item.faixas.length} faixas cadastradas · valores editados são gravados em centavos.
            </p>
          </div>
          <button
            type="button"
            onClick={adicionarFaixa}
            disabled={categorias.length === 0}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#0b6fd6] px-3 text-sm font-semibold text-[#0b6fd6] hover:bg-blue-50 disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
            Adicionar faixa
          </button>
        </header>

        <label className="block max-w-sm text-sm font-medium text-zinc-700">
          Filtrar por categoria
          <select
            value={categoriaFiltro}
            onChange={(event) => setCategoriaFiltro(event.currentTarget.value)}
            className="mt-1 h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-normal outline-none focus:border-[#0b6fd6]"
          >
            <option value="">Todas as categorias</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nome}
              </option>
            ))}
          </select>
        </label>

        {faixasVisiveis.length === 0 ? (
          <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600">
            Nenhuma faixa nesta categoria. Adicione uma faixa para configurar os valores.
          </p>
        ) : (
          <div className="max-h-[36rem] space-y-3 overflow-y-auto pr-1">
            {faixasVisiveis.map((faixa) => (
              <article
                key={faixa.id}
                className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4"
              >
                <header className="flex items-center justify-between gap-2">
                  <h5 className="font-semibold text-zinc-900">
                    Faixa ·{" "}
                    {categorias.find((categoria) => categoria.id === faixa.categoria_id)?.nome ??
                      faixa.categoria_id}
                  </h5>
                  <button
                    type="button"
                    onClick={() =>
                      alterar({
                        ...item,
                        faixas: item.faixas.filter((atual) => atual.id !== faixa.id),
                      })
                    }
                    aria-label="Remover faixa"
                    className="inline-flex size-9 items-center justify-center rounded-lg border border-rose-200 text-rose-800 hover:bg-rose-50"
                  >
                    <FontAwesomeIcon icon={faTrashCan} aria-hidden="true" />
                  </button>
                </header>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <label className="block text-sm font-medium text-zinc-700">
                    Categoria
                    <select
                      value={faixa.categoria_id}
                      onChange={(event) =>
                        alterarFaixa(faixa.id, {
                          ...faixa,
                          categoria_id: event.currentTarget.value,
                        })
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-normal outline-none focus:border-[#0b6fd6]"
                    >
                      {categorias.map((categoria) => (
                        <option key={categoria.id} value={categoria.id}>
                          {categoria.nome}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Dinheiro
                    rotulo="FIPE de"
                    centavos={faixa.fipe_de_centavos}
                    alterar={(valor) =>
                      alterarFaixa(faixa.id, {
                        ...faixa,
                        fipe_de_centavos: valor ?? 0,
                      })
                    }
                  />
                  <Dinheiro
                    rotulo="FIPE até"
                    centavos={faixa.fipe_ate_centavos}
                    alterar={(valor) =>
                      alterarFaixa(faixa.id, {
                        ...faixa,
                        fipe_ate_centavos: valor ?? 0,
                      })
                    }
                  />
                  <Dinheiro
                    rotulo="Adesão da faixa (opcional)"
                    centavos={faixa.adesao_centavos}
                    obrigatorio={false}
                    alterar={(adesao_centavos) =>
                      alterarFaixa(faixa.id, { ...faixa, adesao_centavos })
                    }
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
                  <label className="block text-sm font-medium text-zinc-700">
                    Participação
                    <select
                      value={faixa.participacao_tipo}
                      onChange={(event) => {
                        const participacao_tipo = event.currentTarget.value as
                          | "fixa"
                          | "percentual";
                        alterarFaixa(
                          faixa.id,
                          participacao_tipo === "fixa"
                            ? {
                                ...faixa,
                                participacao_tipo,
                                participacao_centavos: 0,
                                participacao_bps: null,
                              }
                            : {
                                ...faixa,
                                participacao_tipo,
                                participacao_centavos: null,
                                participacao_bps: 0,
                              },
                        );
                      }}
                      className="mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-normal outline-none focus:border-[#0b6fd6]"
                    >
                      <option value="fixa">Valor fixo</option>
                      <option value="percentual">Percentual do FIPE</option>
                    </select>
                  </label>
                  {faixa.participacao_tipo === "fixa" ? (
                    <Dinheiro
                      rotulo="Participação fixa"
                      centavos={faixa.participacao_centavos}
                      alterar={(participacao_centavos) =>
                        alterarFaixa(faixa.id, {
                          ...faixa,
                          participacao_centavos: participacao_centavos ?? 0,
                        })
                      }
                    />
                  ) : (
                    <Campo
                      rotulo="Participação percentual"
                      tipo="number"
                      minimo="0"
                      passo="0.01"
                      valor={
                        faixa.participacao_bps === null
                          ? ""
                          : faixa.participacao_bps / 100
                      }
                      aoAlterar={(valor) =>
                        alterarFaixa(faixa.id, {
                          ...faixa,
                          participacao_centavos: null,
                          participacao_bps: Math.round(Number(valor) * 100),
                        })
                      }
                    />
                  )}
                  <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-700">
                    <input
                      type="checkbox"
                      checked={faixa.cobra_rastreador}
                      onChange={(event) =>
                        alterarFaixa(faixa.id, {
                          ...faixa,
                          cobra_rastreador: event.currentTarget.checked,
                        })
                      }
                      className="accent-[#0b6fd6]"
                    />
                    Exige rastreador
                  </label>
                </div>

                <fieldset>
                  <legend className="text-sm font-semibold text-zinc-800">
                    Mensalidades por plano
                  </legend>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {planos.map((plano) => {
                      const temPlano = Object.hasOwn(faixa.mensalidades, plano.id);
                      return (
                        <div
                          key={plano.id}
                          className="flex min-w-0 items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3"
                        >
                          <input
                            type="checkbox"
                            aria-label={`Disponibilizar ${plano.nome} nesta faixa`}
                            checked={temPlano}
                            onChange={(event) => {
                              const mensalidades = { ...faixa.mensalidades };
                              if (event.currentTarget.checked) {
                                mensalidades[plano.id] = 0;
                              } else {
                                delete mensalidades[plano.id];
                              }
                              alterarFaixa(faixa.id, { ...faixa, mensalidades });
                            }}
                            className="accent-[#0b6fd6]"
                          />
                          <span className="min-w-0 flex-1 text-sm text-zinc-800">
                            {plano.nome}
                            {temPlano ? (
                              <span className="block text-xs text-zinc-500">Disponível</span>
                            ) : null}
                          </span>
                          {temPlano ? (
                            <Dinheiro
                              rotulo={`Mensalidade ${plano.nome}`}
                              centavos={faixa.mensalidades[plano.id]}
                              alterar={(valor) =>
                                alterarFaixa(faixa.id, {
                                  ...faixa,
                                  mensalidades: {
                                    ...faixa.mensalidades,
                                    [plano.id]: valor ?? 0,
                                  },
                                })
                              }
                            />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
