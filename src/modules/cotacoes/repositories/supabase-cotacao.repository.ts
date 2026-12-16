import type { SupabaseClient } from "@supabase/supabase-js";
import type { CotacaoResult, SnapshotCotacao } from "../models/types/cotacao";
import type { CotacaoRepository, NovaCotacaoPersistida } from "./cotacao.repository";

type CotacaoRow = {
  numero: number;
  criado_em: string;
  autor: string;
  snapshot: CotacaoResult;
};

export class SupabaseCotacaoRepository implements CotacaoRepository {
  constructor(private readonly client: SupabaseClient) {}

  async confirmar(entrada: NovaCotacaoPersistida): Promise<SnapshotCotacao> {
    const { data, error } = await this.client.rpc("confirmar_cotacao", {
      p_autor: entrada.autor,
      p_snapshot: entrada.resultado,
    });

    if (error || !data) {
      throw new Error("Falha ao gravar o snapshot da cotação.");
    }

    const row = (Array.isArray(data) ? data[0] : data) as CotacaoRow;
    if (!row) {
      throw new Error("Falha ao gravar o snapshot da cotação.");
    }
    return {
      numero: row.numero,
      criado_em: row.criado_em,
      autor: row.autor,
      resultado: row.snapshot,
    };
  }

  async buscarPorNumero(numero: number): Promise<SnapshotCotacao | null> {
    const { data, error } = await this.client
      .from("cotacoes")
      .select("numero, criado_em, autor, snapshot")
      .eq("numero", numero)
      .maybeSingle();

    if (error) {
      throw new Error("Falha ao consultar o snapshot da cotação.");
    }

    if (!data) {
      return null;
    }

    const row = data as CotacaoRow;
    return {
      numero: row.numero,
      criado_em: row.criado_em,
      autor: row.autor,
      resultado: row.snapshot,
    };
  }
}
