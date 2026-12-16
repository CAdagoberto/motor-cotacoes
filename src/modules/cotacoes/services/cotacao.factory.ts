import { createAdminClient } from "@/lib/supabase/admin";
import { CotacaoController } from "../controllers/cotacao.controller";
import { CotacaoHistoryController } from "../controllers/cotacao-history.controller";
import { CatalogoCacheRepository } from "../repositories/catalogo-cache";
import { SupabaseCatalogoRepository } from "../repositories/supabase-catalogo.repository";
import { SupabaseCotacaoRepository } from "../repositories/supabase-cotacao.repository";
import { CotacaoHistoryService } from "./cotacao-history.service";
import { CotacaoService } from "./cotacao.service";

function criarRepositorios() {
  const client = createAdminClient();
  return {
    catalogo: new CatalogoCacheRepository(new SupabaseCatalogoRepository(client)),
    cotacoes: new SupabaseCotacaoRepository(client),
  };
}

export function criarCotacaoController(): CotacaoController {
  const repositorios = criarRepositorios();
  return new CotacaoController(new CotacaoService(repositorios.catalogo, repositorios.cotacoes));
}

export function criarCotacaoHistoryController(): CotacaoHistoryController {
  const repositorios = criarRepositorios();
  return new CotacaoHistoryController(new CotacaoHistoryService(repositorios.cotacoes));
}
