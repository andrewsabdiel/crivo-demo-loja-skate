// Contrato (implementação pela frente de lógica). Funções puras sobre o catálogo.
import type { FiltroTipo, Item } from "../dados/tipos.ts";

/** Itens visíveis na Vitrine para o filtro de tipo e o de preço (ids de catalogo.filtros). */
export function filtrarItens(_itens: Item[], _tipo: FiltroTipo["id"], _precoId: string): Item[] {
  throw new Error("a fazer");
}

/** Quantos itens cada filtro de tipo mostraria com o filtro de preço atual (para os rótulos e o estado vazio). */
export function contarPorTipo(_itens: Item[], _precoId: string): Record<FiltroTipo["id"], number> {
  throw new Error("a fazer");
}

/** O tamanho está esgotado? */
export function esgotado(_item: Item, _tamanho?: string): boolean {
  throw new Error("a fazer");
}
