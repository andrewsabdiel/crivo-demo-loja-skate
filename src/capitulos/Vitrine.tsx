import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { catalogo } from "../dados/catalogo.ts";
import type { FiltroTipo, Item } from "../dados/tipos.ts";
import { contarPorTipo, filtrarItens } from "../logica/filtros.ts";
import { avisoLimite, noLimite } from "../logica/sacola.ts";
import { useSacola } from "../casca/SacolaContexto.tsx";
import { BarraFiltros } from "./vitrine/BarraFiltros.tsx";
import { Ladrilho } from "./vitrine/Ladrilho.tsx";
import { DetalhePeca } from "./vitrine/DetalhePeca.tsx";
import { contagemPecas, textoAdicionado } from "./vitrine/textos.ts";
import "./Vitrine.css";

type IdTipo = FiltroTipo["id"];

const PRECO_PADRAO = catalogo.filtros.preco[0]?.id ?? "qualquer";
/** A pilha só existe no computador e com movimento liberado (decisão 12: no celular, imagem curta no alto). */
const COM_PILHA = "(prefers-reduced-motion: no-preference) and (min-width: 760px)";

interface Pose { x: number; y: number; rotation: number; scale: number; zIndex: number }

/**
 * Onde cada ladrilho fica na pilha: um bowl em corte (U), com as peças deitadas na parede e algumas no fundo.
 * Devolve o deslocamento de cada ladrilho a partir do lugar dele na grade.
 */
function posesDaPilha(ladrilhos: HTMLElement[], grade: HTMLElement): Pose[] {
  const n = ladrilhos.length;
  const largura = grade.clientWidth;
  const cx = largura / 2;
  const abertura = Math.min(largura * 0.36, 460);
  const fundo = Math.min(300, window.innerHeight * 0.36);
  const profundidade = 150;
  return ladrilhos.map((el, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    // Duas camadas, uma por dentro da outra, para a pilha ter volume.
    const camada = i % 2 === 0 ? 1 : 0.62;
    const u = (t - 0.5) * 2;
    const ruido = Math.sin(i * 12.9898) * 0.5;
    const px = cx + u * abertura * camada + ruido * 24;
    const py = fundo - profundidade * u * u * camada + ruido * 18;
    const inclinacao = (Math.atan2(2 * u * profundidade * camada, abertura) * 180) / Math.PI;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    return {
      x: px - (el.offsetLeft + w / 2),
      y: py - (el.offsetTop + h / 2),
      rotation: -inclinacao + ruido * 22,
      scale: 0.5,
      zIndex: Math.round(10 + (1 - Math.abs(u)) * 10 + camada * 5),
    };
  });
}

export function Vitrine() {
  const { estado, enviar, avisar } = useSacola();
  const [tipo, setTipo] = useState<IdTipo>("tudo");
  const [precoId, setPrecoId] = useState<string>(PRECO_PADRAO);
  const [aberto, setAberto] = useState<Item | null>(null);
  const [origem, setOrigem] = useState<HTMLElement | null>(null);

  const lista = useMemo(() => filtrarItens(catalogo.itens, tipo, precoId), [tipo, precoId]);
  const contagem = useMemo(() => contarPorTipo(catalogo.itens, precoId), [precoId]);

  const grade = useRef<HTMLDivElement>(null);
  const linhaDoTempo = useRef<gsap.core.Timeline | null>(null);
  const jaDesfez = useRef(false);
  const barra = useRef<HTMLDivElement>(null);

  const pecas = () => (grade.current ? [...grade.current.querySelectorAll<HTMLElement>(".vt-ladrilho")] : []);
  const textosDe = (els: HTMLElement[]) => els.flatMap((el) => [...el.querySelectorAll<HTMLElement>(".vt-ladrilho-info, .vt-ladrilho-acao")]);

  /** Para tudo e deixa a grade pronta (interromper nunca deixa peça no meio do caminho). */
  const cancelar = useCallback(() => {
    linhaDoTempo.current?.kill();
    linhaDoTempo.current = null;
    const els = pecas();
    if (els.length === 0) return; // estado vazio: nada a arrumar (e o GSAP reclama de lista vazia)
    gsap.killTweensOf([...els, ...textosDe(els)]);
    gsap.set(els, { clearProps: "opacity,transform,zIndex" });
    gsap.set(textosDe(els), { clearProps: "opacity" });
  }, []);

  /** A pilha se desfaz na grade. */
  const desfazer = useCallback((tl: gsap.core.Timeline) => {
    const els = pecas();
    tl.to(els, {
      x: 0,
      y: 0,
      rotation: 0,
      scale: 1,
      duration: 0.95,
      ease: "power3.out",
      stagger: { each: 0.035, from: "center" },
    });
    tl.to(textosDe(els), { opacity: 1, duration: 0.3, stagger: 0.012 }, "-=0.45");
    tl.set(els, { clearProps: "transform,zIndex" });
    return tl;
  }, []);

  // Pilha inicial e entrada ao chegar na tela (só no computador, com movimento).
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(COM_PILHA, () => {
      const g = grade.current;
      if (jaDesfez.current || !g) return;
      const els = pecas();
      posesDaPilha(els, g).forEach((p, i) => gsap.set(els[i], p));
      gsap.set(textosDe(els), { opacity: 0 });
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e?.isIntersecting) return;
          io.disconnect();
          jaDesfez.current = true;
          linhaDoTempo.current = desfazer(gsap.timeline({ onComplete: () => (linhaDoTempo.current = null) }));
        },
        { rootMargin: "0px 0px -30% 0px" },
      );
      io.observe(g);
      return () => {
        io.disconnect();
        cancelar();
      };
    });
    return () => mm.revert();
  }, [cancelar, desfazer]);

  function empilharDeNovo() {
    const g = grade.current;
    if (!g || !window.matchMedia(COM_PILHA).matches) return;
    cancelar();
    jaDesfez.current = true;
    const els = pecas();
    const poses = posesDaPilha(els, g);
    const tl = gsap.timeline({ onComplete: () => (linhaDoTempo.current = null) });
    tl.to(textosDe(els), { opacity: 0, duration: 0.2 }, 0);
    els.forEach((el, i) => {
      tl.to(el, { ...poses[i], duration: 0.6, ease: "power2.inOut" }, 0.015 * (els.length - i));
    });
    tl.add(() => undefined, "+=0.25");
    desfazer(tl);
    linhaDoTempo.current = tl;
  }

  /** Foco ou toque na grade durante a animação: termina na hora. */
  const terminarAgora = useCallback(() => {
    if (linhaDoTempo.current) linhaDoTempo.current.progress(1);
  }, []);

  // Troca de filtro: corta a pilha, se ainda estiver lá, e as peças entram em fade com um deslocamento curto.
  // Compara com o filtro anterior (não com "primeira vez": o StrictMode roda o efeito duas vezes na montagem).
  const filtroAnterior = useRef(`${tipo}|${precoId}`);
  useEffect(() => {
    const atual = `${tipo}|${precoId}`;
    if (filtroAnterior.current === atual) return;
    filtroAnterior.current = atual;
    jaDesfez.current = true;
    cancelar();
    const els = pecas();
    if (els.length === 0) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.fromTo(
      els,
      reduzido ? { opacity: 0 } : { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: reduzido ? 0.15 : 0.32, ease: "power2.out", stagger: reduzido ? 0 : 0.025, clearProps: "opacity,transform" },
    );
  }, [tipo, precoId, cancelar]);

  function limparFiltros() {
    setTipo("tudo");
    setPrecoId(PRECO_PADRAO);
    // O botão some com o estado vazio: o foco vai para o primeiro controle visível da barra.
    requestAnimationFrame(() => {
      const alvo = [...(barra.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find((b) => b.offsetParent !== null);
      alvo?.focus();
    });
  }

  function verDetalhe(item: Item, el: HTMLElement) {
    terminarAgora();
    setOrigem(el);
    setAberto(item);
  }

  function adicionarDireto(item: Item, tamanho?: string) {
    if (noLimite(estado, item.id, tamanho)) {
      avisar(avisoLimite(item.nome));
      return;
    }
    enviar({ tipo: "adicionar", linha: { itemId: item.id, nome: item.nome, tamanho, precoCentavos: item.precoCentavos } });
    avisar(textoAdicionado(item, tamanho));
  }

  const fecharDetalhe = useCallback(() => setAberto(null), []);

  return (
    <section id="vitrine" className="capitulo vt" aria-labelledby="vt-titulo">
      <div className="miolo vt-miolo">
        <header className="vt-topo">
          <div className="vt-titulos">
            <div className="vt-titulo-linha">
              <h2 id="vt-titulo" className="vt-titulo">
                A loja inteira
              </h2>
              <p className="vt-contagem numeros" role="status">
                {contagemPecas(lista.length)}
              </p>
            </div>
            <p className="vt-lead">As peças chegam empilhadas no bowl e descem para a prateleira. Filtre por tipo e por preço.</p>
          </div>
          <button type="button" className="vt-empilhar" onClick={empilharDeNovo}>
            <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
              <path
                d="M16 10a6 6 0 1 1-1.76-4.24M16 4v3.5h-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Empilhar de novo
          </button>
        </header>

        {/* Celular: a forma de bowl vira imagem curta no alto (provisória até o render chegar). */}
        <div className="vt-bowl-cel" aria-hidden="true">
          <div className="vt-bowl-cel-borda" />
          <div className="vt-bowl-cel-pecas">
            {["limao", "turquesa", "uva", "ceu", "grama"].map((c, i) => (
              <span key={c} style={{ background: `var(--peca-${c})`, rotate: `${[-18, 9, -4, 14, -11][i]}deg` }} />
            ))}
          </div>
        </div>

        <div ref={barra} className="vt-barra-lugar">
          <BarraFiltros tipo={tipo} precoId={precoId} contagem={contagem} onTipo={setTipo} onPreco={setPrecoId} />
        </div>

        {lista.length > 0 ? (
          <div ref={grade} className="vt-grade" onFocusCapture={terminarAgora} onPointerDown={terminarAgora}>
            {lista.map((item) => (
              <Ladrilho key={item.id} item={item} onVer={verDetalhe} onAdicionar={adicionarDireto} />
            ))}
          </div>
        ) : (
          <div className="vt-vazio">
            <p className="vt-vazio-texto display">Nada com esse filtro.</p>
            <button type="button" className="botao" onClick={limparFiltros}>
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      <DetalhePeca item={aberto} origem={origem} onFechar={fecharDetalhe} />
    </section>
  );
}
