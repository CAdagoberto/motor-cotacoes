import { describe, expect, it } from "vitest";
import { nomeMarcaCurto, nomeModeloEnxuto, nomeVeiculoEnxuto } from "./nome-veiculo";

describe("nome do veículo no funil", () => {
  it("usa a marca curta do playbook e o começo do modelo", () => {
    expect(nomeMarcaCurto("VW - VolksWagen")).toBe("VW");
    expect(nomeModeloEnxuto("AMAROK T. Dark Label CD 2.0 4x4 Dies Aut")).toBe("Amarok");
    expect(nomeVeiculoEnxuto("VW - VolksWagen", "Gol City (Trend) 1.0 Mi Total Flex 8V 4p")).toBe(
      "VW Gol",
    );
    expect(nomeVeiculoEnxuto("Honda", "CITY Sedan EXL 1.5 Flex 16V 4p Mec.")).toBe("Honda City");
    expect(nomeVeiculoEnxuto("Hyundai", "Creta Attitude 1.6 16V Flex Aut.")).toBe("Hyundai Creta");
  });

  it("preserva famílias compostas citadas na lista", () => {
    expect(nomeModeloEnxuto("Corolla Cross XRE 2.0 Flex Aut.")).toBe("Corolla Cross");
    expect(nomeModeloEnxuto("T-Cross Sense 200 TSI")).toBe("T-Cross");
  });
});
