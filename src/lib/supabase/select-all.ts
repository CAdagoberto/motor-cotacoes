import type { SupabaseClient } from "@supabase/supabase-js";

export async function selectAll<T>(
  client: SupabaseClient,
  table: string,
  columns = "*",
): Promise<T[]> {
  const pageSize = 1000;
  const { count, error: countError } = await client
    .from(table)
    .select("*", { count: "exact", head: true });

  if (countError) {
    throw new Error(`Falha ao ler ${table}.`);
  }

  const total = count ?? 0;
  if (total === 0) {
    return [];
  }

  const paginas = await Promise.all(
    Array.from({ length: Math.ceil(total / pageSize) }, async (_, indice) => {
      const inicio = indice * pageSize;
      const { data, error } = await client
        .from(table)
        .select(columns)
        .range(inicio, inicio + pageSize - 1);
      if (error) {
        throw new Error(`Falha ao ler ${table}.`);
      }
      return (data ?? []) as T[];
    }),
  );

  return paginas.flat();
}
