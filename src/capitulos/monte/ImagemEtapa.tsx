import { useState } from "react";
import { midia } from "../../midia.ts";
import { ETAPAS, LARGURAS, caminhoImagem, type FormatoImagem } from "../../montagem/etapas.ts";
import { useMenosMovimento } from "../drop/movimento.ts";
import "./ImagemEtapa.css";

// Imagem parada da etapa da montagem (render do Blender): 16:10 no computador, 4:5 no celular, AVIF com WebP de reserva.
// A troca de etapa é um fade da nova imagem sobre a anterior. Enquanto o arquivo não existe, fica o quadro vazio.

const TAMANHOS: Record<FormatoImagem, string> = {
  pc: "(min-width: 1100px) 40vw, 92vw",
  cel: "100vw",
};

function lista(formato: FormatoImagem, indice: number, ext: "avif" | "webp"): string {
  return LARGURAS[formato].map((w) => `${midia(caminhoImagem(formato, indice, w, ext))} ${w}w`).join(", ");
}

function Foto({ indice, falhou, aoFalhar, entrando, aoEntrar }: { indice: number; falhou: boolean; aoFalhar: () => void; entrando: boolean; aoEntrar?: () => void }) {
  const etapa = ETAPAS[indice];
  return (
    <picture className="monte-etapa-foto" data-entrando={entrando || undefined} data-falhou={falhou || undefined} onAnimationEnd={aoEntrar}>
      <source media="(max-width: 759px)" type="image/avif" srcSet={lista("cel", indice, "avif")} sizes={TAMANHOS.cel} />
      <source media="(max-width: 759px)" type="image/webp" srcSet={lista("cel", indice, "webp")} sizes={TAMANHOS.cel} />
      <source type="image/avif" srcSet={lista("pc", indice, "avif")} sizes={TAMANHOS.pc} />
      <img
        src={midia(caminhoImagem("pc", indice, 960, "webp"))}
        srcSet={lista("pc", indice, "webp")}
        sizes={TAMANHOS.pc}
        alt={`Montagem do skate, etapa ${etapa.titulo.toLocaleLowerCase("pt-BR")}`}
        decoding="async"
        draggable={false}
        onError={aoFalhar}
      />
    </picture>
  );
}

export function ImagemEtapa({ indice }: { indice: number }) {
  const menosMovimento = useMenosMovimento();
  const [camadas, setCamadas] = useState<number[]>([indice]);
  const [falhas, setFalhas] = useState<ReadonlySet<number>>(new Set());

  // Nova etapa: a anterior fica por baixo até a nova terminar o fade (ajuste de estado durante a renderização).
  const ultima = camadas[camadas.length - 1];
  if (ultima !== indice) setCamadas(menosMovimento ? [indice] : [ultima, indice]);

  const falhar = (i: number) => setFalhas((f) => (f.has(i) ? f : new Set(f).add(i)));

  return (
    <div className="monte-etapa">
      {camadas.map((i, n) => (
        <Foto
          key={i}
          indice={i}
          falhou={falhas.has(i)}
          aoFalhar={() => falhar(i)}
          entrando={n === camadas.length - 1 && camadas.length > 1}
          aoEntrar={n === camadas.length - 1 ? () => setCamadas([i]) : undefined}
        />
      ))}
    </div>
  );
}
