import { io } from "next/cache";
import { Suspense } from "react";
import { CarregandoCatalogo } from "@/components/app/configuracao/carregando-catalogo";
import { GerenciadorCatalogo } from "@/components/app/configuracao/gerenciador-catalogo";
import { listarBases, listarRegionais } from "@/modules/configuracoes";

export default function BasesPage() {
  return (
    <Suspense fallback={<CarregandoCatalogo />}>
      <ConteudoBases />
    </Suspense>
  );
}

async function ConteudoBases() {
  await io();
  const [bases, regionais] = await Promise.all([listarBases(), listarRegionais()]);

  return (
    <GerenciadorCatalogo tipo="bases" itens={bases} regionais={regionais} />
  );
}
