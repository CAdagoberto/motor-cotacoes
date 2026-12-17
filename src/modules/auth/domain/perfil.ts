export type PerfilUsuario = "vendedor" | "administrador";

export function resolverPerfil(): PerfilUsuario {
  return "administrador";
}

export function ehAdministrador(perfil: PerfilUsuario): boolean {
  return perfil === "administrador";
}
