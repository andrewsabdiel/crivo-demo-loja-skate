// Ligação "Montar com este shape" (Drop, Shape) → "Monte o seu".
// Um armazenamento pequeno com assinatura: quem escolhe chama montarComShape(); o MonteOSeu escuta
// (useSyncExternalStore com ouvirPedido e pedidoAtual), aplica a estampa e a largura e a página rola até #monte.
import type { Largura } from "../dados/tipos.ts";
import { querMenosMovimento } from "./drop/movimento.ts";
import { rolarAte } from "../rolagem.ts";

export interface PedidoMontagem {
  shapeId: string;
  largura?: Largura;
  /** Cresce a cada pedido, para o mesmo shape escolhido duas vezes valer de novo. */
  n: number;
}

let pedido: PedidoMontagem | null = null;
let contador = 0;
const ouvintes = new Set<() => void>();

export function ouvirPedido(aviso: () => void): () => void {
  ouvintes.add(aviso);
  return () => {
    ouvintes.delete(aviso);
  };
}

export function pedidoAtual(): PedidoMontagem | null {
  return pedido;
}

/** Ao reiniciar a demonstração, o "Monte o seu" volta ao padrão em vez de reaplicar o último shape pedido. */
export function esquecerPedido(): void {
  pedido = null;
  ouvintes.forEach((aviso) => aviso());
}

/** Leva a estampa (e a largura, se escolhida) para o "Monte o seu" e rola até ele. */
export function montarComShape(shapeId: string, largura?: Largura): void {
  pedido = { shapeId, largura, n: ++contador };
  ouvintes.forEach((aviso) => aviso());
  // Um quadro depois, para o MonteOSeu já ter trocado a estampa quando a rolagem começar.
  requestAnimationFrame(irParaMonte);
}

/** Rola até #monte (suave, ou direto com movimento reduzido) e põe o foco no título do capítulo. */
export function irParaMonte(): void {
  const alvo = document.getElementById("monte");
  if (!alvo) return;
  rolarAte(alvo, { imediato: querMenosMovimento() });
  alvo.querySelector<HTMLElement>("[data-foco-capitulo]")?.focus({ preventScroll: true });
}
