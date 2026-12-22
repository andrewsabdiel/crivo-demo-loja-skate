import { midia } from "../../midia.ts";
import { ShapeDesenho } from "./ShapeDesenho.tsx";
import "./ImagemShapeDrop.css";

// ÚNICO PONTO DE TROCA da imagem do shape no Drop.
// Hoje: desenho provisório em SVG (ShapeDesenho). Quando a foto realista de cada estampa existir
// (render do Blender, shape de pé visto de baixo, fundo transparente), preencher FOTOS_DROP com os
// arquivos em public/ e o Drop passa a usar a foto sem nenhuma outra mudança.
// Formato esperado: "midia/drop/<id>-{w}.avif" e ".webp", nas larguras listadas.

export interface FotoDrop {
  avif: string;
  webp: string;
  larguras: number[];
  /** largura / altura da foto, ex.: "1 / 3" */
  proporcao: string;
}

export const FOTOS_DROP: Partial<Record<string, FotoDrop>> = {};

export function ImagemShapeDrop({ id, cor }: { id: string; cor: string }) {
  const foto = FOTOS_DROP[id];
  if (!foto) return <ShapeDesenho id={id} cor={cor} />;
  const lista = (modelo: string) => foto.larguras.map((w) => `${midia(modelo.replace("{w}", String(w)))} ${w}w`).join(", ");
  const tamanhos = "(min-width: 1100px) 22vw, 40vw";
  return (
    <picture className="drop-foto" style={{ aspectRatio: foto.proporcao }}>
      <source type="image/avif" srcSet={lista(foto.avif)} sizes={tamanhos} />
      <img
        src={midia(foto.webp.replace("{w}", String(foto.larguras[0])))}
        srcSet={lista(foto.webp)}
        sizes={tamanhos}
        alt=""
        decoding="async"
        draggable={false}
      />
    </picture>
  );
}
