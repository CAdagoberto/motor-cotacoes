export { resolverPerfil, ehAdministrador } from "./domain/perfil";
export type { PerfilUsuario } from "./domain/perfil";
export { resolverResponsavel } from "./domain/responsavel";
export type { UsuarioAutenticado } from "./domain/responsavel";
export {
  obterAdministradorAutenticado,
  obterResponsavelAutenticado,
  obterUsuarioAutenticado,
} from "./services/sessao.service";
