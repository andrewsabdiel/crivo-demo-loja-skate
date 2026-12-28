import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

// Rolagem da página: suave (Lenis) e avisando o ScrollTrigger.
//
// 1. Rolagem suave (pedido do responsável em 28/12/2026). O Lenis continua usando a rolagem nativa da
//    janela, então position: sticky, âncoras, Ctrl+F e a barra de rolagem seguem funcionando. Ele anda no
//    mesmo relógio do GSAP e avisa o ScrollTrigger a cada quadro. Com "prefere menos movimento", o próprio
//    Lenis desliga a suavização e as rolagens por código ficam instantâneas.
//    Listas e folhas com rolagem própria (sacola, detalhe, capítulos) rolam do jeito nativo, e a página
//    fica parada enquanto um diálogo modal está aberto (pausarRolagem).
//
// 2. Os gatilhos do ScrollTrigger guardam a posição de cada seção quando são criados. A página muda de
//    altura depois disso (fontes que chegam, imagens, a pilha da Vitrine, a sacola), e um gatilho com
//    posição velha não dispara. Aqui a página avisa o ScrollTrigger sempre que a altura do corpo muda.
//    O "true" espera a rolagem parar: recalcular no meio dela dá um tranco.
gsap.registerPlugin(ScrollTrigger);

const CONSULTA_REDUZIDO = "(prefers-reduced-motion: reduce)";
let lenis: Lenis | null = null;
let pausas = 0;

function reduzido(): boolean {
  return typeof window !== "undefined" && window.matchMedia(CONSULTA_REDUZIDO).matches;
}

if (typeof window !== "undefined") {
  lenis = new Lenis({
    autoRaf: false,
    lerp: 0.11,
    allowNestedScroll: true,
    prevent: (no) => no instanceof HTMLElement && !!no.closest("dialog, [data-rolagem-propria]"),
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((tempo) => lenis?.raf(tempo * 1000));
  gsap.ticker.lagSmoothing(0);
}

/** A instância do Lenis (null fora do navegador). */
export function rolagemSuave(): Lenis | null {
  return lenis;
}

/** Para a rolagem da página (diálogo modal aberto). Chamadas se empilham: cada pausa pede uma retomada. */
export function pausarRolagem(): void {
  pausas += 1;
  lenis?.stop();
}

export function retomarRolagem(): void {
  pausas = Math.max(0, pausas - 1);
  if (pausas === 0) lenis?.start();
}

/** Topo de um elemento na página, descontando o cabeçalho fixo (scroll-padding do html) e o scroll-margin dele. */
function topoDe(el: Element): number {
  const folga = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const margem = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return el.getBoundingClientRect().top + window.scrollY - folga - margem;
}

/**
 * Rola a página até um ponto (px) ou até o começo de um elemento. Suave com o Lenis, instantâneo com
 * "menos movimento" ou { imediato: true }. Funciona com a rolagem pausada (ex.: a folha ainda fechando).
 */
export function rolarAte(alvo: number | Element, opcoes: { imediato?: boolean; duracao?: number; aoChegar?: () => void } = {}): void {
  const topo = Math.max(0, typeof alvo === "number" ? alvo : topoDe(alvo));
  const imediato = opcoes.imediato || reduzido();
  if (lenis) {
    lenis.scrollTo(topo, { immediate: imediato, force: true, duration: opcoes.duracao ?? 1.1, onComplete: () => opcoes.aoChegar?.() });
    return;
  }
  window.scrollTo({ top: topo, behavior: imediato ? "auto" : "smooth" });
  opcoes.aoChegar?.();
}

let espera = 0;
let alturaAnterior = 0;

function recalcular() {
  window.clearTimeout(espera);
  espera = window.setTimeout(() => {
    lenis?.resize();
    ScrollTrigger.refresh(true);
  }, 120);
}

if (typeof window !== "undefined" && "ResizeObserver" in window) {
  new ResizeObserver(() => {
    const altura = document.documentElement.scrollHeight;
    if (Math.abs(altura - alturaAnterior) < 2) return;
    alturaAnterior = altura;
    recalcular();
  }).observe(document.body);
  document.fonts?.ready.then(recalcular);
}
