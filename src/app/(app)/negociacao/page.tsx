import { redirect } from "next/navigation";
import { ROTA_SIMULACAO } from "@/lib/destino-apos-login";

export default function NegociacaoPage() {
  redirect(ROTA_SIMULACAO);
}
