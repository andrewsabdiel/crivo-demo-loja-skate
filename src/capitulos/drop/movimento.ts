import { useSyncExternalStore } from "react";

// "Prefere menos movimento" do sistema, acompanhado ao vivo (Drop e "Monte o seu").
const CONSULTA = "(prefers-reduced-motion: reduce)";

function ouvir(aviso: () => void): () => void {
  const m = window.matchMedia(CONSULTA);
  m.addEventListener("change", aviso);
  return () => m.removeEventListener("change", aviso);
}

export function querMenosMovimento(): boolean {
  return typeof window !== "undefined" && window.matchMedia(CONSULTA).matches;
}

export function useMenosMovimento(): boolean {
  return useSyncExternalStore(ouvir, querMenosMovimento, () => false);
}
