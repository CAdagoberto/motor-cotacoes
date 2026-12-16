import { redirect } from "next/navigation";
import { obterUsuarioAutenticado } from "@/modules/auth";

export default async function ConfiguracaoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const usuario = await obterUsuarioAutenticado();
  if (usuario.perfil !== "administrador") {
    redirect("/");
  }

  return children;
}
