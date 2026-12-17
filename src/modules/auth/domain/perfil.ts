export type PerfilUsuario = "vendedor" | "administrador";

export function resolverPerfil(valor: unknown): PerfilUsuario {
  if (valor === "administrador" || valor === "admin") {
    return "administrador";
  }

  return "vendedor";
}

export function ehAdministrador(perfil: PerfilUsuario): boolean {
  return perfil === "administrador";
}
