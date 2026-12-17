import Image from "next/image";
import { MARCA } from "@/config/brand";

const MARCAS_DE_FUNDO = [
  { id: "a", top: "-14%", left: "-18%", width: 300, rotate: -22, opacity: 0.22 },
  { id: "b", top: "-6%", left: "84%", width: 230, rotate: 18, opacity: 0.2 },
  { id: "c", top: "10%", left: "8%", width: 140, rotate: -32, opacity: 0.14 },
  { id: "d", top: "18%", left: "78%", width: 180, rotate: 12, opacity: 0.16 },
  { id: "e", top: "22%", left: "-12%", width: 160, rotate: 28, opacity: 0.15 },
  { id: "f", top: "28%", left: "88%", width: 260, rotate: -16, opacity: 0.18 },
  { id: "g", top: "36%", left: "45%", width: 120, rotate: -8, opacity: 0.13 },
  { id: "h", top: "42%", left: "-10%", width: 150, rotate: 20, opacity: 0.16 },
  { id: "i", top: "50%", left: "82%", width: 190, rotate: -24, opacity: 0.12 },
  { id: "j", top: "58%", left: "-22%", width: 340, rotate: 14, opacity: 0.2 },
  { id: "k", top: "62%", left: "65%", width: 170, rotate: -12, opacity: 0.15 },
  { id: "l", top: "70%", left: "86%", width: 210, rotate: 26, opacity: 0.2 },
  { id: "m", top: "74%", left: "10%", width: 280, rotate: -8, opacity: 0.16 },
  { id: "n", top: "82%", left: "-14%", width: 160, rotate: 18, opacity: 0.14 },
  { id: "o", top: "86%", left: "58%", width: 130, rotate: -20, opacity: 0.13 },
  { id: "p", top: "88%", left: "84%", width: 180, rotate: 10, opacity: 0.17 },
  { id: "q", top: "4%", left: "42%", width: 150, rotate: -18, opacity: 0.14 },
  { id: "r", top: "16%", left: "18%", width: 170, rotate: 24, opacity: 0.13 },
  { id: "s", top: "32%", left: "58%", width: 190, rotate: -12, opacity: 0.15 },
  { id: "t", top: "46%", left: "24%", width: 140, rotate: 18, opacity: 0.12 },
  { id: "u", top: "54%", left: "52%", width: 160, rotate: -26, opacity: 0.14 },
  { id: "v", top: "66%", left: "-8%", width: 180, rotate: 14, opacity: 0.15 },
  { id: "w", top: "78%", left: "38%", width: 170, rotate: -16, opacity: 0.13 },
  { id: "x", top: "94%", left: "54%", width: 150, rotate: 22, opacity: 0.14 },
] as const;

const MARCAS_DE_FUNDO_MOBILE = [
  { id: "m1", top: "-8%", left: "-22%", width: 180, rotate: -24, opacity: 0.1 },
  { id: "m2", top: "8%", left: "58%", width: 150, rotate: 18, opacity: 0.09 },
  { id: "m3", top: "22%", left: "-16%", width: 130, rotate: 12, opacity: 0.08 },
  { id: "m4", top: "38%", left: "68%", width: 120, rotate: -20, opacity: 0.08 },
  { id: "m5", top: "62%", left: "-20%", width: 170, rotate: 16, opacity: 0.09 },
  { id: "m6", top: "74%", left: "54%", width: 160, rotate: -14, opacity: 0.1 },
  { id: "m7", top: "86%", left: "18%", width: 140, rotate: 22, opacity: 0.08 },
] as const;

type FundoLogosVireloProps = {
  densidade?: "cheia" | "pouca";
  tom?: "cinza" | "azul";
};

export function FundoLogosVirelo({
  densidade = "cheia",
  tom = "cinza",
}: FundoLogosVireloProps) {
  const marcas = densidade === "pouca" ? MARCAS_DE_FUNDO_MOBILE : MARCAS_DE_FUNDO;
  const src = tom === "azul" ? MARCA.logoSrc : MARCA.logoCinzaSrc;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {marcas.map((marca) => (
        <Image
          key={marca.id}
          src={src}
          alt=""
          width={marca.width}
          height={Math.round(marca.width * 0.54)}
          className="absolute h-auto max-w-none"
          style={{
            top: marca.top,
            left: marca.left,
            width: marca.width,
            opacity: marca.opacity,
            transform: `rotate(${marca.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}
