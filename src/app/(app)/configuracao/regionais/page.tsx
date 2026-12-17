import { io } from "next/cache";
import { Suspense } from "react";
import { CarregandoCatalogo } from "@/components/app/configuracao/carregando-catalogo";
import { GerenciadorCatalogo } from "@/components/app/configuracao/gerenciador-catalogo";
import { listarRegionais } from "@/modules/configuracoes";

export default function RegionaisPage() {
  return (
    <Suspense fallback={<CarregandoCatalogo />}>
      <ConteudoRegionais />
    </Suspense>
  );
}

async function ConteudoRegionais() {
  await io();
  const regionais = await listarRegionais();

  return <GerenciadorCatalogo tipo="regionais" itens={regionais} />;
}
