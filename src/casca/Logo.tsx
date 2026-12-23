import "./Logo.css";

// Logo da Lasca: o contorno do shape visto de cima, com o entalhe no tail e a lasca que saltou dele,
// e LASCA em letras display itálicas. "animado" desenha o traço (Abertura); sem ele, o logo vem pronto.

interface Props {
  animado?: boolean;
  className?: string;
  /** Nome acessível. Sem ele o SVG é decorativo (o nome fica no link que o contém). */
  titulo?: string;
}

export function Logo({ animado = false, className, titulo }: Props) {
  return (
    <svg
      className={["logo", animado ? "logo--animado" : "", className ?? ""].join(" ").trim()}
      viewBox="0 0 152 34"
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
      focusable="false"
    >
      <g transform="translate(1.5 6)">
        {/* um traço só, do nose (direita) ao tail, que quebra no entalhe */}
        <path
          className="logo-shape"
          pathLength={100}
          d="M62,11 A9,9 0 0 0 53,2 H11 A9,9 0 0 0 9,19.6 L13,15 L17,20 H53 A9,9 0 0 0 62,11 Z"
        />
        <path className="logo-lasca" d="M6.5,15.5 L10,12.5 L11.5,17 Z" />
      </g>
      <text className="logo-letras" x="73" y="30" textLength="76" lengthAdjust="spacingAndGlyphs">
        LASCA
      </text>
    </svg>
  );
}
