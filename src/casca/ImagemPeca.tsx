import type { CSSProperties } from "react";
import { corDaPeca, item as buscar } from "../dados/catalogo.ts";

// Imagem de uma peça. PROVISÓRIO: enquanto as fotos realistas (Blender e Gemini) não existem,
// mostra um ladrilho na cor da peça com o nome. Quem usa não precisa mudar nada quando as fotos chegarem:
// basta preencher FOTOS com as fontes de cada item.

export interface FontesFoto { avif: string; webp: string; larguras: number[]; proporcao: string }
export const FOTOS: Partial<Record<string, FontesFoto>> = {};

const ROTULO: Record<string, string> = { shape: "shape", truck: "truck", roda: "rodas", peca: "peça", tenis: "tênis", roupa: "roupa" };

export function ImagemPeca({ id, tamanhos = "(min-width: 900px) 25vw, 50vw", className, style }: { id: string; tamanhos?: string; className?: string; style?: CSSProperties }) {
  const i = buscar(id);
  const foto = FOTOS[id];
  const cor = corDaPeca[id];
  if (foto) {
    const srcset = (ext: string) => foto.larguras.map((w) => `${foto[ext as "avif" | "webp"].replace("{w}", String(w))} ${w}w`).join(", ");
    return (
      <picture className={className} style={{ aspectRatio: foto.proporcao, ...style }}>
        <source type="image/avif" srcSet={srcset("avif")} sizes={tamanhos} />
        <img src={foto.webp.replace("{w}", String(foto.larguras[0]))} srcSet={srcset("webp")} sizes={tamanhos} alt={i.nome} loading="lazy" decoding="async" />
      </picture>
    );
  }
  return (
    <div
      className={className}
      role="img"
      aria-label={i.nome}
      data-provisorio=""
      style={{
        aspectRatio: "4 / 5",
        display: "grid",
        placeItems: "center",
        borderRadius: "var(--raio-m)",
        background: cor ? `color-mix(in oklab, var(--peca-${cor}) 70%, var(--base))` : "var(--base-funda)",
        color: "var(--tinta)",
        ...style,
      }}
    >
      <span className="display" style={{ fontSize: "clamp(1.25rem, 4vw, 2.25rem)", textAlign: "center", padding: "0 0.5em" }} aria-hidden="true">
        {ROTULO[i.tipo] ?? i.tipo}
      </span>
    </div>
  );
}
