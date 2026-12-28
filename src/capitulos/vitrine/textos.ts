// Textos e cores de apresentação da Vitrine (prévia aprovada, Vitrine.dc.html). Nada de regra de loja aqui:
// filtro, esgotado e parcelamento vêm de logica/.
import { corDaPeca } from "../../dados/catalogo.ts";
import type { Item } from "../../dados/tipos.ts";
import { formatarLargura } from "../../logica/dinheiro.ts";

/** Linha curta abaixo do nome no ladrilho. */
export const RESUMO: Record<string, string> = {
  "shape-kickflip": 'Estampa Faixa · 7.75" a 8.5"',
  "shape-heelflip": 'Estampa Ladrilho · 7.75" a 8.5"',
  "shape-pop-shove-it": 'Estampa Portão · 7.75" a 8.5"',
  "shape-tre-flip": 'Edição do drop · 8.0" a 8.5"',
  "lixa-ollie": '9" x 33", grão médio',
  "truck-50-50": "Par · 139 ou 149 mm",
  "truck-crooked": "Par, eixo oco · 139 ou 149 mm",
  "rodas-manual": "Jogo com 4 · 52 mm, 101A",
  "rodas-powerslide": "Jogo com 4 · 54 mm, 99A",
  "rolamentos-fakie": "Jogo com 8 · padrão 608",
  "parafina-boardslide": "Barra de 80 g",
  "tenis-no-comply": "Cano baixo · 37 a 44",
  "tenis-boneless": "Cano médio · 37 a 44",
  "bone-nollie": "Six panel · tamanho único",
  "camiseta-slappy": "Algodão 240 g/m² · P a GG",
  "moletom-drop-in": "Canguru flanelado · P a GG",
};

const NOME_COR: Record<string, string> = {
  limao: "limão-fita",
  grama: "grama",
  turquesa: "turquesa",
  ceu: "céu",
  uva: "uva",
  fucsia: "fúcsia",
};

/**
 * Cor da bolinha. Primeiro corDaPeca (dados/catalogo.ts); para o que ainda não está lá, a cor da seção 6
 * do escopo. Metal e lixa ficam na cor do material, com tokens já existentes (sem paleta nova).
 */
const COR_RESERVA: Record<string, { css: string; nome: string }> = {
  "lixa-ollie": { css: "var(--tinta)", nome: "preta" },
  "truck-50-50": { css: "var(--giz-apagado)", nome: "alumínio" },
  "truck-crooked": { css: "var(--giz-apagado)", nome: "alumínio" },
  "rolamentos-fakie": { css: "var(--giz-apagado)", nome: "aço" },
  "parafina-boardslide": { css: "var(--peca-limao)", nome: "limão-fita" },
  "tenis-no-comply": { css: "var(--peca-turquesa)", nome: "turquesa" },
  "tenis-boneless": { css: "var(--peca-uva)", nome: "uva" },
  "bone-nollie": { css: "var(--peca-fucsia)", nome: "fúcsia" },
  "camiseta-slappy": { css: "var(--peca-ceu)", nome: "céu" },
  "moletom-drop-in": { css: "var(--peca-grama)", nome: "grama" },
};

export function corDoItem(id: string): { css: string; nome: string } | null {
  const c = corDaPeca[id];
  if (c) return { css: `var(--peca-${c})`, nome: NOME_COR[c] ?? c };
  return COR_RESERVA[id] ?? null;
}

/** Tamanho para exibição: largura de shape com aspas (8.0"), o resto como está no catálogo. */
export function rotuloTamanho(item: Item, tamanho: string): string {
  return item.tipo === "shape" ? formatarLargura(tamanho) : tamanho;
}

/** Nome do tamanho para leitor de tela: "8.0 polegadas". */
export function falaTamanho(item: Item, tamanho: string): string {
  return item.tipo === "shape" ? `${tamanho} polegadas` : tamanho;
}

/** Legenda do grupo de tamanhos no detalhe. */
export function legendaTamanhos(item: Item): string {
  switch (item.tipo) {
    case "shape":
      return "Largura";
    case "truck":
      return "Eixo";
    case "tenis":
      return "Número";
    case "roda":
      return "Diâmetro";
    case "peca":
      return "Medida";
    default:
      return "Tamanho";
  }
}

/** Texto do aviso "adicionado" (o mesmo da prévia). Tamanho único não entra no texto. */
export function textoAdicionado(item: Item, tamanho?: string): string {
  const mostra = tamanho && item.tamanhos && item.tamanhos.length > 1 ? ` ${rotuloTamanho(item, tamanho)}` : "";
  return `Foi para a sacola: ${item.nome}${mostra}.`;
}

export function contagemPecas(n: number): string {
  return n === 1 ? "1 peça" : `${n} peças`;
}

/** Lista "8.0" e 8.5"" com vírgula e "e". */
export function juntar(partes: string[]): string {
  if (partes.length <= 1) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}`;
}
