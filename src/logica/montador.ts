// Contrato do "Monte o seu" (escopo §5). Implementação e testes pela frente de lógica.
// Totais de referência: padrão R$ 824,50; Kickflip 8.25" com rodas 54 mm R$ 834,50; máximo R$ 1.054,50.
import type { Item, Largura } from "../dados/tipos.ts";
import type { LinhaSacola } from "./sacola.ts";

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

/** Montagem padrão do catálogo; com shapeId, entra com aquela estampa (vindo de "Montar com este shape"). */
export function montagemPadrao(_shapeId?: string): Montagem { throw new Error("a fazer"); }

/** Truck indicado para a largura do shape (tabelaTruck): 139 mm até 8.125", 149 mm de 8.25" a 8.6". */
export function truckIndicado(_largura: Largura): number { throw new Error("a fazer"); }

/** Troca a largura e ajusta o truck para o indicado. */
export function mudarLargura(_m: Montagem, _largura: Largura): Montagem { throw new Error("a fazer"); }

/** Aviso quando o truck não casa com a largura, ex.: 'Esse truck fica estreito para um shape de 8.5".' ; null se casa. */
export function avisoTruck(_m: Montagem): string | null { throw new Error("a fazer"); }

/** Opções de cada passo, tiradas do catálogo. */
export function opcoesDoPasso(_passo: Passo): Item[] { throw new Error("a fazer"); }

/** Total acumulado até o passo (inclusive), em centavos. */
export function totalAte(_m: Montagem, _passo: Passo): number { throw new Error("a fazer"); }

/** Total da montagem completa, em centavos. */
export function totalMontagem(_m: Montagem): number { throw new Error("a fazer"); }

/** Etiqueta da caixa: 'LASCA · KICKFLIP 8.0" · MONTADO'. */
export function etiquetaCaixa(_m: Montagem): string { throw new Error("a fazer"); }

/** Linha da sacola para uma montagem (chave "montagem:<n>"). */
export function linhaDaMontagem(_m: Montagem, _n: number): Omit<LinhaSacola, "quantidade"> { throw new Error("a fazer"); }

/** "ou 3x de R$ 274,83 sem juros" quando o valor passa do mínimo do parcelamento; null abaixo dele. */
export function parcelamento(_centavos: number): string | null { throw new Error("a fazer"); }
