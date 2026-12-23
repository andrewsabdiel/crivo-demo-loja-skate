import { useId, type ReactNode } from "react";

// PROVISÓRIO: shape visto de baixo, de pé, com o motivo de cada estampa simplificado (como na prévia).
// Sai quando a foto realista de cada estampa chegar (ver ImagemShapeDrop.tsx, o único ponto de troca).
// Unidades em milímetros: shape de 8.0" x 31.5" (203 x 800).

const L = 800;
const W = 203;
const R = W / 2;
const CONTORNO = `M0,${R} A${R},${R} 0 0 1 ${W},${R} V${L - R} A${R},${R} 0 0 1 0,${L - R} Z`;

// Cores do desenho: as da paleta (tokens.css) e o maple cru da lateral.
const TINTA = "var(--tinta)";
const GIZ = "var(--giz)";
const MAPLE = "#e3c28d";
const MAPLE_LADO = "#c9a067";
const MAPLE_LUZ = "#e9cf9f";

/** Gerador determinístico (mulberry32): o grão sai igual em todo carregamento. */
function aleatorio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRAO_FAIXA = (() => {
  const r = aleatorio(7);
  return Array.from({ length: 70 }, () => ({ x: r() * W, y: 150 + r() * 500, raio: 0.8 + r() * 1.6 }));
})();

const GRAO_CONCRETO = (() => {
  const r = aleatorio(31);
  return Array.from({ length: 240 }, () => ({ x: r() * W, y: r() * L, raio: 0.7 + r() * 2.2, claro: r() > 0.45, op: 0.25 + r() * 0.35 }));
})();

function faixa(cor: string): ReactNode {
  return (
    <>
      <rect x={0} y={0} width={W} height={L} style={{ fill: cor }} />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={-6} y={150 + i * 86} width={215} height={44} style={{ fill: TINTA }} />
      ))}
      {GRAO_FAIXA.map((g, i) => (
        <circle key={i} cx={g.x} cy={g.y} r={g.raio} style={{ fill: cor }} />
      ))}
    </>
  );
}

function ladrilho(cor: string): ReactNode {
  const t = W / 4;
  const pecas: ReactNode[] = [];
  for (let j = 0; j < 16; j++) {
    for (let i = 0; i < 4; i++) {
      const x = i * t;
      const y = j * t;
      const k = `${i}-${j}`;
      if (i === 1 && j === 14) {
        // a peça que falta no tail
        pecas.push(<rect key={k} x={x} y={y} width={t} height={t} fill={MAPLE} />);
        continue;
      }
      pecas.push(
        <g key={k}>
          <rect x={x + 1} y={y + 1} width={t - 2} height={t - 2} fill="none" style={{ stroke: GIZ }} strokeWidth={1.6} />
          {[
            [x, y],
            [x + t, y],
            [x, y + t],
            [x + t, y + t],
          ].map(([cx, cy], n) => (
            <circle key={n} cx={cx} cy={cy} r={t * 0.36} style={{ fill: TINTA }} />
          ))}
          <path d={`M${x + t / 2},${y + t * 0.3} L${x + t * 0.7},${y + t / 2} L${x + t / 2},${y + t * 0.7} L${x + t * 0.3},${y + t / 2} Z`} style={{ fill: GIZ }} />
        </g>,
      );
    }
  }
  return (
    <>
      <rect x={0} y={0} width={W} height={L} style={{ fill: cor }} />
      {pecas}
    </>
  );
}

function portao(cor: string): ReactNode {
  return (
    <>
      <rect x={0} y={0} width={W} height={L} style={{ fill: cor }} />
      {Array.from({ length: 10 }, (_, i) => {
        const x = 12 + i * 20;
        return (
          <g key={i}>
            <path d={`M${x},700 V190`} style={{ stroke: TINTA }} strokeWidth={3.2} />
            <path d={`M${x - 5},196 L${x},176 L${x + 5},196 Z`} style={{ fill: TINTA }} />
          </g>
        );
      })}
      {[300, 520, 690].map((y) => (
        <path key={y} d={`M0,${y} H${W}`} style={{ stroke: TINTA }} strokeWidth={5} />
      ))}
      {Array.from({ length: 5 }, (_, i) => {
        const cx = 22 + i * 40;
        return (
          <g key={i} fill="none" style={{ stroke: TINTA }} strokeWidth={3}>
            <path d={`M${cx - 20},300 A20,20 0 0 1 ${cx + 20},300`} />
            <circle cx={cx} cy={410} r={12} />
          </g>
        );
      })}
    </>
  );
}

function concreto(cor: string): ReactNode {
  return (
    <>
      <rect x={0} y={0} width={W} height={L} style={{ fill: cor }} />
      {GRAO_CONCRETO.map((g, i) => (
        <circle key={i} cx={g.x} cy={g.y} r={g.raio} style={{ fill: g.claro ? GIZ : TINTA }} opacity={g.op} />
      ))}
      <path d="M150,120 L128,190 L142,236 L118,320 L131,372" fill="none" style={{ stroke: TINTA }} strokeWidth={2.2} opacity={0.55} />
      <text
        x={101}
        y={560}
        textAnchor="middle"
        fontFamily="Sofia Sans Extra Condensed, Impact, sans-serif"
        fontStyle="italic"
        fontWeight={800}
        fontSize={132}
        fill="none"
        style={{ stroke: GIZ }}
        strokeWidth={2.4}
        transform="rotate(-90 101 470)"
      >
        LASCA
      </text>
      <text x={101} y={702} textAnchor="middle" fontFamily="Schibsted Grotesk Variable, sans-serif" fontWeight={700} fontSize={26} style={{ fill: GIZ }}>
        Nº 07/50
      </text>
    </>
  );
}

const MOTIVOS: Record<string, (cor: string) => ReactNode> = {
  "shape-kickflip": faixa,
  "shape-heelflip": ladrilho,
  "shape-pop-shove-it": portao,
  "shape-tre-flip": concreto,
};

/** Shape de pé visto de baixo; ocupa a altura do contêiner (a largura sai da proporção). */
export function ShapeDesenho({ id, cor }: { id: string; cor: string }) {
  const clip = `drop-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const motivo = MOTIVOS[id] ?? faixa;
  return (
    <svg viewBox={`-6 -6 ${W + 20} ${L + 16}`} aria-hidden="true" focusable="false" className="drop-desenho">
      <defs>
        <clipPath id={clip}>
          <path d={CONTORNO} />
        </clipPath>
      </defs>
      <path d={CONTORNO} transform="translate(7 5)" fill={MAPLE_LADO} />
      <path d={CONTORNO} transform="translate(4 3)" fill={MAPLE_LUZ} />
      <g clipPath={`url(#${clip})`}>{motivo(cor)}</g>
      <path d={CONTORNO} fill="none" stroke="rgb(11 21 28 / 0.35)" strokeWidth={2} />
      {[-20, 20].flatMap((dx) =>
        [196, 236, L - 236, L - 196].map((cy) => (
          <circle key={`${dx}-${cy}`} cx={W / 2 + dx} cy={cy} r={4.5} fill="#cfd3d8" stroke="rgb(11 21 28 / 0.5)" strokeWidth={1.5} />
        )),
      )}
    </svg>
  );
}
