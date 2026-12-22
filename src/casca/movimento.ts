import { useSyncExternalStore } from "react";

// Preferência de movimento reduzido do sistema, lida uma vez por chamada e acompanhada por hook.

const CONSULTA = "(prefers-reduced-motion: reduce)";

export function movimentoReduzido(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(CONSULTA).matches;
}

function assinar(avisar: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const m = window.matchMedia(CONSULTA);
  m.addEventListener("change", avisar);
  return () => m.removeEventListener("change", avisar);
}

export function useMovimentoReduzido(): boolean {
  return useSyncExternalStore(assinar, movimentoReduzido, () => false);
}
