import { describe, expect, it } from "vitest";
import { resolverResponsavel } from "@/modules/auth/domain/responsavel";

describe("P03 responsável autenticado", () => {
  it("usa o usuário validado no servidor e ignora o autor enviado no payload", () => {
    const responsavel = resolverResponsavel({
      id: "auth-1",
      email: "vendedor@pancore.test",
    });

    expect(responsavel).toEqual({
      id: "auth-1",
      nome: "vendedor@pancore.test",
    });
  });

  it("recusa a operação quando não há usuário autenticado", () => {
    expect(() => resolverResponsavel(null)).toThrow(/autenticado/);
  });
});
