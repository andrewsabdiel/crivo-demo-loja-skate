// Manifesto das fotos da Lasca: o único lugar onde se diz que imagem existe para cada peça.
// Os componentes (ImagemPeca, ImagemShapeDrop) e o QA das imagens (producao/qa/qa-imagens.mjs) leem daqui.
// Caminhos relativos a public/, com {w} no lugar da largura. A origem de cada arquivo fica em FONTES.md.

export interface Foto {
  avif: string;
  webp: string;
  /** Larguras geradas, em px. A primeira é a de reserva do <img>. */
  larguras: number[];
  /** largura / altura, ex.: "4 / 5" */
  proporcao: string;
  /** Foto recortada, sobre fundo transparente (o ladrilho da Vitrine aparece por trás). */
  transparente?: boolean;
}

/** Fotos de produto: Vitrine, folha de detalhe e sacola. Item sem foto mostra o ladrilho provisório na cor da peça. */
export const FOTOS: Partial<Record<string, Foto>> = {};

/** Foto do shape no Drop (de pé, visto de baixo). Item sem foto mostra o desenho em SVG. */
export const FOTOS_DROP: Partial<Record<string, Foto>> = {};

/** "4 / 5" -> 0.8 */
export function razao(proporcao: string): number {
  const [l, a] = proporcao.split("/").map((s) => Number(s.trim()));
  return l / a;
}
