import Image from "next/image";
import { MARCA } from "@/config/brand";

type MarcaVireloProps = {
  tamanho?: "sm" | "md";
  empilhada?: boolean;
  tom?: "claro" | "escuro";
};

export function MarcaVirelo({
  tamanho = "md",
  empilhada = false,
  tom = "claro",
}: MarcaVireloProps) {
  const logo = tamanho === "sm" ? 36 : empilhada ? 72 : 52;

  if (empilhada) {
    return (
      <div className="flex flex-col items-center gap-2 text-center">
        <Image
          src={MARCA.logoSrc}
          alt=""
          width={logo}
          height={Math.round(logo * 0.54)}
          className="h-auto w-auto"
          priority
        />
        <p className="text-sm font-semibold tracking-[0.18em] text-[#0b6fd6] uppercase">
          {MARCA.nome}
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Image
        src={MARCA.logoSrc}
        alt=""
        width={logo}
        height={Math.round(logo * 0.54)}
        className="h-auto w-auto"
        priority
      />
      <div>
        <p
          className={`text-sm font-semibold tracking-wide ${
            tom === "escuro" ? "text-white" : "text-[#0b5cad]"
          }`}
        >
          {MARCA.nome}
        </p>
        {tamanho === "md" ? (
          <p className={`text-xs ${tom === "escuro" ? "text-white/70" : "text-zinc-500"}`}>
            {MARCA.slogan}
          </p>
        ) : null}
      </div>
    </div>
  );
}
