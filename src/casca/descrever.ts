import { catalogo } from "../dados/catalogo.ts";
import { formatarLargura } from "../logica/dinheiro.ts";
import type { LinhaSacola } from "../logica/sacola.ts";

// Textos de apoio da sacola e do fechamento: tamanho por tipo de peça e a mensagem do pedido.

export function itemDoCatalogo(id: string) {
  return catalogo.itens.find((i) => i.id === id);
}

/** Tamanho escrito como a loja fala: largura do shape com ponto (8.0"), número do tênis, tamanho da roupa. */
export function descreverTamanho(linha: LinhaSacola): string | null {
  const t = linha.tamanho;
  if (!t) return null;
  const tipo = itemDoCatalogo(linha.itemId)?.tipo;
  if (tipo === "shape") return `Largura ${formatarLargura(t)}`;
  if (tipo === "tenis") return `Número ${t}`;
  if (tipo === "roupa") return t === "Único" ? "Tamanho único" : `Tamanho ${t}`;
  return t;
}

/** Tamanho curto para a mensagem do pedido: 8.0", nº 40, M, 139 mm. */
export function tamanhoCurto(linha: LinhaSacola): string | null {
  const t = linha.tamanho;
  if (!t) return null;
  const tipo = itemDoCatalogo(linha.itemId)?.tipo;
  if (tipo === "shape") return formatarLargura(t);
  if (tipo === "tenis") return `nº ${t}`;
  if (t === "Único") return null;
  return t;
}

export function ehMontagem(linha: LinhaSacola): boolean {
  return linha.chave.startsWith("montagem:");
}
