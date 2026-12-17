import { connection } from "next/server";
import { TabelaConfig } from "@/components/app/tabela-config";
import { listarUsuarios } from "@/modules/configuracoes";

export default async function UsuariosPage() {
  await connection();
  const usuarios = await listarUsuarios();

  return (
    <TabelaConfig
      colunas={["E-mail", "Perfil"]}
      linhas={usuarios.map((item) => [item.email, item.perfil])}
    />
  );
}
