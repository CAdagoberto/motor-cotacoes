import Image from "next/image";
import { MARCA } from "@/config/brand";

type MarcaVireloProps = {
  tamanho?: "sm" | "md";
};

export function MarcaVirelo({ tamanho = "md" }: MarcaVireloProps) {
  const logo = tamanho === "sm" ? 36 : 52;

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
        <p className="text-sm font-semibold tracking-wide text-[#0b5cad]">{MARCA.nome}</p>
        {tamanho === "md" ? (
          <p className="text-xs text-zinc-500">{MARCA.slogan}</p>
        ) : null}
      </div>
    </div>
  );
}
