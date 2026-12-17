import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors/app-error";
import {
  parseNegociacaoRascunho,
  type DadosNegociacaoRascunho,
  type NegociacaoRascunho,
} from "../models/negociacao-rascunho";

type NegociacaoRascunhoRow = {
  id: string;
  dados: unknown;
  atualizado_em: string;
};

function erroDaTabelaRascunhos(error: { code?: string }, mensagem: string): AppError {
  if (error.code === "PGRST205") {
    return new AppError(
      "CONFIGURATION_ERROR",
      "A tabela de rascunhos ainda não existe no Supabase. Aplique a migration supabase/migrations/202612160005_negociacao_rascunhos.sql.",
      503,
      { expose: true, cause: error },
    );
  }

  return new AppError("INTERNAL_ERROR", mensagem, 500, {
    expose: false,
    cause: error,
  });
}

function mapearRascunho(row: NegociacaoRascunhoRow): NegociacaoRascunho {
  const dados = parseNegociacaoRascunho(row.dados);
  if (!dados) {
    throw new AppError(
      "INTERNAL_ERROR",
      "O rascunho salvo possui dados inválidos.",
      500,
      { expose: false },
    );
  }

  return {
    id: row.id,
    dados,
    atualizadoEm: row.atualizado_em,
  };
}

export class SupabaseNegociacaoRascunhoRepository {
  constructor(private readonly client: SupabaseClient) {}

  async buscarPorUsuario(usuarioId: string): Promise<NegociacaoRascunho | null> {
    const { data, error } = await this.client
      .from("negociacao_rascunhos")
      .select("id, dados, atualizado_em")
      .eq("usuario_id", usuarioId)
      .maybeSingle();

    if (error) {
      throw erroDaTabelaRascunhos(error, "Falha ao consultar o rascunho da negociação.");
    }

    return data ? mapearRascunho(data as NegociacaoRascunhoRow) : null;
  }

  async salvar(
    usuarioId: string,
    dados: DadosNegociacaoRascunho,
  ): Promise<NegociacaoRascunho> {
    const { data, error } = await this.client
      .from("negociacao_rascunhos")
      .upsert(
        {
          usuario_id: usuarioId,
          dados,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: "usuario_id" },
      )
      .select("id, dados, atualizado_em")
      .single();

    if (error || !data) {
      throw erroDaTabelaRascunhos(
        error ?? { code: "UNKNOWN" },
        "Falha ao salvar o rascunho da negociação.",
      );
    }

    return mapearRascunho(data as NegociacaoRascunhoRow);
  }

  async removerPorUsuario(usuarioId: string): Promise<void> {
    const { error } = await this.client
      .from("negociacao_rascunhos")
      .delete()
      .eq("usuario_id", usuarioId);

    if (error) {
      throw erroDaTabelaRascunhos(error, "Falha ao remover o rascunho da negociação.");
    }
  }
}
