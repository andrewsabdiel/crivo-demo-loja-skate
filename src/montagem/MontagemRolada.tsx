import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { midia } from "../midia.ts";
import { useMenosMovimento } from "../capitulos/drop/movimento.ts";
import { CONSULTA_CEL, economizaDados, tocaH264, useFormato } from "./ambiente.ts";
import { ETAPAS, LARGURAS, caminhoImagem, type FormatoImagem } from "./etapas.ts";
import { etapaDaRolagem } from "./plano.ts";
import { rolarAte, rolagemSuave } from "../rolagem.ts";
import { useMontagem } from "./useMontagem.ts";
import dadosVideo from "./video.json" with { type: "json" };
import "./MontagemRolada.css";

gsap.registerPlugin(ScrollTrigger);

// Montagem guiada pela rolagem: seção alta (um trecho de rolagem por etapa) com o palco preso por position: sticky.
// O ScrollTrigger só lê a rolagem; o snap direcional nas paradas é feito pelo Lenis (rolagem suave) quando a
// rolagem para, ou pelo próprio ScrollTrigger se o Lenis não existir. Quem decide o que tocar é o useMontagem.
// Modo imagens (só fotos em fade) com movimento reduzido, Save-Data, sem H.264, play() recusado, erro do vídeo,
// enquanto o vídeo carrega, ou quando o vídeo do formato não tem o mesmo enquadramento das fotos.

const TOTAL = ETAPAS.length;
const PROPORCAO: Record<FormatoImagem, number> = { pc: 16 / 10, cel: 4 / 5 };
const rotuloCurto = (titulo: string) => titulo.split(" ")[0];

const srcset = (formato: FormatoImagem, i: number, ext: "avif" | "webp") =>
  LARGURAS[formato].map((w) => `${midia(caminhoImagem(formato, i, w, ext))} ${w}w`).join(", ");
const TAMANHOS_PC = "(min-width: 1100px) min(56vw, 800px), calc(100vw - 2rem)";
const TAMANHOS_CEL = "calc(100vw - 2rem)";

interface ArquivoVideo {
  src: string;
  largura: number;
  altura: number;
}

/** Vídeo do formato, se ele existir e tiver o enquadramento das fotos (senão a troca na parada daria um salto). */
function videoDoFormato(formato: FormatoImagem): ArquivoVideo | null {
  const a = (dadosVideo.arquivos as Partial<Record<FormatoImagem, ArquivoVideo>>)[formato];
  if (!a) return null;
  return Math.abs(a.largura / a.altura - PROPORCAO[formato]) < 0.02 ? a : null;
}

export function MontagemRolada({ lado, rotulo = "Montagem do skate" }: { lado?: ReactNode; rotulo?: string }) {
  const secao = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const fileira = useRef<HTMLOListElement>(null);
  const gatilho = useRef<ScrollTrigger | null>(null);
  const forcado = useRef<{ etapa: number; ate: number } | null>(null);
  const reduzido = useMenosMovimento();
  const formato = useFormato();
  const [perto, setPerto] = useState(false);
  const [podeVideo, setPodeVideo] = useState(false);

  // vídeo só quando faz sentido: sem movimento reduzido, sem Save-Data, com H.264 e o enquadramento certo
  useEffect(() => {
    setPodeVideo(!economizaDados() && tocaH264());
  }, []);
  const arquivo = videoDoFormato(formato);
  const src = !reduzido && podeVideo && perto && arquivo ? midia(arquivo.src) : null;
  const { etapa, destino, movendo, modoVideo, irPara } = useMontagem(video, src, TOTAL);

  // carrega o vídeo só perto da seção (uma tela antes)
  useEffect(() => {
    const el = secao.current;
    if (!el || perto) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setPerto(true), { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [perto]);

  // rolagem -> etapa pedida, com snap direcional nas paradas (sem snap no movimento reduzido)
  useEffect(() => {
    const el = secao.current;
    if (!el) return;
    const raiz = document.documentElement;
    const suave = rolagemSuave();
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      // com o Lenis, o snap do ScrollTrigger brigaria com a suavização: quem encaixa é o aoParar abaixo
      snap: reduzido || suave
        ? undefined
        : { snapTo: 1 / (TOTAL - 1), directional: true, delay: 0.08, duration: { min: 0.25, max: 0.6 }, ease: "power2.inOut" },
      onUpdate: (s) => {
        const f = forcado.current;
        if (f) {
          // clique no indicador: ignora as etapas do caminho até a rolagem chegar (ou o prazo vencer)
          if (Math.abs(s.progress * (TOTAL - 1) - f.etapa) > 0.02 && performance.now() < f.ate) return;
          forcado.current = null;
        }
        irPara(etapaDaRolagem(s.progress, TOTAL, s.direction));
      },
    });
    gatilho.current = st;
    // snap direcional pelo Lenis: quando a rolagem para dentro da seção, encaixa na parada da etapa mostrada
    const aoParar = () => {
      if (reduzido || !suave || !st.isActive || forcado.current) return;
      const alvo = etapaDaRolagem(st.progress, TOTAL, st.direction);
      const topo = st.start + (alvo / (TOTAL - 1)) * (st.end - st.start);
      if (Math.abs(window.scrollY - topo) < 2) return;
      rolarAte(topo, { duracao: 0.55 });
    };
    if (suave) ScrollTrigger.addEventListener("scrollEnd", aoParar);
    // quando a altura da página muda, quem recalcula as posições é o rolagem.ts
    return () => {
      if (suave) ScrollTrigger.removeEventListener("scrollEnd", aoParar);
      st.kill();
      gatilho.current = null;
      // o snap grava scroll-behavior: auto no html e no body e não desfaz
      gsap.set([raiz, document.body], { clearProps: "scrollBehavior" });
    };
  }, [reduzido, irPara]);

  const rolarPara = useCallback(
    (k: number) => {
      const st = gatilho.current;
      if (!st) return;
      forcado.current = { etapa: k, ate: performance.now() + 1500 };
      irPara(k);
      rolarAte(st.start + (k / (TOTAL - 1)) * (st.end - st.start), { imediato: reduzido });
    },
    [irPara, reduzido],
  );

  // no celular, a fileira de etapas rola sozinha para a etapa ativa ficar à vista (sem mexer na página)
  useEffect(() => {
    const ol = fileira.current;
    const li = ol?.children[destino] as HTMLElement | undefined;
    if (!ol || !li || ol.scrollWidth <= ol.clientWidth) return;
    ol.scrollTo({ left: li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2, behavior: reduzido ? "auto" : "smooth" });
  }, [destino, reduzido]);

  // modo imagens: a foto anterior fica embaixo enquanto a nova entra (troca sem clarão)
  const [anterior, setAnterior] = useState<number | null>(null);
  const [ultima, setUltima] = useState(etapa);
  // na própria renderização, e não num efeito: senão a anterior some por um quadro antes de voltar por baixo
  if (ultima !== etapa) {
    setUltima(etapa);
    setAnterior(ultima);
  }
  useEffect(() => {
    if (anterior === null) return;
    const t = window.setTimeout(() => setAnterior(null), 400);
    return () => window.clearTimeout(t);
  }, [anterior, etapa]);

  const atual = ETAPAS[destino];
  const parada = ETAPAS[etapa];
  return (
    <div
      ref={secao}
      className="mr"
      data-modo={modoVideo ? "video" : "imagens"}
      data-movendo={movendo ? "" : undefined}
      style={{ ["--mr-n" as string]: TOTAL }}
    >
      <div className="mr-palco" role="group" aria-label={rotulo}>
        <div className="mr-grade">
          <div className="mr-moldura">
            <div className="mr-midia" aria-hidden="true">
              {modoVideo && src && (
                <video
                  ref={video}
                  className="mr-video"
                  src={src}
                  muted
                  playsInline
                  preload="metadata"
                  disablePictureInPicture
                  disableRemotePlayback
                  tabIndex={-1}
                />
              )}
              {ETAPAS.map((e, i) => (
                <picture
                  key={e.id}
                  className="mr-foto"
                  data-on={i === etapa && !movendo ? "" : undefined}
                  data-antes={i === anterior && !movendo ? "" : undefined}
                >
                  <source type="image/avif" media={CONSULTA_CEL} srcSet={srcset("cel", i, "avif")} sizes={TAMANHOS_CEL} />
                  <source type="image/webp" media={CONSULTA_CEL} srcSet={srcset("cel", i, "webp")} sizes={TAMANHOS_CEL} />
                  <source type="image/avif" srcSet={srcset("pc", i, "avif")} sizes={TAMANHOS_PC} />
                  <img
                    src={midia(caminhoImagem("pc", i, 960, "webp"))}
                    srcSet={srcset("pc", i, "webp")}
                    sizes={TAMANHOS_PC}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={1920}
                    height={1200}
                  />
                </picture>
              ))}
            </div>
          </div>

          <div className="mr-guia">
            <nav className="mr-etapas" aria-label="Etapas da montagem">
              <ol ref={fileira}>
                {ETAPAS.map((e, i) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      className="mr-etapa"
                      aria-current={i === destino ? "step" : undefined}
                      aria-label={`${e.titulo}, etapa ${i + 1} de ${TOTAL}`}
                      onClick={() => rolarPara(i)}
                    >
                      <span className="mr-etapa-ponto" aria-hidden="true" />
                      {rotuloCurto(e.titulo)}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="mr-texto" key={atual.id}>
              <p className="mr-sobre">
                Etapa {destino + 1} de {TOTAL}
              </p>
              <h3 className="mr-titulo display">{atual.titulo}</h3>
              <p className="mr-linha">{atual.linha}</p>
            </div>
          </div>

          {lado && <div className="mr-lado">{lado}</div>}
        </div>
        <p className="so-leitor" aria-live="polite" aria-atomic="true">
          {`Etapa ${etapa + 1} de ${TOTAL}: ${parada.titulo}. ${parada.linha}`}
        </p>
      </div>
    </div>
  );
}
