import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Os gatilhos do ScrollTrigger guardam a posição de cada seção quando são criados. A página muda de
// altura depois disso (fontes que chegam, imagens, a pilha da Vitrine, a sacola), e um gatilho com
// posição velha não dispara. Aqui a página avisa o ScrollTrigger sempre que a altura do corpo muda.
// O "true" espera a rolagem parar: recalcular no meio dela dá um tranco.
gsap.registerPlugin(ScrollTrigger);

let espera = 0;
let alturaAnterior = 0;

function recalcular() {
  window.clearTimeout(espera);
  espera = window.setTimeout(() => ScrollTrigger.refresh(true), 120);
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
