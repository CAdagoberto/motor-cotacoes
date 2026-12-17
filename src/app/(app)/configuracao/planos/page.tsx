import { io } from "next/cache";
import { Suspense } from "react";
import { CarregandoCatalogo } from "@/components/app/configuracao/carregando-catalogo";
import { GerenciadorCatalogo } from "@/components/app/configuracao/gerenciador-catalogo";
import {
  listarAdicionais,
  listarPlanos,
  listarRegionais,
  listarServicos,
} from "@/modules/configuracoes";

export default function PlanosPage() {
  return (
    <Suspense fallback={<CarregandoCatalogo />}>
      <ConteudoPlanos />
    </Suspense>
  );
}

async function ConteudoPlanos() {
  await io();
  const [planos, regionais, servicos, adicionais] = await Promise.all([
    listarPlanos(),
    listarRegionais(),
    listarServicos(),
    listarAdicionais(),
  ]);

  return (
    <GerenciadorCatalogo
      tipo="planos"
      itens={planos}
      regionais={regionais}
      servicos={servicos}
      adicionais={adicionais}
    />
  );
}
