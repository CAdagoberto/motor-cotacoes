import { createAdminClient } from "@/lib/supabase/admin";
import { CotacaoController } from "../controllers/cotacao.controller";
import { CatalogoCacheRepository } from "../repositories/catalogo-cache";
import { SupabaseCatalogoRepository } from "../repositories/supabase-catalogo.repository";
import { SupabaseCotacaoRepository } from "../repositories/supabase-cotacao.repository";
import { CotacaoService } from "./cotacao.service";

export function criarCotacaoController(): CotacaoController {
  const client = createAdminClient();
  const service = new CotacaoService(
    new CatalogoCacheRepository(new SupabaseCatalogoRepository(client)),
    new SupabaseCotacaoRepository(client),
  );
  return new CotacaoController(service);
}
