"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightFromBracket } from "@fortawesome/free-solid-svg-icons";

export function BotaoSair() {
  async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/login");
  }

  return (
    <button
      type="button"
      onClick={sair}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-300 hover:bg-white/10 hover:text-white"
    >
      <FontAwesomeIcon icon={faRightFromBracket} className="h-4 w-4" />
      Sair
    </button>
  );
}
