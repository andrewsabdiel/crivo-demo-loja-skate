import { useRef } from "react";
import { CAPITULOS, irParaCapitulo } from "./menuCapitulos.ts";
import { useDialogoAnimado } from "./dialogo.ts";
import { IconeFechar, SkatePerfil } from "./Icones.tsx";
import "./FolhaCapitulos.css";

// Celular e tablet: "Capítulos" abre uma folha de baixo com os itens em degraus de escada
// e um corrimão na diagonal. Esc, véu e o botão fecham; o foco volta ao botão "Capítulos".

interface Props {
  aberta: boolean;
  fechar: () => void;
  ativo: number;
  reduzido: boolean;
}

export function FolhaCapitulos({ aberta, fechar, ativo, reduzido }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useDialogoAnimado(ref, aberta, fechar, () => document.getElementById("cab-capitulos"));

  return (
    <dialog ref={ref} className="dlg dlg-baixo fol" aria-labelledby="fol-titulo">
      <div className="fol-topo">
        <h2 id="fol-titulo" className="fol-titulo">Capítulos</h2>
        <button type="button" className="fol-fechar" aria-label="Fechar capítulos" onClick={fechar}>
          <IconeFechar />
        </button>
      </div>
      <nav aria-labelledby="fol-titulo" className="fol-escada">
        <svg className="fol-corrimao" aria-hidden="true" focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M3,3 L97,97" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul className="fol-lista">
          {CAPITULOS.map((c, i) => (
            <li key={c.id} style={{ paddingInlineStart: `calc(${i} * var(--fol-degrau))` }}>
              <a
                href={`#${c.id}`}
                aria-current={i === ativo ? "true" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  fechar();
                  // espera a folha começar a sair para rolar a página por baixo dela
                  window.setTimeout(() => irParaCapitulo(c.id, reduzido), reduzido ? 0 : 120);
                }}
              >
                {c.rotulo}
                {i === ativo && (
                  <span className="fol-skate" aria-hidden="true">
                    <SkatePerfil largura={40} />
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <p className="fol-selo">
        <span aria-hidden="true" className="fol-ponto" />
        Demonstração da CRIVO · nada é vendido
      </p>
    </dialog>
  );
}
