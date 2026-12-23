import { formatarReais } from "../../logica/dinheiro.ts";
import "./TotalRolante.css";

const DIGITOS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * Total em reais com os algarismos rolando como um contador (largura fixa, algarismos tabulares).
 * As casas são contadas da direita, para "R$ 239,90" virar "R$ 1.054,50" sem embaralhar as colunas.
 * O leitor de tela lê só o valor; com movimento reduzido o número troca sem rolar (CSS).
 */
export function TotalRolante({ centavos, className = "" }: { centavos: number; className?: string }) {
  const texto = formatarReais(centavos);
  const letras = [...texto];
  return (
    <span className={`monte-rola ${className}`}>
      <span className="so-leitor">{texto}</span>
      <span className="monte-rola-visivel" aria-hidden="true">
        {letras.map((c, i) => {
          const casa = letras.length - i;
          if (!/\d/.test(c)) {
            return (
              <span key={`s${casa}`} className="monte-rola-sinal">
                {c === " " ? "\u00a0" : c}
              </span>
            );
          }
          return (
            <span key={`d${casa}`} className="monte-rola-casa">
              <span className="monte-rola-fita" style={{ transform: `translateY(${-Number(c) * 10}%)` }}>
                {DIGITOS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
