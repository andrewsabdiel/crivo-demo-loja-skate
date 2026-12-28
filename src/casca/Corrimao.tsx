import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CAPITULOS, irParaCapitulo } from "./menuCapitulos.ts";
import { SkatePerfil } from "./Icones.tsx";
import "./Corrimao.css";

// Menu-corrimão do computador: o corrimão (linha de 2 px com pés), as células dos capítulos
// e um skate pequeno que faz 50-50 sobre o capítulo ativo. Na troca ele desliza com mola e deixa
// um risco de parafina; com o mouse ou o foco num item, inclina o nose na direção dele.
// Movimento reduzido: o skate troca de lugar em fade de 150 ms.

interface Props {
  ativo: number;
  reduzido: boolean;
}

export function Corrimao({ ativo, reduzido }: Props) {
  const n = CAPITULOS.length;
  const [mira, setMira] = useState<number | null>(null);
  const [risco, setRisco] = useState<{ de: number; ate: number; chave: number } | null>(null);
  const anterior = useRef(ativo);

  useEffect(() => {
    if (anterior.current === ativo) return;
    if (!reduzido) setRisco({ de: anterior.current, ate: ativo, chave: performance.now() });
    anterior.current = ativo;
  }, [ativo, reduzido]);

  const inclinacao = reduzido || mira === null || mira === ativo ? 0 : mira > ativo ? -4 : 4;
  const estilo = { "--cor-n": n } as CSSProperties;

  return (
    <nav aria-label="Capítulos" className="cor">
      <div className="cor-trilho" style={estilo}>
        <span className="cor-barra" aria-hidden="true" />
        <span className="cor-pe cor-pe--esq" aria-hidden="true" />
        <span className="cor-pe cor-pe--dir" aria-hidden="true" />
        {risco && (
          <span
            key={risco.chave}
            className="cor-parafina"
            aria-hidden="true"
            style={{
              left: `${((Math.min(risco.de, risco.ate) + 0.5) * 100) / n}%`,
              width: `${(Math.abs(risco.ate - risco.de) * 100) / n}%`,
            }}
            onAnimationEnd={() => setRisco(null)}
          />
        )}
        <span
          key={reduzido ? `skate-${ativo}` : "skate"}
          className={reduzido ? "cor-skate cor-skate--fade" : "cor-skate"}
          aria-hidden="true"
          style={{ transform: `translateX(${ativo * 100}%)` }}
        >
          <span className="cor-skate-inclina" style={{ transform: `rotate(${inclinacao}deg)` }}>
            <SkatePerfil largura={50} />
          </span>
        </span>
        <ul className="cor-lista">
          {CAPITULOS.map((c, i) => (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                aria-current={i === ativo ? "true" : undefined}
                onClick={(e) => {
                  if (irParaCapitulo(c.id, reduzido)) e.preventDefault();
                }}
                onMouseEnter={() => setMira(i)}
                onMouseLeave={() => setMira(null)}
                onFocus={() => setMira(i)}
                onBlur={() => setMira(null)}
              >
                {c.rotulo}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
