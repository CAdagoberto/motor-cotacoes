import { connection } from "next/server";
import { TabelaConfig } from "@/components/app/tabela-config";
import { listarUsuarios } from "@/modules/configuracoes";

export default async function UsuariosPage() {
  await connection();
  const usuarios = await listarUsuarios();

  return (
    <TabelaConfig
      titulo="Usuários"
      descricao="Contas com acesso ao sistema e o perfil de cada uma."
      colunas={["E-mail", "Perfil"]}
      linhas={usuarios.map((item) => [item.email, item.perfil])}
    />
  );
}
