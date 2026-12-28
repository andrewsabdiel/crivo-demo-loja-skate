import { useCallback, useEffect, useState } from "react";
import { Logo } from "../casca/Logo.tsx";
import { useMovimentoReduzido } from "../casca/movimento.ts";
import { CHAVE_ABERTURA, EVENTO_REINICIAR } from "../casca/reiniciar.ts";
import "./Abertura.css";

// Abertura: tela cheia na cor da base, o logo se desenha e a lasca salta do tail.
// Some sozinha em menos de 3 s, ou antes, ao tocar, rolar ou teclar. Aparece uma vez por sessão.
// É decorativa (aria-hidden) e não pega foco: quem usa teclado ou leitor de tela segue direto para a loja.

type Fase = "oculta" | "entrando" | "saindo";

function jaVista(): boolean {
  try {
    return sessionStorage.getItem(CHAVE_ABERTURA) === "vista";
  } catch {
    return false;
  }
}

export function Abertura() {
  const reduzido = useMovimentoReduzido();
  // Quem chega por um link direto para um capítulo não precisa da abertura.
  const [fase, setFase] = useState<Fase>(() => (jaVista() || window.location.hash.length > 1 ? "oculta" : "entrando"));

  const sair = useCallback(() => setFase((f) => (f === "entrando" ? "saindo" : f)), []);

  useEffect(() => {
    const reabrir = () => setFase("entrando");
    window.addEventListener(EVENTO_REINICIAR, reabrir);
    return () => window.removeEventListener(EVENTO_REINICIAR, reabrir);
  }, []);

  useEffect(() => {
    if (fase !== "entrando") return;
    try {
      sessionStorage.setItem(CHAVE_ABERTURA, "vista");
    } catch {
      /* sem armazenamento: aparece de novo ao recarregar, sem prejuízo */
    }
    const relogio = window.setTimeout(sair, reduzido ? 1100 : 2700);
    // sem "scroll": o próprio "Reiniciar demonstração" rola até o topo logo antes de reabrir a abertura
    const eventos = ["keydown", "wheel", "touchmove", "pointerdown"] as const;
    eventos.forEach((ev) => window.addEventListener(ev, sair, { passive: true }));
    return () => {
      window.clearTimeout(relogio);
      eventos.forEach((ev) => window.removeEventListener(ev, sair));
    };
  }, [fase, reduzido, sair]);

  useEffect(() => {
    if (fase !== "saindo") return;
    const t = window.setTimeout(() => setFase("oculta"), reduzido ? 160 : 460);
    return () => window.clearTimeout(t);
  }, [fase, reduzido]);

  if (fase === "oculta") return null;

  return (
    <div className={fase === "saindo" ? "abe abe--saindo" : "abe"} aria-hidden="true" data-cab-ignorar="">
      <div className="abe-centro">
        <Logo animado className="abe-logo" />
        <p className="abe-linha">Skate shop · peças, roupa e montagem</p>
      </div>
      <button type="button" className="abe-pular" tabIndex={-1} onClick={sair}>
        Pular
      </button>
    </div>
  );
}
