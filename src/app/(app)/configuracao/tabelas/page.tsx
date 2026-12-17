import { io } from "next/cache";
import { Suspense } from "react";
import { CarregandoCatalogo } from "@/components/app/configuracao/carregando-catalogo";
import { GerenciadorCatalogo } from "@/components/app/configuracao/gerenciador-catalogo";
import {
  listarCategorias,
  listarListasVeiculos,
  listarPlanos,
  listarRegionais,
  listarTabelas,
} from "@/modules/configuracoes";

export default function TabelasPage() {
  return (
    <Suspense fallback={<CarregandoCatalogo />}>
      <ConteudoTabelas />
    </Suspense>
  );
}

async function ConteudoTabelas() {
  await io();
  const [tabelas, regionais, categorias, planos, listasVeiculos] = await Promise.all([
    listarTabelas(),
    listarRegionais(),
    listarCategorias(),
    listarPlanos(),
    listarListasVeiculos(),
  ]);

  return (
    <GerenciadorCatalogo
      tipo="tabelas"
      itens={tabelas}
      regionais={regionais}
      categorias={categorias}
      planos={planos}
      listasVeiculos={listasVeiculos}
    />
  );
}
