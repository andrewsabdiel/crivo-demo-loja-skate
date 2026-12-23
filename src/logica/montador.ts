// Contrato do "Monte o seu" (escopo §5). Implementação e testes pela frente de lógica.
// Totais de referência: padrão R$ 824,50; Kickflip 8.25" com rodas 54 mm R$ 834,50; máximo R$ 1.054,50.
import type { Item, Largura } from "../dados/tipos.ts";
import type { LinhaSacola } from "./sacola.ts";
import { catalogo, item } from "../dados/catalogo.ts";
import { formatarLargura, formatarReais } from "./dinheiro.ts";

export type Passo = "shape" | "lixa" | "truck" | "roda" | "rolamento";

export interface Montagem {
  shapeId: string;
  largura: Largura;
  lixaId: string;
  truckId: string;
  truckMm: number;
  rodaId: string;
  /** Diâmetro e dureza escolhidos na roda, ex.: "52 mm 101A". */
  rodaTamanho: string;
  rolamentoId: string;
}

export const PASSOS: { id: Passo; titulo: string }[] = [
  { id: "shape", titulo: "Shape" },
  { id: "lixa", titulo: "Lixa" },
  { id: "truck", titulo: "Trucks" },
  { id: "roda", titulo: "Rodas" },
  { id: "rolamento", titulo: "Rolamentos" },
];

/** Larguras que o montador conhece, da mais estreita para a mais larga. */
export const LARGURAS: Largura[] = ["7.75", "8.0", "8.25", "8.5"];

/** Medidas de truck vendidas (mm), tiradas da tabela do catálogo. */
export const TRUCKS_MM: number[] = catalogo.tabelaTruck.map((t) => t.truckMm);

/** Campo da montagem que guarda o item de cada passo. */
const CAMPO: Record<Passo, "shapeId" | "lixaId" | "truckId" | "rodaId" | "rolamentoId"> = {
  shape: "shapeId",
  lixa: "lixaId",
  truck: "truckId",
  roda: "rodaId",
  rolamento: "rolamentoId",
};

/** Id do item escolhido num passo. */
export function itemDoPasso(m: Montagem, passo: Passo): string {
  return m[CAMPO[passo]];
}

/** Larguras do shape que podem ser escolhidas (vendidas e não esgotadas). */
export function largurasDoShape(shapeId: string): Largura[] {
  const shape = item(shapeId);
  return LARGURAS.filter((l) => (shape.tamanhos ?? []).includes(l) && !(shape.esgotado ?? []).includes(l));
}

/** Diâmetro e dureza de uma roda, ex.: "52 mm 101A" (diâmetro em tamanhos, dureza em specs). */
export function rodaTamanhoDe(rodaId: string): string {
  const roda = item(rodaId);
  const diametro = roda.tamanhos?.[0] ?? "";
  const dureza = roda.specs?.find((s) => s.startsWith("dureza "))?.slice("dureza ".length) ?? "";
  return [diametro, dureza].filter(Boolean).join(" ");
}

/** Montagem padrão do catálogo; com shapeId, entra com aquela estampa (vindo de "Montar com este shape"). */
export function montagemPadrao(shapeId?: string): Montagem {
  const p = catalogo.montador.padrao;
  const base: Montagem = {
    shapeId: String(p.shape),
    largura: String(p.tamanho) as Largura,
    lixaId: String(p.lixa),
    truckId: String(p.truck),
    truckMm: Number(p.truckMm),
    rodaId: String(p.roda),
    rodaTamanho: rodaTamanhoDe(String(p.roda)),
    rolamentoId: String(p.rolamento),
  };
  return shapeId ? trocarShape(base, shapeId) : base;
}

/**
 * Troca a estampa mantendo a largura, se o novo shape a tiver disponível.
 * Se não tiver (ex.: Tre Flip não vem em 7.75"), usa a largura padrão do shape e ajusta o truck.
 */
export function trocarShape(m: Montagem, shapeId: string): Montagem {
  const disponiveis = largurasDoShape(shapeId);
  if (disponiveis.includes(m.largura)) return { ...m, shapeId };
  const padrao = item(shapeId).tamanhoPadrao as Largura | undefined;
  const largura = padrao && disponiveis.includes(padrao) ? padrao : (disponiveis[0] ?? m.largura);
  return mudarLargura({ ...m, shapeId }, largura);
}

/** Troca a roda e o diâmetro e dureza que vão com ela. */
export function trocarRoda(m: Montagem, rodaId: string): Montagem {
  return { ...m, rodaId, rodaTamanho: rodaTamanhoDe(rodaId) };
}

/** Troca o item de um passo (shape e roda levam junto largura e tamanho). */
export function escolher(m: Montagem, passo: Passo, id: string): Montagem {
  if (passo === "shape") return trocarShape(m, id);
  if (passo === "roda") return trocarRoda(m, id);
  return { ...m, [CAMPO[passo]]: id };
}

/** Truck indicado para a largura do shape (tabelaTruck): 139 mm até 8.125", 149 mm de 8.25" a 8.6". */
export function truckIndicado(largura: Largura): number {
  const l = Number.parseFloat(largura);
  const tabela = catalogo.tabelaTruck;
  const faixa = tabela.find((t) => l >= t.shapeDe && l <= t.shapeAte);
  if (faixa) return faixa.truckMm;
  // Fora da tabela: a faixa mais próxima.
  return l < tabela[0].shapeDe ? tabela[0].truckMm : tabela[tabela.length - 1].truckMm;
}

/** Troca a largura e ajusta o truck para o indicado. */
export function mudarLargura(m: Montagem, largura: Largura): Montagem {
  return { ...m, largura, truckMm: truckIndicado(largura) };
}

/** Escolhe a medida do truck à mão (pode ficar fora da indicada; o aviso mostra). */
export function mudarTruckMm(m: Montagem, truckMm: number): Montagem {
  return { ...m, truckMm };
}

/** Frase do truck indicado: 'Truck 149 mm, na medida do seu shape de 8.25".' */
export function textoTruckIndicado(m: Montagem): string {
  return `Truck ${truckIndicado(m.largura)} mm, na medida do seu shape de ${formatarLargura(m.largura)}.`;
}

/** Aviso quando o truck não casa com a largura, ex.: 'Esse truck fica estreito para um shape de 8.5".' ; null se casa. */
export function avisoTruck(m: Montagem): string | null {
  const indicado = truckIndicado(m.largura);
  if (m.truckMm === indicado) return null;
  const jeito = m.truckMm < indicado ? "estreito" : "largo";
  return `Esse truck fica ${jeito} para um shape de ${formatarLargura(m.largura)}.`;
}

/** Rótulo do botão que corrige o truck: "Trocar para 149 mm". */
export function textoTrocarTruck(m: Montagem): string {
  return `Trocar para ${truckIndicado(m.largura)} mm`;
}

const FILTRO_PASSO: Record<Passo, (i: Item) => boolean> = {
  shape: (i) => i.tipo === "shape",
  lixa: (i) => i.tipo === "peca" && i.subtipo === "lixa",
  truck: (i) => i.tipo === "truck",
  roda: (i) => i.tipo === "roda",
  rolamento: (i) => i.tipo === "peca" && i.subtipo === "rolamento",
};

/** Opções de cada passo, tiradas do catálogo. */
export function opcoesDoPasso(passo: Passo): Item[] {
  return catalogo.itens.filter((i) => i.noMontador === true && FILTRO_PASSO[passo](i));
}

/** Total acumulado até o passo (inclusive), em centavos. */
export function totalAte(m: Montagem, passo: Passo): number {
  const fim = PASSOS.findIndex((p) => p.id === passo);
  return PASSOS.slice(0, fim + 1).reduce((soma, p) => soma + item(itemDoPasso(m, p.id)).precoCentavos, 0);
}

/** Total da montagem completa, em centavos. */
export function totalMontagem(m: Montagem): number {
  return totalAte(m, "rolamento");
}

/** Nome curto da estampa do shape: "Shape Kickflip" → "Kickflip". */
export function nomeCurtoShape(shapeId: string): string {
  return item(shapeId).nome.replace(/^Shape\s+/, "");
}

/** Etiqueta da caixa: 'LASCA · KICKFLIP 8.0" · MONTADO'. */
export function etiquetaCaixa(m: Montagem): string {
  const marca = catalogo.marca.toLocaleUpperCase("pt-BR");
  const shape = nomeCurtoShape(m.shapeId).toLocaleUpperCase("pt-BR");
  return `${marca} · ${shape} ${formatarLargura(m.largura)} · MONTADO`;
}

/** Nome de cada peça da montagem com a medida, na ordem dos passos (para a sacola e o resumo). */
export function pecasDaMontagem(m: Montagem): string[] {
  return [
    `${item(m.shapeId).nome} ${formatarLargura(m.largura)}`,
    item(m.lixaId).nome,
    `${item(m.truckId).nome} ${m.truckMm} mm`,
    `${item(m.rodaId).nome} ${m.rodaTamanho}`.trim(),
    item(m.rolamentoId).nome,
  ];
}

/** Linha da sacola para uma montagem (chave "montagem:<n>"). */
export function linhaDaMontagem(m: Montagem, n: number): Omit<LinhaSacola, "quantidade"> {
  return {
    chave: `montagem:${n}`,
    itemId: m.shapeId,
    nome: `Montagem ${nomeCurtoShape(m.shapeId)}`,
    tamanho: m.largura,
    precoCentavos: totalMontagem(m),
    pecas: pecasDaMontagem(m),
  };
}

/** Aviso para o leitor de tela: "Montagem Kickflip 8.0 adicionada à sacola. Total da sacola: R$ 824,50." */
export function avisoMontagemAdicionada(m: Montagem, totalSacolaCentavos: number): string {
  return `Montagem ${nomeCurtoShape(m.shapeId)} ${m.largura} adicionada à sacola. Total da sacola: ${formatarReais(totalSacolaCentavos)}.`;
}

/** "ou 3x de R$ 274,83 sem juros" quando o valor passa do mínimo do parcelamento; null abaixo dele. */
export function parcelamento(centavos: number): string | null {
  const { minimoCentavos, parcelas } = catalogo.parcelamento;
  if (centavos < minimoCentavos) return null;
  return `ou ${parcelas}x de ${formatarReais(Math.round(centavos / parcelas))} sem juros`;
}

/** Medidas do shape na largura escolhida (catalogo.medidasShape). */
export function medidasDoShape(largura: Largura): { largura: number; comprimento: number; entreEixos: number } {
  const l = Number.parseFloat(largura);
  const achada = catalogo.medidasShape.find((m) => m.largura === l);
  if (!achada) throw new Error(`Largura sem medidas no catálogo: ${largura}`);
  return achada;
}

/** Linha de medidas para a ficha: '8.25" x 31.9", entre-eixos 14.25"' (as specs do catálogo só trazem a largura padrão). */
export function textoMedidas(largura: Largura): string {
  const m = medidasDoShape(largura);
  return `${formatarLargura(largura)} x ${m.comprimento}", entre-eixos ${m.entreEixos}"`;
}
