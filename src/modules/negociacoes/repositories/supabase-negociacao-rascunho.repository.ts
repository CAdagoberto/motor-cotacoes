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

  async listarPorUsuario(usuarioId: string): Promise<NegociacaoRascunho[]> {
    const { data, error } = await this.client
      .from("negociacao_rascunhos")
      .select("id, dados, atualizado_em")
      .eq("usuario_id", usuarioId)
      .order("atualizado_em", { ascending: false });

    if (error) {
      throw erroDaTabelaRascunhos(error, "Falha ao consultar os rascunhos da negociação.");
    }

    return (data ?? []).map((row) => mapearRascunho(row as NegociacaoRascunhoRow));
  }

  async buscarPorId(usuarioId: string, rascunhoId: string): Promise<NegociacaoRascunho | null> {
    const { data, error } = await this.client
      .from("negociacao_rascunhos")
      .select("id, dados, atualizado_em")
      .eq("usuario_id", usuarioId)
      .eq("id", rascunhoId)
      .maybeSingle();

    if (error) {
      throw erroDaTabelaRascunhos(error, "Falha ao consultar o rascunho da negociação.");
    }

    return data ? mapearRascunho(data as NegociacaoRascunhoRow) : null;
  }

  async criar(
    usuarioId: string,
    dados: DadosNegociacaoRascunho,
  ): Promise<NegociacaoRascunho> {
    const { data, error } = await this.client
      .from("negociacao_rascunhos")
      .insert({
        usuario_id: usuarioId,
        dados,
        atualizado_em: new Date().toISOString(),
      })
      .select("id, dados, atualizado_em")
      .single();

    if (error || !data) {
      throw erroDaTabelaRascunhos(
        error ?? { code: "UNKNOWN" },
        "Falha ao criar o rascunho da negociação.",
      );
    }

    return mapearRascunho(data as NegociacaoRascunhoRow);
  }

  async atualizar(
    usuarioId: string,
    rascunhoId: string,
    dados: DadosNegociacaoRascunho,
  ): Promise<NegociacaoRascunho> {
    const { data, error } = await this.client
      .from("negociacao_rascunhos")
      .update({ dados, atualizado_em: new Date().toISOString() })
      .eq("usuario_id", usuarioId)
      .eq("id", rascunhoId)
      .select("id, dados, atualizado_em")
      .maybeSingle();

    if (error) {
      throw erroDaTabelaRascunhos(error, "Falha ao atualizar o rascunho da negociação.");
    }
    if (!data) {
      throw new AppError("NOT_FOUND", "O rascunho não foi encontrado.", 404);
    }

    return mapearRascunho(data as NegociacaoRascunhoRow);
  }

  async remover(usuarioId: string, rascunhoId: string): Promise<void> {
    const { data, error } = await this.client
      .from("negociacao_rascunhos")
      .delete()
      .eq("usuario_id", usuarioId)
      .eq("id", rascunhoId)
      .select("id")
      .maybeSingle();

    if (error) {
      throw erroDaTabelaRascunhos(error, "Falha ao remover o rascunho da negociação.");
    }
    if (!data) {
      throw new AppError("NOT_FOUND", "O rascunho não foi encontrado.", 404);
    }
  }
}
