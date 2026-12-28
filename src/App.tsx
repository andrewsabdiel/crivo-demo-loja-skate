import { useEffect, useState } from "react";
import { EVENTO_REINICIAR } from "./casca/reiniciar.ts";
import { ProvedorSacola } from "./casca/SacolaContexto.tsx";
import { Cabecalho } from "./casca/Cabecalho.tsx";
import { Sacola } from "./casca/Sacola.tsx";
import { Avisos } from "./casca/Avisos.tsx";
import { Abertura } from "./capitulos/Abertura.tsx";
import { Drop } from "./capitulos/Drop.tsx";
import { Shape } from "./capitulos/Shape.tsx";
import { MonteOSeu } from "./capitulos/MonteOSeu.tsx";
import { Vitrine } from "./capitulos/Vitrine.tsx";
import { Bowl } from "./capitulos/Bowl.tsx";

/**
 * Ordem dos capítulos do núcleo (escopo §4). Os ids são as âncoras do menu-corrimão:
 * #drop, #shape, #monte, #vitrine, #bowl. A Abertura é uma tela de entrada, fora do menu.
 */
export function App() {
  // "Reiniciar demonstração" monta os capítulos de novo: estampa, larguras, montagem e filtros voltam ao começo.
  const [rodada, setRodada] = useState(0);
  useEffect(() => {
    const zerar = () => setRodada((r) => r + 1);
    window.addEventListener(EVENTO_REINICIAR, zerar);
    return () => window.removeEventListener(EVENTO_REINICIAR, zerar);
  }, []);

  return (
    <ProvedorSacola>
      <Abertura />
      <Cabecalho />
      <main id="conteudo">
        <h1 className="so-leitor">Lasca, loja de skate (demonstração da CRIVO)</h1>
        <Drop key={`drop-${rodada}`} />
        <Shape key={`shape-${rodada}`} />
        <MonteOSeu key={`monte-${rodada}`} />
        <Vitrine key={`vitrine-${rodada}`} />
      </main>
      <Bowl />
      <Sacola />
      <Avisos />
    </ProvedorSacola>
  );
}
