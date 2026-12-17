import { describe, expect, it } from "vitest";
import { ehAdministrador, resolverPerfil } from "@/modules/auth/domain/perfil";

describe("perfil do usuário", () => {
  it("considera toda conta autenticada administradora enquanto não há vendedores", () => {
    expect(resolverPerfil()).toBe("administrador");
    expect(ehAdministrador("administrador")).toBe(true);
  });
});
