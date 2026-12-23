import type { Item, Largura } from "../../dados/tipos.ts";
import { formatarLargura } from "../../logica/dinheiro.ts";
import { esgotado } from "../../logica/filtros.ts";
import { LARGURAS } from "../../logica/montador.ts";
import "./SeletorLargura.css";

/** Situação de uma largura para um shape: à venda, esgotada ou não fabricada nessa estampa. */
export function situacaoLargura(shape: Item, l: Largura): "ok" | "esgotado" | "sem" {
  if (!(shape.tamanhos ?? []).includes(l)) return "sem";
  return esgotado(shape, l) ? "esgotado" : "ok";
}

/**
 * Segmentado com as 4 larguras (7.75" a 8.5"), em rádios de verdade: setas do teclado andam entre elas.
 * Larguras que o shape não tem ficam desligadas, com o motivo no nome lido.
 */
export function SeletorLargura({
  nome,
  shape,
  valor,
  aoMudar,
  legenda = "Largura do shape",
  dica,
}: {
  nome: string;
  shape: Item;
  valor: Largura;
  aoMudar: (l: Largura) => void;
  legenda?: string;
  dica?: string;
}) {
  const esgotadas = LARGURAS.filter((l) => situacaoLargura(shape, l) === "esgotado");
  return (
    <fieldset className="drop-largura">
      <legend className="drop-largura-legenda">{legenda}</legend>
      <div className="drop-largura-celulas">
        {LARGURAS.map((l) => {
          const s = situacaoLargura(shape, l);
          const motivo = s === "esgotado" ? ", esgotado" : s === "sem" ? ", não existe nesta estampa" : "";
          return (
            <label key={l} className="drop-largura-celula" data-situacao={s}>
              <input
                type="radio"
                name={nome}
                value={l}
                checked={valor === l}
                disabled={s !== "ok"}
                onChange={() => aoMudar(l)}
                aria-label={`tamanho ${l} polegadas${motivo}`}
              />
              <span aria-hidden="true">{formatarLargura(l)}</span>
            </label>
          );
        })}
      </div>
      {esgotadas.length > 0 && (
        <p className="drop-largura-nota drop-largura-nota--esgotado">Esgotado em {esgotadas.map(formatarLargura).join(" e ")}.</p>
      )}
      {dica && <p className="drop-largura-nota">{dica}</p>}
    </fieldset>
  );
}
