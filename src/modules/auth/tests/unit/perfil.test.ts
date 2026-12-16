import { describe, expect, it } from "vitest";
import { ehAdministrador, resolverPerfil } from "@/modules/auth/domain/perfil";

describe("perfil do usuário", () => {
  it("reconhece administrador pelos metadados da conta", () => {
    expect(resolverPerfil("administrador")).toBe("administrador");
    expect(resolverPerfil("admin")).toBe("administrador");
    expect(ehAdministrador("administrador")).toBe(true);
  });

  it("trata qualquer outro valor como vendedor", () => {
    expect(resolverPerfil(undefined)).toBe("vendedor");
    expect(resolverPerfil("vendedor")).toBe("vendedor");
    expect(ehAdministrador("vendedor")).toBe(false);
  });
});
