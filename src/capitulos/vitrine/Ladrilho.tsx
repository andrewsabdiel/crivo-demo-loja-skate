import type { Item } from "../../dados/tipos.ts";
import { ImagemPeca } from "../../casca/ImagemPeca.tsx";
import { formatarReais } from "../../logica/dinheiro.ts";
import { esgotado } from "../../logica/filtros.ts";
import { corDoItem, juntar, RESUMO, rotuloTamanho } from "./textos.ts";
import "./Ladrilho.css";

interface Props {
  item: Item;
  /** Abre o detalhe; recebe o botão de origem para o foco voltar a ele. */
  onVer: (item: Item, origem: HTMLElement) => void;
  /** Põe na sacola direto (itens de tamanho único). */
  onAdicionar: (item: Item, tamanho?: string) => void;
}

export function Ladrilho({ item, onVer, onAdicionar }: Props) {
  const cor = corDoItem(item.id);
  const tamanhos = item.tamanhos ?? [];
  const esgotados = tamanhos.filter((t) => esgotado(item, t));
  const escolhe = tamanhos.length > 1;
  const resumo = RESUMO[item.id];

  return (
    <article className="vt-ladrilho" data-ladrilho={item.id}>
      <button
        type="button"
        className="vt-ladrilho-imagem"
        aria-label={`Ver detalhes: ${item.nome}${cor ? `, cor ${cor.nome}` : ""}`}
        onClick={(e) => onVer(item, e.currentTarget)}
      >
        <ImagemPeca id={item.id} className="vt-ladrilho-foto" tamanhos="(min-width: 1100px) 22vw, (min-width: 760px) 30vw, 46vw" />
        {cor && <span className="vt-ladrilho-cor" aria-hidden="true" style={{ background: cor.css }} />}
      </button>
      <div className="vt-ladrilho-info">
        <h3 className="vt-ladrilho-nome">{item.nome}</h3>
        {resumo && <p className="vt-ladrilho-resumo">{resumo}</p>}
        <p className="vt-ladrilho-preco">{formatarReais(item.precoCentavos)}</p>
        {esgotados.length > 0 && (
          <p className="vt-ladrilho-esgotado">Esgotado em {juntar(esgotados.map((t) => rotuloTamanho(item, t)))}</p>
        )}
      </div>
      <button
        type="button"
        className="vt-ladrilho-acao"
        aria-label={escolhe ? `Escolher tamanho: ${item.nome}` : `Adicionar à sacola: ${item.nome}`}
        onClick={(e) => (escolhe ? onVer(item, e.currentTarget) : onAdicionar(item, tamanhos[0]))}
      >
        {escolhe ? "Escolher tamanho" : "Adicionar"}
      </button>
    </article>
  );
}
