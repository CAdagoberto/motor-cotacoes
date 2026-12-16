import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ShellApp } from "@/components/app/shell-app";
import { obterUsuarioAutenticado } from "@/modules/auth";

export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await connection();

  try {
    const usuario = await obterUsuarioAutenticado();
    return <ShellApp usuario={usuario}>{children}</ShellApp>;
  } catch {
    redirect("/login");
  }
}
