import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import "./MenuFiltro.css";

export interface OpcaoMenu {
  id: string;
  rotulo: string;
  /** Texto extra à direita (ex.: quantas peças), também lido pelo leitor de tela. */
  extra?: string;
}

interface Props {
  /** Texto do botão (ex.: "Tudo", "Preço"). */
  rotulo: string;
  /** Começo do texto do botão (ex.: "Categoria: "), que some da tela nas larguras muito estreitas e fica para o leitor de tela. */
  prefixo?: string;
  /** Nome do grupo de opções para o leitor de tela. */
  nomeGrupo: string;
  opcoes: OpcaoMenu[];
  escolhido: string;
  onEscolher: (id: string) => void;
  /** Botão realçado quando há filtro diferente do padrão. */
  ativo?: boolean;
  alinhar?: "inicio" | "fim";
  className?: string;
}

/** Botão em cápsula que abre uma lista curta de opções. Esc ou clique fora fecham; o foco volta ao botão. */
export function MenuFiltro({ rotulo, prefixo, nomeGrupo, opcoes, escolhido, onEscolher, ativo, alinhar = "fim", className }: Props) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const idPainel = useId();

  useEffect(() => {
    if (!aberto) return;
    // Foco na opção escolhida ao abrir.
    const atual = painel.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ?? painel.current?.querySelector("button");
    atual?.focus();
    const fora = (e: PointerEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberto]);

  function fechar(devolverFoco: boolean) {
    setAberto(false);
    if (devolverFoco) botao.current?.focus();
  }

  function teclas(e: KeyboardEvent) {
    if (e.key === "Escape" && aberto) {
      e.stopPropagation();
      fechar(true);
      return;
    }
    if (!aberto || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    const lista = [...(painel.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const i = lista.indexOf(document.activeElement as HTMLButtonElement);
    const prox = e.key === "ArrowDown" ? (i + 1) % lista.length : (i - 1 + lista.length) % lista.length;
    lista[prox]?.focus();
    e.preventDefault();
  }

  return (
    <div ref={raiz} className={`vt-menu ${className ?? ""}`} onKeyDown={teclas}>
      <button
        ref={botao}
        type="button"
        className="vt-menu-botao"
        data-ativo={ativo ? "" : undefined}
        aria-expanded={aberto}
        aria-controls={idPainel}
        onClick={() => setAberto((a) => !a)}
      >
        <span className="vt-menu-rotulo">
          {prefixo && <span className="vt-menu-prefixo">{prefixo}</span>}
          {rotulo}
        </span>
        <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" className="vt-menu-seta">
          <path d="M3.5 6 8 10.5 12.5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div ref={painel} id={idPainel} className="vt-menu-painel" data-alinhar={alinhar} role="group" aria-label={nomeGrupo} hidden={!aberto}>
        {opcoes.map((o) => {
          const sel = o.id === escolhido;
          return (
            <button
              key={o.id}
              type="button"
              className="vt-menu-opcao"
              aria-pressed={sel}
              onClick={() => {
                onEscolher(o.id);
                fechar(true);
              }}
            >
              <span className="vt-menu-marca" aria-hidden="true">
                {sel && (
                  <svg viewBox="0 0 16 16" width="16" height="16">
                    <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className="vt-menu-texto">{o.rotulo}</span>
              {o.extra && <span className="vt-menu-extra numeros">{o.extra}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
