import { useEffect, useState } from "react";
import { rolarAte } from "../rolagem.ts";

// Capítulos do menu-corrimão, na ordem da página (as âncoras são os ids das seções do App).

export const CAPITULOS = [
  { id: "drop", rotulo: "Drop" },
  { id: "shape", rotulo: "Shape" },
  { id: "monte", rotulo: "Monte o seu" },
  { id: "vitrine", rotulo: "Vitrine" },
  { id: "bowl", rotulo: "Bowl" },
] as const;

/** Rola até o capítulo e leva o foco para ele (sem pular a tela de novo). Devolve false se a seção não existe. */
export function irParaCapitulo(id: string, reduzido: boolean): boolean {
  const alvo = document.getElementById(id);
  if (!alvo) return false;
  rolarAte(alvo, { imediato: reduzido });
  if (!alvo.hasAttribute("tabindex")) {
    alvo.setAttribute("tabindex", "-1");
    alvo.classList.add("cab-alvo-foco");
  }
  alvo.focus({ preventScroll: true });
  history.replaceState(null, "", `#${id}`);
  return true;
}

/** Índice do capítulo que passa pela linha de leitura (45% da altura da janela), por IntersectionObserver. */
export function useCapituloAtivo(): number {
  const [ativo, setAtivo] = useState(0);

  useEffect(() => {
    const secoes = CAPITULOS.map((c) => document.getElementById(c.id));
    const calcular = () => {
      const doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
        setAtivo(CAPITULOS.length - 1);
        return;
      }
      const linha = window.innerHeight * 0.45;
      let indice = 0;
      secoes.forEach((s, i) => {
        if (s && s.getBoundingClientRect().top <= linha) indice = i;
      });
      setAtivo(indice);
    };
    const observador = new IntersectionObserver(calcular, { rootMargin: "-45% 0px -54% 0px", threshold: [0, 1] });
    secoes.forEach((s) => s && observador.observe(s));
    // Fim da página: o Bowl pode não chegar à linha de leitura.
    const fim = document.createElement("div");
    fim.setAttribute("aria-hidden", "true");
    fim.style.cssText = "position:relative;height:1px;margin-top:-1px;pointer-events:none";
    document.body.appendChild(fim);
    const observadorFim = new IntersectionObserver(calcular);
    observadorFim.observe(fim);
    calcular();
    return () => {
      observador.disconnect();
      observadorFim.disconnect();
      fim.remove();
    };
  }, []);

  return ativo;
}
