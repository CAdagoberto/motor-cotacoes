import { io } from "next/cache";
import { Suspense } from "react";
import { CarregandoCatalogo } from "@/components/app/configuracao/carregando-catalogo";
import { TabelaConfig } from "@/components/app/tabela-config";
import { listarUsuarios } from "@/modules/configuracoes";

export default function UsuariosPage() {
  return (
    <Suspense fallback={<CarregandoCatalogo />}>
      <ConteudoUsuarios />
    </Suspense>
  );
}

async function ConteudoUsuarios() {
  await io();
  const usuarios = await listarUsuarios();

  return (
    <TabelaConfig
      titulo="Usuários"
      descricao={`${usuarios.length} ${usuarios.length === 1 ? "acesso cadastrado" : "acessos cadastrados"}`}
      colunas={["E-mail", "Perfil"]}
      linhas={usuarios.map((item) => [
        item.email,
        item.perfil === "administrador" ? "Administrador" : "Vendedor",
      ])}
    />
  );
}
