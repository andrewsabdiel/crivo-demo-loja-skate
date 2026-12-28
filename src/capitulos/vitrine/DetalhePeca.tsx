import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as EventoPonteiro } from "react";
import type { Item } from "../../dados/tipos.ts";
import { ImagemPeca } from "../../casca/ImagemPeca.tsx";
import { useSacola } from "../../casca/SacolaContexto.tsx";
import { formatarReais } from "../../logica/dinheiro.ts";
import { esgotado, tamanhoInicial } from "../../logica/filtros.ts";
import { avisoLimite, noLimite } from "../../logica/sacola.ts";
import { parcelamento } from "../../logica/montador.ts";
import { falaTamanho, legendaTamanhos, rotuloTamanho, textoAdicionado } from "./textos.ts";
import "./DetalhePeca.css";

interface Props {
  /** Peça aberta; null fecha a folha. */
  item: Item | null;
  /** Botão que abriu a folha: o foco volta para ele. */
  origem: HTMLElement | null;
  onFechar: () => void;
}

const SAIDA_MS = 280;
const reduzido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const celular = () => window.matchMedia("(max-width: 759px)").matches;

/**
 * Detalhe da peça num <dialog> modal: foco preso pelo navegador, Esc fecha, foco volta ao ladrilho.
 * Computador: folha centrada de até 880 x 640. Celular: folha de baixo que fecha por botão, Esc ou arrastando.
 */
export function DetalhePeca({ item, origem, onFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mostrado, setMostrado] = useState<Item | null>(item);
  const saida = useRef<number | undefined>(undefined);
  const arrasto = useRef<{ y: number; t: number; dy: number } | null>(null);
  const { avisar } = useSacola();
  // Aviso de "foi para a sacola" guardado até a folha fechar: com ela aberta a página está inerte
  // e a região viva não é lida.
  const avisoPendente = useRef<string | null>(null);
  // Cada abertura começa do zero (sem o erro nem o tamanho da vez anterior).
  const [abertura, setAbertura] = useState(0);

  // Guarda a última peça para a folha não esvaziar durante a saída.
  useEffect(() => {
    if (item) setMostrado(item);
  }, [item]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (item && !d.open) {
      window.clearTimeout(saida.current);
      d.removeAttribute("data-fechando");
      d.style.transform = "";
      d.showModal();
      setAbertura((n) => n + 1);
    }
  }, [item]);

  const fechar = useCallback(() => {
    const d = ref.current;
    if (!d || !d.open || d.hasAttribute("data-fechando")) return;
    d.style.transition = "";
    d.style.transform = "";
    d.setAttribute("data-fechando", "");
    saida.current = window.setTimeout(() => d.close(), reduzido() ? 150 : SAIDA_MS);
  }, []);

  // Fechou de verdade (por fechar(), por Esc sem animação ou pelo navegador): avisa e devolve o foco.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const aoFechar = () => {
      window.clearTimeout(saida.current);
      d.removeAttribute("data-fechando");
      d.style.transform = "";
      onFechar();
      if (origem?.isConnected) origem.focus();
      if (avisoPendente.current) {
        avisar(avisoPendente.current);
        avisoPendente.current = null;
      }
    };
    const aoCancelar = (e: Event) => {
      e.preventDefault();
      fechar();
    };
    d.addEventListener("close", aoFechar);
    d.addEventListener("cancel", aoCancelar);
    return () => {
      d.removeEventListener("close", aoFechar);
      d.removeEventListener("cancel", aoCancelar);
    };
  }, [fechar, onFechar, origem, avisar]);

  useEffect(() => () => window.clearTimeout(saida.current), []);

  // Arrastar para baixo fecha (só na folha do celular).
  function comecaArrasto(e: EventoPonteiro<HTMLElement>) {
    if (!celular() || e.button !== 0) return;
    arrasto.current = { y: e.clientY, t: performance.now(), dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (ref.current) ref.current.style.transition = "none";
  }
  function moveArrasto(e: EventoPonteiro<HTMLElement>) {
    const a = arrasto.current;
    if (!a || !ref.current) return;
    a.dy = Math.max(0, e.clientY - a.y);
    ref.current.style.transform = `translateY(${a.dy}px)`;
  }
  function soltaArrasto() {
    const a = arrasto.current;
    arrasto.current = null;
    const d = ref.current;
    if (!a || !d) return;
    const velocidade = a.dy / Math.max(1, performance.now() - a.t);
    if (a.dy > 120 || (a.dy > 40 && velocidade > 0.5)) {
      fechar();
    } else {
      d.style.transition = "";
      d.style.transform = "";
    }
  }
  const alca = { onPointerDown: comecaArrasto, onPointerMove: moveArrasto, onPointerUp: soltaArrasto, onPointerCancel: soltaArrasto };

  return (
    <dialog
      ref={ref}
      className="vt-det"
      aria-labelledby="vt-det-titulo"
      onClick={(e) => {
        // Clique no véu (fora da folha) fecha.
        if (e.target === e.currentTarget) fechar();
      }}
    >
      {mostrado && (
        <Conteudo
          key={`${mostrado.id}-${abertura}`}
          item={mostrado}
          fechar={fechar}
          alca={alca}
          avisarDepois={(texto) => {
            avisoPendente.current = texto;
          }}
        />
      )}
    </dialog>
  );
}

interface PropsConteudo {
  item: Item;
  fechar: () => void;
  alca: Record<string, (e: EventoPonteiro<HTMLElement>) => void>;
  avisarDepois: (texto: string) => void;
}

function Conteudo({ item, fechar, alca, avisarDepois }: PropsConteudo) {
  const { estado, enviar } = useSacola();
  const tamanhos = item.tamanhos ?? [];
  const escolhe = tamanhos.length > 1;
  const [tamanho, setTamanho] = useState<string | undefined>(escolhe ? tamanhoInicial(item) : tamanhos[0]);
  const [erro, setErro] = useState(false);
  const [tocouEsgotado, setTocouEsgotado] = useState<string | null>(null);
  const idAviso = useId();
  const parcela = parcelamento(item.precoCentavos);
  const tudoEsgotado = tamanhos.length > 0 && tamanhos.every((t) => esgotado(item, t));

  function escolher(t: string) {
    if (esgotado(item, t)) {
      setTocouEsgotado(t);
      setErro(false);
      return;
    }
    setTamanho(t);
    setErro(false);
    setTocouEsgotado(null);
  }

  function adicionar() {
    if (tudoEsgotado) return;
    if (tamanhos.length > 0 && !tamanho) {
      setErro(true);
      setTocouEsgotado(null);
      return;
    }
    if (noLimite(estado, item.id, tamanho)) {
      avisarDepois(avisoLimite(item.nome));
      fechar();
      return;
    }
    enviar({ tipo: "adicionar", linha: { itemId: item.id, nome: item.nome, tamanho, precoCentavos: item.precoCentavos } });
    avisarDepois(textoAdicionado(item, tamanho));
    fechar();
  }

  const aviso = tocouEsgotado ? (item.avisoEsgotado ?? "Esgotado nesta medida.") : erro ? "Escolha um tamanho para continuar." : "";

  return (
    <div className="vt-det-folha">
      <div className="vt-det-alca" aria-hidden="true" {...alca}>
        <span />
      </div>
      <div className="vt-det-imagem" {...alca}>
        <ImagemPeca id={item.id} className="vt-det-foto" tamanhos="(min-width: 760px) 420px, 100vw" style={{ aspectRatio: "auto" }} />
      </div>

      <div className="vt-det-info">
        <div className="vt-det-topo">
          <h2 id="vt-det-titulo" className="vt-det-nome display">
            {item.nome}
          </h2>
          <button type="button" className="vt-det-x" aria-label="Voltar à prateleira" onClick={fechar}>
            <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
              <path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <p className="vt-det-preco">
          <span className="vt-det-valor display numeros">{formatarReais(item.precoCentavos)}</span>
          {parcela && <span className="vt-det-parcela">{parcela}</span>}
        </p>

        <p className="vt-det-linha">{item.linha}</p>

        {item.specs && item.specs.length > 0 && (
          <ul className="vt-det-specs">
            {item.specs.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        )}

        {tamanhos.length === 1 && (
          <p className="vt-det-unico">
            <span>{tamanhos[0] === "Único" ? "Tamanho" : legendaTamanhos(item)}</span> {rotuloTamanho(item, tamanhos[0])}
          </p>
        )}

        {tamanhos.length > 1 && (
          <fieldset className="vt-det-tamanhos" aria-describedby={aviso ? idAviso : undefined}>
            <legend>{legendaTamanhos(item)}</legend>
            <div className="vt-det-opcoes" style={{ gridTemplateColumns: `repeat(${Math.min(tamanhos.length, 4)}, minmax(0, 1fr))` }}>
              {tamanhos.map((t) => {
                const esg = esgotado(item, t);
                return (
                  <button
                    key={t}
                    type="button"
                    className="vt-det-opcao"
                    aria-pressed={t === tamanho}
                    aria-disabled={esg || undefined}
                    aria-label={`${falaTamanho(item, t)}${esg ? ", esgotado" : ""}`}
                    data-esgotado={esg ? "" : undefined}
                    onClick={() => escolher(t)}
                  >
                    {rotuloTamanho(item, t)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <p id={idAviso} className="vt-det-aviso" aria-live="assertive">
          {aviso}
        </p>

        <div className="vt-det-acoes">
          <button type="button" className="botao vt-det-adicionar" onClick={adicionar} disabled={tudoEsgotado}>
            {tudoEsgotado ? "Esgotado" : "Adicionar à sacola"}
          </button>
          <button type="button" className="vt-det-voltar" onClick={fechar}>
            Voltar à prateleira
          </button>
        </div>
      </div>
    </div>
  );
}
