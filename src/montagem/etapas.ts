// Etapas da montagem do skate (cena do Blender: blender/scripts/cena_montagem.py, PARADAS = [1, 46, 106, 151, 196, 256]).
// Cada etapa tem uma imagem parada (AVIF + WebP em várias larguras, formatos "pc" 16:10 e "cel" 4:5)
// e um ponto no vídeo "ida e volta" (src/montagem/video.json, gerado pelo script de produção).
// A ordem é a de uma skate shop: o rolamento entra na roda antes de a roda ir para o eixo.

export type IdEtapa = "shape" | "lixa" | "trucks" | "rodas" | "rolamentos" | "pronto";

export interface Etapa {
  id: IdEtapa;
  titulo: string;
  linha: string;
  /** Quadro da parada na animação do Blender (1-based, 30 fps). */
  quadro: number;
}

export const ETAPAS: Etapa[] = [
  { id: "shape", titulo: "Shape", linha: "Sete lâminas de maple prensadas, com a estampa em serigrafia por baixo.", quadro: 1 },
  { id: "lixa", titulo: "Lixa", linha: "Colada e recortada rente à borda. É ela que segura o pé no flip.", quadro: 46 },
  { id: "trucks", titulo: "Trucks", linha: "Oito parafusos de base prendem os dois trucks. 139\u00a0mm para um shape de 8.0\".", quadro: 106 },
  { id: "rodas", titulo: "Rodas", linha: "52 mm e dureza 101A: rápidas no liso, firmes no corrimão.", quadro: 151 },
  { id: "rolamentos", titulo: "Rolamentos", linha: "Dois rolamentos 608 entram em cada roda, e só então a roda vai para o eixo, com arruela e porca.", quadro: 196 },
  { id: "pronto", titulo: "Pronto para andar", linha: "Montado e apertado na loja, sem custo a mais.", quadro: 256 },
];

export type FormatoImagem = "pc" | "cel";

/** Larguras geradas para cada imagem parada (srcset escrito à mão). */
export const LARGURAS: Record<FormatoImagem, number[]> = {
  pc: [640, 960, 1440, 1920],
  cel: [480, 720, 960],
};

/** Caminho relativo a public/ de uma imagem parada. Ex.: midia/montagem/pc/etapa-2-960.avif */
export function caminhoImagem(formato: FormatoImagem, indice: number, largura: number, ext: "avif" | "webp"): string {
  return `midia/montagem/${formato}/etapa-${indice}-${largura}.${ext}`;
}
