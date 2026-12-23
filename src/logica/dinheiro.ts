const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 82450 → "R$ 824,50" (com espaço normal, não o rígido do Intl, para quebrar igual em todo navegador). */
export function formatarReais(centavos: number): string {
  return reais.format(centavos / 100).replace(/\u00a0/g, " ");
}

/** Largura de shape para exibição: "8.0" → 8.0" */
export function formatarLargura(largura: string): string {
  return `${largura}"`;
}
