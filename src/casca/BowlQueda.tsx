import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { corDaPeca } from "../dados/catalogo.ts";
import { itemDoCatalogo } from "./descrever.ts";
import "./BowlQueda.css";

gsap.registerPlugin(ScrollTrigger);

// O bowl em corte (concreto na cor da base, coping dos dois lados) e as peças que caem dentro dele.
// Queda coreografada com GSAP quando o bowl entra na tela; com movimento reduzido, as peças já estão assentadas.
// Tocar no bowl durante a queda assenta tudo na hora.

type Forma = "shape" | "roda" | "truck" | "roupa" | "tenis" | "peca";

const CHAO = 384;
const ALTURA: Record<Forma, number> = { shape: 24, roda: 40, truck: 26, roupa: 56, tenis: 30, peca: 28 };

/** Onde cada peça assenta: x do centro, quanto fica acima do fundo (pilha) e um giro a mais. */
const POSES = [
  { x: 600, pilha: 0, r: -1 },
  { x: 500, pilha: 0, r: 2 },
  { x: 700, pilha: 0, r: -2 },
  { x: 410, pilha: 0, r: 0 },
  { x: 790, pilha: 0, r: 0 },
  { x: 345, pilha: 0, r: 0 },
  { x: 855, pilha: 0, r: 0 },
  { x: 560, pilha: 20, r: 6 },
  { x: 650, pilha: 20, r: -5 },
  { x: 372, pilha: 16, r: 0 },
  { x: 828, pilha: 16, r: 0 },
  { x: 605, pilha: 40, r: 3 },
];

// Perfil do fundo do bowl (as duas transições em curva e o chão), igual ao desenho do concreto.
type Ponto = [number, number];
function bezier(a: Ponto, b: Ponto, c: Ponto, d: Ponto, passos: number): Ponto[] {
  return Array.from({ length: passos + 1 }, (_, k) => {
    const t = k / passos;
    const u = 1 - t;
    return [
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
    ];
  });
}
const PERFIL: Ponto[] = [
  ...bezier([138, 92], [150, 250], [230, 384], [392, 384], 40),
  ...bezier([808, 384], [970, 384], [1050, 250], [1062, 92], 40),
];
function fundo(x: number): { y: number; inclinacao: number } {
  for (let k = 1; k < PERFIL.length; k++) {
    const [x0, y0] = PERFIL[k - 1];
    const [x1, y1] = PERFIL[k];
    if (x >= x0 && x <= x1 && x1 > x0) {
      const t = (x - x0) / (x1 - x0);
      return { y: y0 + t * (y1 - y0), inclinacao: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI };
    }
  }
  return { y: CHAO, inclinacao: 0 };
}
export const MAXIMO_PECAS = POSES.length;

const COR_EXTRA: Record<string, string> = {
  "camiseta-slappy": "ceu",
  "moletom-drop-in": "uva",
  "bone-nollie": "fucsia",
  "tenis-no-comply": "turquesa",
  "tenis-boneless": "limao",
  "parafina-boardslide": "limao",
};

function formaDe(id: string): Forma {
  const tipo = itemDoCatalogo(id)?.tipo;
  if (tipo === "shape" || tipo === "roda" || tipo === "truck" || tipo === "roupa" || tipo === "tenis") return tipo;
  return "peca";
}

function corDe(id: string, forma: Forma): string {
  const cor = corDaPeca[id] ?? COR_EXTRA[id];
  if (cor) return `var(--peca-${cor})`;
  if (forma === "truck") return "var(--giz-apagado)";
  return "var(--giz-apoio)";
}

function pose(i: number, id: string) {
  const p = POSES[i % POSES.length];
  const f = fundo(p.x);
  const meia = ALTURA[formaDe(id)] / 2 + p.pilha;
  const rad = (f.inclinacao * Math.PI) / 180;
  // o centro fica afastado do fundo na direção perpendicular à parede
  return { x: p.x + Math.sin(rad) * meia, y: f.y - Math.cos(rad) * meia, rotation: f.inclinacao + p.r };
}

function Peca({ id }: { id: string }) {
  const forma = formaDe(id);
  const cor = { fill: corDe(id, forma) };
  switch (forma) {
    case "shape":
      return (
        <>
          <path style={cor} d="M-62,-7 H62 Q74,-7 78,-14 L82,-11 Q78,7 62,7 H-62 Q-78,7 -82,-11 L-78,-14 Q-74,-7 -62,-7 Z" />
          <rect x={-46} y={7} width={14} height={4} rx={1} className="bq-metal" />
          <rect x={32} y={7} width={14} height={4} rx={1} className="bq-metal" />
        </>
      );
    case "roda":
      return (
        <>
          <circle r={20} style={cor} />
          <circle r={8} className="bq-miolo" />
        </>
      );
    case "truck":
      return (
        <>
          <rect x={-14} y={-13} width={28} height={8} rx={2} style={cor} />
          <path style={cor} d="M-38,-5 H38 L30,7 H-30 Z" />
          <rect x={-44} y={-2} width={88} height={4} rx={2} className="bq-metal" />
        </>
      );
    case "roupa":
      return <path style={cor} d="M-14,-28 L14,-28 L36,-15 L27,0 L18,-5 L18,28 L-18,28 L-18,-5 L-27,0 L-36,-15 Z" />;
    case "tenis":
      return (
        <>
          <path style={cor} d="M-38,6 L-38,-6 Q-32,-15 -16,-15 L-2,-6 L26,-2 Q38,0 38,8 Z" />
          <rect x={-40} y={6} width={80} height={9} rx={4} className="bq-miolo" />
        </>
      );
    default:
      return <rect x={-24} y={-14} width={48} height={28} rx={6} style={cor} />;
  }
}

interface Props {
  pecas: string[];
  reduzido: boolean;
}

export function BowlQueda({ pecas, reduzido }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const els = useRef<(SVGGElement | null)[]>([]);
  const situacao = useRef<("fora" | "caindo" | "assentada")[]>([]);
  const entrou = useRef(false);
  // O gatilho de rolagem é criado uma vez; a lista de peças chega depois (quando o Bowl se aproxima).
  const pecasAtuais = useRef(pecas);
  pecasAtuais.current = pecas;

  const cair = (el: SVGGElement, i: number, id: string, atraso: number) => {
    const alvo = pose(i, id);
    gsap.to(el, { x: alvo.x, rotation: alvo.rotation, duration: 0.95, delay: atraso, ease: "power1.out", overwrite: "auto" });
    gsap.to(el, {
      y: alvo.y,
      duration: 0.95,
      delay: atraso,
      ease: "bounce.out",
      onComplete: () => {
        situacao.current[i] = "assentada";
      },
    });
    situacao.current[i] = "caindo";
  };

  // Cada peça nova: assentada (movimento reduzido), caindo (bowl já visto) ou esperando acima da borda.
  useLayoutEffect(() => {
    pecas.forEach((id, i) => {
      if (situacao.current[i]) return;
      const el = els.current[i];
      if (!el) return;
      const alvo = pose(i, id);
      if (reduzido) {
        gsap.set(el, alvo);
        situacao.current[i] = "assentada";
      } else {
        gsap.set(el, { x: alvo.x + (i % 2 ? 90 : -90), y: -90, rotation: alvo.rotation + (i % 2 ? 120 : -140) });
        situacao.current[i] = "fora";
        if (entrou.current) cair(el, i, id, 0.05);
      }
    });
  }, [pecas, reduzido]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const lista = els.current;
    if (reduzido) {
      entrou.current = true;
      lista.forEach((el, i) => {
        if (!el || !pecas[i]) return;
        gsap.killTweensOf(el);
        gsap.set(el, pose(i, pecas[i]));
        situacao.current[i] = "assentada";
      });
      return;
    }
    const gatilho = ScrollTrigger.create({
      trigger: svg.current,
      start: "top 80%",
      once: true,
      onEnter: () => {
        entrou.current = true;
        let k = 0;
        const atuais = pecasAtuais.current;
        lista.forEach((el, i) => {
          if (el && atuais[i] && situacao.current[i] === "fora") cair(el, i, atuais[i], 0.1 + k++ * 0.16);
        });
      },
    });
    return () => gatilho.kill();
  }, [reduzido]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const lista = els.current;
    return () => lista.forEach((el) => el && gsap.killTweensOf(el));
  }, []);

  const assentarTudo = () => {
    els.current.forEach((el) => {
      if (el) gsap.getTweensOf(el).forEach((t) => t.progress(1));
    });
  };

  return (
    <svg
      ref={svg}
      className="bq"
      viewBox="0 40 1200 420"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
      onPointerDown={assentarTudo}
    >
      <g>
        {pecas.map((id, i) => (
          <g
            key={`${id}-${i}`}
            ref={(el) => {
              els.current[i] = el;
            }}
          >
            <Peca id={id} />
          </g>
        ))}
      </g>
      {/* concreto do bowl por cima da parte de baixo das peças que encostam na transição */}
      <path
        className="bq-concreto"
        d="M0,92 H138 C150,250 230,384 392,384 H808 C970,384 1050,250 1062,92 H1200 V460 H0 Z"
      />
      <path className="bq-borda" d="M138,92 C150,250 230,384 392,384 H808 C970,384 1050,250 1062,92" />
      <circle className="bq-coping" cx={138} cy={92} r={11} />
      <circle className="bq-coping" cx={1062} cy={92} r={11} />
    </svg>
  );
}
