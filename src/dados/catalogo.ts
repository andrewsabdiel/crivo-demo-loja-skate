import dados from "./catalogo.json" with { type: "json" };
import type { Catalogo, CorPeca, Item } from "./tipos.ts";

export const catalogo = dados as unknown as Catalogo;

export function item(id: string): Item {
  const achado = catalogo.itens.find((i) => i.id === id);
  if (!achado) throw new Error(`Item inexistente no catálogo: ${id}`);
  return achado;
}

/** Cor de cada peça (escopo, seções 6 e 7). Itens sem cor própria usam a tinta. */
export const corDaPeca: Partial<Record<string, CorPeca>> = {
  "shape-kickflip": "limao",
  "shape-heelflip": "turquesa",
  "shape-pop-shove-it": "grama",
  "shape-tre-flip": "uva",
  "rodas-manual": "ceu",
  "rodas-powerslide": "fucsia",
  "parafina-boardslide": "limao",
  "tenis-no-comply": "turquesa",
  "tenis-boneless": "uva",
  "bone-nollie": "fucsia",
  "camiseta-slappy": "ceu",
  "moletom-drop-in": "grama",
};
