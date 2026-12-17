import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarValorFipe, listarMarcasFipe, listarModelosFipe } from "./fipe";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("consultas à API FIPE", () => {
  it("consulta modelos e reutiliza a resposta em cache", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ code: "321", name: "Corolla XEi" }]), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const primeiraConsulta = await listarModelosFipe("cars", "56");
    const segundaConsulta = await listarModelosFipe("cars", "56");

    expect(primeiraConsulta).toEqual([{ code: "321", name: "Corolla XEi" }]);
    expect(segundaConsulta).toEqual(primeiraConsulta);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://fipe.parallelum.com.br/api/v2/cars/brands/56/models",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("retorna o preço do veículo para o ano selecionado", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ price: "R$ 18.693,00", modelYear: 1995 }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const resultado = await buscarValorFipe("cars", "56", "2204", "1995-1");

    expect(resultado.price).toBe("R$ 18.693,00");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://fipe.parallelum.com.br/api/v2/cars/brands/56/models/2204/years/1995-1",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("permite uma nova consulta após a FIPE limitar uma requisição", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ code: "1", name: "Acura" }]), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(listarMarcasFipe("trucks")).rejects.toThrow("HTTP 429");
    await expect(listarMarcasFipe("trucks")).resolves.toEqual([{ code: "1", name: "Acura" }]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("encerra consultas travadas e permite tentar novamente", async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(
        (_input, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("A consulta foi cancelada.", "AbortError"));
            });
          }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ code: "2", name: "Honda" }]), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const consultaTravada = listarMarcasFipe("motorcycles");
    const falhaEsperada = expect(consultaTravada).rejects.toThrow("tempo limite");
    await vi.advanceTimersByTimeAsync(10_000);

    await falhaEsperada;
    await expect(listarMarcasFipe("motorcycles")).resolves.toEqual([
      { code: "2", name: "Honda" },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
