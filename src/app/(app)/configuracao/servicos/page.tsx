import { io } from "next/cache";
import { Suspense } from "react";
import { CarregandoCatalogo } from "@/components/app/configuracao/carregando-catalogo";
import { GerenciadorCatalogo } from "@/components/app/configuracao/gerenciador-catalogo";
import { listarServicos } from "@/modules/configuracoes";

export default function ServicosPage() {
  return (
    <Suspense fallback={<CarregandoCatalogo />}>
      <ConteudoServicos />
    </Suspense>
  );
}

async function ConteudoServicos() {
  await io();
  const servicos = await listarServicos();

  return <GerenciadorCatalogo tipo="servicos" itens={servicos} />;
}
