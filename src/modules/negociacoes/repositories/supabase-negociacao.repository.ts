import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors/app-error";
import type {
  ClienteNegociacao,
  DadosLeadNegociacao,
  EtapaFunil,
  NegociacaoFunil,
} from "../models/negociacao";

type CotacaoRelacionada = {
  id: string;
  numero: number;
  status: "ok" | "fora_da_tabela";
};

type NegociacaoRow = Omit<
  NegociacaoFunil,
  | "cliente"
  | "cotacao_id"
  | "cotacao_numero"
  | "cotacao_status"
  | "rascunho_id"
  | "aguardando_plano"
  | "plano_selecionado_pendente"
> & {
  cliente: ClienteNegociacao | ClienteNegociacao[] | null;
  cotacoes: CotacaoRelacionada[] | null;
};

function mapearNegociacao(row: NegociacaoRow): NegociacaoFunil {
  const { cotacoes, cliente, ...negociacao } = row;
  const ultimaCotacao = [...(cotacoes ?? [])].sort((a, b) => b.numero - a.numero)[0];
  return {
    ...negociacao,
    cotacao_id: ultimaCotacao?.id ?? null,
    cotacao_numero: ultimaCotacao?.numero ?? null,
    cotacao_status: ultimaCotacao?.status ?? null,
    cliente: Array.isArray(cliente) ? (cliente[0] ?? null) : cliente,
  };
}

function erroRepositorio(error: { code?: string; message?: string }, mensagem: string): AppError {
  if (error.code === "PGRST202" || error.code === "PGRST205") {
    return new AppError(
      "CONFIGURATION_ERROR",
      "As tabelas do funil ainda não existem no Supabase. Aplique a migration supabase/migrations/202612160007_clientes_funil.sql.",
      503,
      { expose: true, cause: error },
    );
  }

  return new AppError("INTERNAL_ERROR", mensagem, 500, {
    expose: false,
    cause: error,
  });
}

export class SupabaseNegociacaoRepository {
  constructor(private readonly client: SupabaseClient) {}

  async buscarClientes(usuarioId: string, termo: string): Promise<ClienteNegociacao[]> {
    const { data, error } = await this.client.rpc("buscar_clientes", {
      p_usuario_id: usuarioId,
      p_busca: termo,
    });

    if (error) {
      throw erroRepositorio(error, "Falha ao buscar clientes.");
    }

    return (data ?? []) as ClienteNegociacao[];
  }

  async listarPorUsuario(usuarioId: string): Promise<NegociacaoFunil[]> {
    const { data, error } = await this.client
      .from("negociacoes")
      .select(
        "id, etapa, placa, tipo, marca, modelo, ano_modelo, valor_fipe_centavos, base, uf, criado_em, atualizado_em, cliente:clientes(id, nome, celular, email), cotacoes(id, numero, status)",
      )
      .eq("usuario_id", usuarioId)
      .order("atualizado_em", { ascending: false })
      .limit(200);

    if (error) {
      throw erroRepositorio(error, "Falha ao consultar o funil de negociações.");
    }

    return ((data ?? []) as unknown as NegociacaoRow[]).map(mapearNegociacao);
  }

  async criarLead(
    usuarioId: string,
    dados: DadosLeadNegociacao,
  ): Promise<{ id: string; cliente_id: string }> {
    const { data, error } = await this.client.rpc("criar_negociacao", {
      p_usuario_id: usuarioId,
      p_cliente_id: dados.clienteId,
      p_cliente_nome: dados.entrada.cliente?.nome,
      p_cliente_celular: dados.entrada.cliente?.celular,
      p_cliente_email: dados.entrada.cliente?.email,
      p_placa: dados.entrada.placa,
      p_tipo: dados.entrada.tipo,
      p_marca: dados.entrada.marca,
      p_modelo: dados.entrada.modelo,
      p_ano_modelo: dados.entrada.ano_modelo,
      p_valor_fipe_centavos: dados.entrada.valor_fipe_centavos,
      p_base: dados.entrada.base,
      p_uf: dados.entrada.uf,
    });

    if (error || !data) {
      throw erroRepositorio(
        error ?? { code: "UNKNOWN" },
        "Falha ao criar a negociação.",
      );
    }

    const row = (Array.isArray(data) ? data[0] : data) as {
      id?: string;
      cliente_id?: string;
    };
    if (!row?.id || !row.cliente_id) {
      throw new AppError("INTERNAL_ERROR", "O Supabase retornou uma negociação inválida.", 500);
    }

    return { id: row.id, cliente_id: row.cliente_id };
  }

  async atualizarLead(
    usuarioId: string,
    negociacaoId: string,
    dados: DadosLeadNegociacao,
  ): Promise<{ id: string; cliente_id: string }> {
    const { data, error } = await this.client.rpc("atualizar_negociacao_lead", {
      p_usuario_id: usuarioId,
      p_negociacao_id: negociacaoId,
      p_cliente_id: dados.clienteId,
      p_cliente_nome: dados.entrada.cliente?.nome,
      p_cliente_celular: dados.entrada.cliente?.celular,
      p_cliente_email: dados.entrada.cliente?.email,
      p_placa: dados.entrada.placa,
      p_tipo: dados.entrada.tipo,
      p_marca: dados.entrada.marca,
      p_modelo: dados.entrada.modelo,
      p_ano_modelo: dados.entrada.ano_modelo,
      p_valor_fipe_centavos: dados.entrada.valor_fipe_centavos,
      p_base: dados.entrada.base,
      p_uf: dados.entrada.uf,
    });

    if (error || !data) {
      throw erroRepositorio(
        error ?? { code: "UNKNOWN" },
        "Falha ao atualizar a negociação.",
      );
    }

    const row = (Array.isArray(data) ? data[0] : data) as {
      id?: string;
      cliente_id?: string;
    };
    if (!row?.id || !row.cliente_id) {
      throw new AppError("NOT_FOUND", "A negociação não foi encontrada.", 404);
    }

    return { id: row.id, cliente_id: row.cliente_id };
  }

  async atualizarEtapa(
    usuarioId: string,
    negociacaoId: string,
    etapa: EtapaFunil,
  ): Promise<void> {
    const { data, error } = await this.client
      .from("negociacoes")
      .update({ etapa, atualizado_em: new Date().toISOString() })
      .eq("usuario_id", usuarioId)
      .eq("id", negociacaoId)
      .select("id")
      .maybeSingle();

    if (error) {
      throw erroRepositorio(error, "Falha ao atualizar a etapa da negociação.");
    }
    if (!data) {
      throw new AppError("NOT_FOUND", "A negociação não foi encontrada.", 404);
    }
  }
}
