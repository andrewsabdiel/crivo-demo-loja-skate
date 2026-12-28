import { FOTOS_DROP } from "../../dados/fotos.ts";
import { midia } from "../../midia.ts";
import { ShapeDesenho } from "./ShapeDesenho.tsx";
import "./ImagemShapeDrop.css";

// Imagem do shape no Drop. Hoje: desenho provisório em SVG (ShapeDesenho). Quando a foto realista de cada
// estampa existir (render do Blender, shape de pé visto de baixo, fundo transparente), preencher FOTOS_DROP
// em src/dados/fotos.ts e o Drop passa a usar a foto sem nenhuma outra mudança.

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
