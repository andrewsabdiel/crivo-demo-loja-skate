import type { CorPeca, Item } from "../../dados/tipos.ts";
import { corDaPeca } from "../../dados/catalogo.ts";
import { Icone } from "./icones.tsx";
import "./CapsulaEstampas.css";

/** Cápsula de vidro com anterior, os pontos das estampas (na cor de cada peça), o nome da estampa e próxima. */
export function CapsulaEstampas({
  itens,
  indice,
  aoEscolher,
  idControlado,
}: {
  itens: Item[];
  indice: number;
  aoEscolher: (k: number) => void;
  idControlado: string;
}) {
  const total = itens.length;
  const ir = (k: number) => aoEscolher((k + total) % total);
  return (
    <div className="drop-capsula vidro">
      <button type="button" className="drop-capsula-seta" aria-label="Estampa anterior" aria-controls={idControlado} onClick={() => ir(indice - 1)}>
        <Icone nome="voltar" tamanho={22} />
      </button>
      <div className="drop-capsula-pontos" role="group" aria-label="Estampas">
        {itens.map((it, k) => {
          const cor: CorPeca = corDaPeca[it.id] ?? "limao";
          const ativo = k === indice;
          return (
            <button
              key={it.id}
              type="button"
              className="drop-capsula-ponto"
              aria-label={`Estampa ${k + 1} de ${total}: ${it.nome.replace(/^Shape\s+/, "")}, ${it.estampa ?? ""}`}
              aria-pressed={ativo}
              aria-controls={idControlado}
              onClick={() => ir(k)}
            >
              <span className="drop-capsula-bolinha" data-ativo={ativo || undefined} style={{ background: `var(--peca-${cor})` }} />
            </button>
          );
        })}
      </div>
      <span className="drop-capsula-nome" aria-hidden="true">
        {itens[indice]?.estampa}
      </span>
      <button type="button" className="drop-capsula-seta" aria-label="Próxima estampa" aria-controls={idControlado} onClick={() => ir(indice + 1)}>
        <Icone nome="seta" tamanho={22} />
      </button>
    </div>
  );
}
