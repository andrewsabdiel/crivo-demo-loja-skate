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
  return (
    <ProvedorSacola>
      <Abertura />
      <Cabecalho />
      <main id="conteudo">
        <h1 className="so-leitor">Lasca, loja de skate (demonstração da CRIVO)</h1>
        <Drop />
        <Shape />
        <MonteOSeu />
        <Vitrine />
      </main>
      <Bowl />
      <Sacola />
      <Avisos />
    </ProvedorSacola>
  );
}
