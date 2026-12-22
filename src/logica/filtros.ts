// Funções puras sobre o catálogo para a Vitrine (escopo §6: filtros de tipo e de preço, esgotado).
import type { FiltroPreco, FiltroTipo, Item } from "../dados/tipos.ts";
import { catalogo } from "../dados/catalogo.ts";

/** Faixa de preço pelo id de catalogo.filtros.preco; id desconhecido vale como "qualquer preço". */
export function faixaDePreco(precoId: string): FiltroPreco | undefined {
  return catalogo.filtros.preco.find((f) => f.id === precoId);
}

/** O preço cabe na faixa (bordas incluídas: "até R$ 100" aceita 10000, "R$ 100 a R$ 300" começa em 10001). */
export function cabeNoPreco(centavos: number, precoId: string): boolean {
  const faixa = faixaDePreco(precoId);
  if (!faixa) return true;
  if (faixa.minCentavos !== undefined && centavos < faixa.minCentavos) return false;
  if (faixa.maxCentavos !== undefined && centavos > faixa.maxCentavos) return false;
  return true;
}

function cabeNoTipo(i: Item, tipo: FiltroTipo["id"]): boolean {
  return tipo === "tudo" || i.tipo === tipo;
}

/** Itens visíveis na Vitrine para o filtro de tipo e o de preço (ids de catalogo.filtros). */
export function filtrarItens(itens: Item[], tipo: FiltroTipo["id"], precoId: string): Item[] {
  return itens.filter((i) => cabeNoTipo(i, tipo) && cabeNoPreco(i.precoCentavos, precoId));
}

/** Quantos itens cada filtro de tipo mostraria com o filtro de preço atual (para os rótulos e o estado vazio). */
export function contarPorTipo(itens: Item[], precoId: string): Record<FiltroTipo["id"], number> {
  const contagem = Object.fromEntries(catalogo.filtros.tipo.map((f) => [f.id, 0])) as Record<FiltroTipo["id"], number>;
  for (const i of itens) {
    if (!cabeNoPreco(i.precoCentavos, precoId)) continue;
    contagem.tudo += 1;
    contagem[i.tipo] = (contagem[i.tipo] ?? 0) + 1;
  }
  return contagem;
}

/** Quantos itens cada faixa de preço mostraria com o filtro de tipo atual (para o menu "Preço"). */
export function contarPorPreco(itens: Item[], tipo: FiltroTipo["id"]): Record<string, number> {
  return Object.fromEntries(
    catalogo.filtros.preco.map((f) => [f.id, filtrarItens(itens, tipo, f.id).length]),
  );
}

/**
 * O tamanho está esgotado? Sem tamanho: só quando todos os tamanhos à venda estão esgotados.
 * Item de tamanho único sem lista de esgotados nunca esgota.
 */
export function esgotado(item: Item, tamanho?: string): boolean {
  const fora = item.esgotado ?? [];
  if (fora.length === 0) return false;
  if (tamanho !== undefined) return fora.includes(tamanho);
  const tamanhos = item.tamanhos ?? [];
  return tamanhos.length > 0 && tamanhos.every((t) => fora.includes(t));
}

/**
 * Tamanho já marcado ao abrir a peça: o padrão (se não estiver esgotado) ou o único tamanho à venda.
 * undefined quando a pessoa precisa escolher (tênis, camiseta, moletom).
 */
export function tamanhoInicial(item: Item): string | undefined {
  const tamanhos = item.tamanhos ?? [];
  if (item.tamanhoPadrao && !esgotado(item, item.tamanhoPadrao)) return item.tamanhoPadrao;
  if (tamanhos.length === 1 && !esgotado(item, tamanhos[0])) return tamanhos[0];
  return undefined;
}
