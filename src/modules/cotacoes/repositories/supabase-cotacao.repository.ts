import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CotacaoPersistida,
  CotacaoPainelResumo,
  CotacaoResumo,
  FiltroHistorico,
  NovaCotacaoPersistida,
  SnapshotCotacaoPersistido,
} from "../models/types/historico";
import { projetarCotacaoParaPainel } from "../domain/resumo-painel";
import type { CotacaoRepository } from "./cotacao.repository";

type CotacaoRow = {
  id: string;
  numero: number;
  criado_em: string;
  data_comercial: string;
  autor_id: string | null;
  autor_nome: string;
  cliente_id: string | null;
  negociacao_id: string | null;
  status: "ok" | "fora_da_tabela";
  motivo: CotacaoPersistida["motivo"];
  snapshot: SnapshotCotacaoPersistido;
};

const RESUMO_COLUNAS =
  "id, numero, criado_em, data_comercial, autor_id, autor_nome, cliente_id, negociacao_id, status, motivo";

function asDate(value: string): string {
  return value.slice(0, 10);
}

function mapearResumo(row: Omit<CotacaoRow, "snapshot">): CotacaoResumo {
  return {
    id: row.id,
    numero: row.numero,
    criado_em: row.criado_em,
    data_comercial: asDate(row.data_comercial),
    autor: { id: row.autor_id ?? "legado", nome: row.autor_nome },
    cliente_id: row.cliente_id,
    negociacao_id: row.negociacao_id,
    status: row.status,
    motivo: row.motivo,
  };
}

function mapearRegistro(row: CotacaoRow): CotacaoPersistida {
  return {
    ...mapearResumo(row),
    snapshot: row.snapshot,
  };
}

export class SupabaseCotacaoRepository implements CotacaoRepository {
  constructor(private readonly client: SupabaseClient) {}

  async confirmar(entrada: NovaCotacaoPersistida): Promise<CotacaoPersistida> {
    const { data, error } = await this.client.rpc("confirmar_cotacao", {
      p_autor_id: entrada.autor.id,
      p_autor_nome: entrada.autor.nome,
      p_data_comercial: entrada.dataComercial,
      p_cliente_id: entrada.clienteId ?? null,
      p_snapshot: entrada.snapshot,
      p_chave_idempotencia: entrada.chaveIdempotencia ?? null,
      ...(entrada.negociacaoId ? { p_negociacao_id: entrada.negociacaoId } : {}),
    });

    if (error || !data) {
      throw new Error("Falha ao gravar o snapshot da cotação.");
    }

    const row = (Array.isArray(data) ? data[0] : data) as CotacaoRow;
    if (!row) {
      throw new Error("Falha ao gravar o snapshot da cotação.");
    }

    return mapearRegistro(row);
  }

  async buscarPorId(id: string): Promise<CotacaoPersistida | null> {
    const { data, error } = await this.client
      .from("cotacoes")
      .select(`${RESUMO_COLUNAS}, snapshot`)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error("Falha ao consultar o snapshot da cotação.");
    }

    return data ? mapearRegistro(data as CotacaoRow) : null;
  }

  async buscarPorNumero(numero: number): Promise<CotacaoPersistida | null> {
    const { data, error } = await this.client
      .from("cotacoes")
      .select(`${RESUMO_COLUNAS}, snapshot`)
      .eq("numero", numero)
      .maybeSingle();

    if (error) {
      throw new Error("Falha ao consultar o snapshot da cotação.");
    }

    return data ? mapearRegistro(data as CotacaoRow) : null;
  }

  async listar(filtro: FiltroHistorico = {}): Promise<CotacaoResumo[]> {
    const limite = filtro.limite ?? 50;
    const offset = filtro.offset ?? 0;
    let consulta = this.client
      .from("cotacoes")
      .select(RESUMO_COLUNAS)
      .order("numero", { ascending: false })
      .range(offset, offset + limite - 1);

    if (filtro.responsavelId) {
      consulta = consulta.eq("autor_id", filtro.responsavelId);
    }
    if (filtro.clienteId) {
      consulta = consulta.eq("cliente_id", filtro.clienteId);
    }
    if (filtro.status) {
      consulta = consulta.eq("status", filtro.status);
    }
    if (filtro.motivo) {
      consulta = consulta.eq("motivo", filtro.motivo);
    }
    if (filtro.de) {
      consulta = consulta.gte("criado_em", filtro.de);
    }
    if (filtro.ate) {
      consulta = consulta.lte("criado_em", filtro.ate);
    }
    if (filtro.dataInicial) {
      consulta = consulta.gte("data_comercial", filtro.dataInicial);
    }
    if (filtro.dataFinal) {
      consulta = consulta.lte("data_comercial", filtro.dataFinal);
    }

    const { data, error } = await consulta;
    if (error) {
      throw new Error("Falha ao listar o histórico de cotações.");
    }

    return ((data ?? []) as Array<Omit<CotacaoRow, "snapshot">>).map(mapearResumo);
  }

  async listarPainel(
    responsavelId: string,
    limite: number,
  ): Promise<CotacaoPainelResumo[]> {
    const { data, error } = await this.client
      .from("cotacoes")
      .select(`${RESUMO_COLUNAS}, snapshot`)
      .eq("autor_id", responsavelId)
      .order("numero", { ascending: false })
      .limit(limite);

    if (error) {
      throw new Error("Falha ao carregar o resumo das últimas cotações.");
    }

    return ((data ?? []) as CotacaoRow[])
      .map(mapearRegistro)
      .map(projetarCotacaoParaPainel);
  }
}
