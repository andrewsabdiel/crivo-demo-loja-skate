import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSacola } from "./SacolaContexto.tsx";
import { useMovimentoReduzido } from "./movimento.ts";
import { useCapituloAtivo } from "./menuCapitulos.ts";
import { Logo } from "./Logo.tsx";
import { rolarAte } from "../rolagem.ts";
import { Corrimao } from "./Corrimao.tsx";
import { FolhaCapitulos } from "./FolhaCapitulos.tsx";
import { IconeMenu, IconeSacola, SkatePerfil } from "./Icones.tsx";
import "./Cabecalho.css";

// Cabeçalho fixo da Lasca: logo, menu-corrimão (computador) ou "Capítulos" (celular e tablet),
// selo da demonstração e o botão da sacola com contador. Flutua sem fundo sobre o topo do Drop;
// depois de rolar, ganha uma faixa de vidro no tom do capítulo que passa por baixo.

const corCache = new Map<string, [number, number, number, number]>();
let pincel: CanvasRenderingContext2D | null = null;

/** Converte qualquer cor computada (rgb, oklab, color()) em RGBA 0 a 255 pelo canvas. */
function rgba(cor: string): [number, number, number, number] {
  const guardada = corCache.get(cor);
  if (guardada) return guardada;
  let valor: [number, number, number, number] = [0, 0, 0, 0];
  try {
    pincel ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (pincel) {
      pincel.clearRect(0, 0, 1, 1);
      pincel.fillStyle = "rgba(0,0,0,0)";
      pincel.fillStyle = cor;
      pincel.fillRect(0, 0, 1, 1);
      const d = pincel.getImageData(0, 0, 1, 1).data;
      valor = [d[0], d[1], d[2], d[3]];
    }
  } catch {
    /* fica transparente */
  }
  corCache.set(cor, valor);
  return valor;
}

function luminancia([r, g, b]: [number, number, number, number]): number {
  const canal = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/** O que passa por baixo do cabeçalho é escuro? Procura a seção sob o meio da faixa. */
function fundoEscuro(cabecalho: HTMLElement): boolean {
  const y = Math.min(36, cabecalho.offsetHeight / 2);
  const pilha = document.elementsFromPoint(window.innerWidth / 2, y);
  const alvo = pilha.find((el) => !cabecalho.contains(el) && !el.closest("[data-cab-ignorar]"));
  for (let el: Element | null = alvo ?? null; el; el = el.parentElement) {
    if (el.classList.contains("no-escuro")) return true;
    const [r, g, b, a] = rgba(getComputedStyle(el).backgroundColor);
    if (a > 160) return luminancia([r, g, b, a]) < 0.3;
  }
  return false;
}

export function Cabecalho() {
  const { quantidade, abrir } = useSacola();
  const reduzido = useMovimentoReduzido();
  const ativo = useCapituloAtivo();
  const [escuro, setEscuro] = useState(true);
  const [rolado, setRolado] = useState(false);
  const [folha, setFolha] = useState(false);
  const raiz = useRef<HTMLElement>(null);
  const progresso = useRef<HTMLDivElement>(null);
  const contador = useRef<HTMLSpanElement>(null);
  const qtdAnterior = useRef(quantidade);

  // Tom do capítulo sob o cabeçalho, faixa de vidro e progresso da página (corrimão fino do celular).
  useEffect(() => {
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const cab = raiz.current;
      if (!cab) return;
      setEscuro(fundoEscuro(cab));
      setRolado(window.scrollY > 8);
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      progresso.current?.style.setProperty("--cab-progresso", String(total > 0 ? Math.min(1, window.scrollY / total) : 0));
    };
    const pedir = () => {
      if (!quadro) quadro = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    const t = window.setTimeout(medir, 400); // depois das fontes e imagens
    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
      window.clearTimeout(t);
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, []);

  // O contador sobe com um pulo curto quando chega um item.
  useEffect(() => {
    const subiu = quantidade > qtdAnterior.current;
    qtdAnterior.current = quantidade;
    if (!subiu || reduzido || !contador.current?.animate) return;
    contador.current.animate(
      [
        { transform: "translateY(0) scale(1)" },
        { transform: "translateY(-5px) scale(1.18)", offset: 0.4 },
        { transform: "translateY(0) scale(1)" },
      ],
      { duration: 420, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" },
    );
  }, [quantidade, reduzido]);

  const rotuloSacola = quantidade === 0 ? "Sacola, vazia" : `Sacola, ${quantidade} ${quantidade === 1 ? "item" : "itens"}`;

  return (
    <>
      <a className="cab-pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header
        ref={raiz}
        className={["cab", escuro ? "cab--escuro no-escuro" : "", rolado ? "cab--rolado" : ""].join(" ").trim()}
      >
        <div className="cab-faixa">
          <a
            id="cab-logo"
            className="cab-logo"
            href="#conteudo"
            aria-label="Lasca, voltar ao início"
            onClick={(e) => {
              e.preventDefault();
              rolarAte(0, { imediato: reduzido });
              history.replaceState(null, "", window.location.pathname + window.location.search);
            }}
          >
            <Logo />
          </a>

          <Corrimao ativo={ativo} reduzido={reduzido} />

          <div className="cab-acoes">
            <span className="cab-selo vidro">
              <span className="cab-selo-ponto" aria-hidden="true" />
              Demonstração da CRIVO
            </span>
            <button
              id="cab-capitulos"
              type="button"
              className="cab-botao cab-capitulos"
              aria-haspopup="dialog"
              aria-expanded={folha}
              aria-label="Capítulos"
              onClick={() => setFolha(true)}
            >
              <IconeMenu />
              <span className="cab-capitulos-texto" aria-hidden="true">Capítulos</span>
            </button>
            <button id="cab-sacola" type="button" className="cab-botao cab-sacola" aria-haspopup="dialog" aria-label={rotuloSacola} onClick={abrir}>
              <IconeSacola />
              <span className="cab-sacola-texto" aria-hidden="true">Sacola</span>
              <span ref={contador} className="cab-contador numeros" aria-hidden="true">
                {quantidade}
              </span>
            </button>
          </div>
        </div>

        <div ref={progresso} className="cab-progresso" aria-hidden="true" style={{ "--cab-progresso": 0 } as CSSProperties}>
          <span className="cab-progresso-linha" />
          <span className="cab-progresso-skate">
            <SkatePerfil largura={34} />
          </span>
        </div>
      </header>

      <FolhaCapitulos aberta={folha} fechar={() => setFolha(false)} ativo={ativo} reduzido={reduzido} />
    </>
  );
}
