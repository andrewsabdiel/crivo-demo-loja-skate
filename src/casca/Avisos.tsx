import { useCallback, useEffect, useRef, useState } from "react";
import { useSacola } from "./SacolaContexto.tsx";
import { IconeCerto, IconeFechar } from "./Icones.tsx";
import "./Avisos.css";

// Aviso discreto de vidro com o texto de useSacola().aviso e o botão "Ver sacola".
// O texto vai para uma região viva educada; o cartão some sozinho em uns 4 s (pausa com o mouse ou o foco)
// e nunca puxa o foco para si.

const DURACAO = 4200;

export function Avisos() {
  const { aviso, aberta, abrir, quantidade } = useSacola();
  const [texto, setTexto] = useState("");
  const [visivel, setVisivel] = useState(false);
  const relogio = useRef(0);
  const pausado = useRef(false);

  const agendar = useCallback(() => {
    window.clearTimeout(relogio.current);
    relogio.current = window.setTimeout(() => {
      if (!pausado.current) setVisivel(false);
    }, DURACAO);
  }, []);

  useEffect(() => {
    if (!aviso) return;
    setTexto(aviso);
    setVisivel(true);
    agendar();
  }, [aviso, agendar]);

  useEffect(() => () => window.clearTimeout(relogio.current), []);

  // Com a sacola aberta, o aviso não tem por que ficar.
  useEffect(() => {
    if (aberta) setVisivel(false);
  }, [aberta]);

  const pausar = () => {
    pausado.current = true;
    window.clearTimeout(relogio.current);
  };
  const retomar = () => {
    pausado.current = false;
    agendar();
  };

  const mostrar = visivel && !aberta;

  return (
    <>
      <p className="so-leitor" role="status" aria-live="polite">
        {aviso}
      </p>
      <div
        className={mostrar ? "avi avi--visivel" : "avi"}
        inert={!mostrar}
        onMouseEnter={pausar}
        onMouseLeave={retomar}
        onFocus={pausar}
        onBlur={retomar}
        onKeyDown={(e) => {
          if (e.key === "Escape") setVisivel(false);
        }}
      >
        <div className="avi-cartao">
          <span className="avi-icone" aria-hidden="true">
            <IconeCerto />
          </span>
          <p className="avi-texto" aria-hidden="true">
            {texto}
          </p>
          <div className="avi-acoes">
            {quantidade > 0 && (
              <button
                type="button"
                className="botao botao--giz avi-botao"
                onClick={() => {
                  setVisivel(false);
                  abrir();
                }}
              >
                Ver sacola
              </button>
            )}
            <button type="button" className="avi-fechar" aria-label="Fechar aviso" onClick={() => setVisivel(false)}>
              <IconeFechar />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
