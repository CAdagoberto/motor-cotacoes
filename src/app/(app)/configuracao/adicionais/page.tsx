import { io } from "next/cache";
import { Suspense } from "react";
import { CarregandoCatalogo } from "@/components/app/configuracao/carregando-catalogo";
import { GerenciadorCatalogo } from "@/components/app/configuracao/gerenciador-catalogo";
import { listarAdicionais } from "@/modules/configuracoes";

export default function AdicionaisPage() {
  return (
    <Suspense fallback={<CarregandoCatalogo />}>
      <ConteudoAdicionais />
    </Suspense>
  );
}

async function ConteudoAdicionais() {
  await io();
  const adicionais = await listarAdicionais();

  return <GerenciadorCatalogo tipo="adicionais" itens={adicionais} />;
}
