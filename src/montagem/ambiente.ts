import { useSyncExternalStore } from "react";
import type { FormatoImagem } from "./etapas.ts";

// Condições do aparelho que decidem entre vídeo e "modo imagens".

/** Abaixo de 700 px de largura a montagem usa o formato "cel" (4:5). Mesmo corte do <picture>. */
export const CONSULTA_CEL = "(max-width: 699px)";

function assinarMedia(consulta: string) {
  return (aviso: () => void) => {
    const m = window.matchMedia(consulta);
    m.addEventListener("change", aviso);
    return () => m.removeEventListener("change", aviso);
  };
}
const assinarCel = assinarMedia(CONSULTA_CEL);

export function useFormato(): FormatoImagem {
  return useSyncExternalStore(
    assinarCel,
    () => (window.matchMedia(CONSULTA_CEL).matches ? "cel" : "pc"),
    () => "pc",
  );
}

interface Conexao {
  saveData?: boolean;
  effectiveType?: string;
}

/** Save-Data ligado ou rede 2G (só Chrome e Edge informam; os outros seguem com vídeo). */
export function economizaDados(): boolean {
  const c = (navigator as Navigator & { connection?: Conexao }).connection;
  return Boolean(c?.saveData) || /(^|-)2g$/.test(c?.effectiveType ?? "");
}

/** O navegador toca H.264 em MP4? (Chromium sem codecs proprietários, por exemplo, não toca.) */
export function tocaH264(): boolean {
  const v = document.createElement("video");
  return v.canPlayType('video/mp4; codecs="avc1.640028"') !== "";
}
