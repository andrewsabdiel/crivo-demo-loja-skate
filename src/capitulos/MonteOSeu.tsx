import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { item } from "../dados/catalogo.ts";
import { rolarAte } from "../rolagem.ts";
import { useSacola } from "../casca/SacolaContexto.tsx";
import { formatarLargura, formatarReais } from "../logica/dinheiro.ts";
import {
  PASSOS,
  avisoMontagemAdicionada,
  etiquetaCaixa,
  itemDoPasso,
  largurasDoShape,
  linhaDaMontagem,
  montagemPadrao,
  mudarLargura,
  nomeCurtoShape,
  parcelamento,
  totalAte,
  totalMontagem,
  type Montagem,
  type Passo,
} from "../logica/montador.ts";
import { sacola, totalCentavos, type AcaoSacola, type LinhaSacola } from "../logica/sacola.ts";
import { ETAPAS } from "../montagem/etapas.ts";
import { EVENTO_PEDIDO_FECHADO } from "../casca/reiniciar.ts";
import { Icone } from "./drop/icones.tsx";
import { querMenosMovimento } from "./drop/movimento.ts";
import { ouvirPedido, pedidoAtual } from "./escolha.ts";
import { CaixaMontada } from "./monte/CaixaMontada.tsx";
import { ImagemEtapa } from "./monte/ImagemEtapa.tsx";
import { OpcoesPasso } from "./monte/OpcoesPasso.tsx";
import { TotalRolante } from "./monte/TotalRolante.tsx";
import "./MonteOSeu.css";

// "Monte o seu" (escopo §5 e §9): 5 passos com a imagem renderizada da etapa, opções do passo ativo,
// "Sua montagem" com o total rolando, aviso do truck em linha e a caixa com a etiqueta no fim.

/** Etapa da montagem (montagem/etapas.ts) mostrada em cada passo: shape 0, lixa 1, trucks 2, rodas 3, rolamentos 4; pronto 5. */
const ETAPA_DO_PASSO: Record<Passo, number> = { shape: 0, lixa: 1, truck: 2, roda: 3, rolamento: 4 };
const ETAPA_PRONTO = 5;

function nomeNaMontagem(m: Montagem, p: Passo): string {
  const nome = item(itemDoPasso(m, p)).nome;
  if (p === "shape") return `${nome} · ${formatarLargura(m.largura)}`;
  if (p === "truck") return `${nome} · ${m.truckMm} mm`;
  return nome;
}

function proximaMontagem(linhas: LinhaSacola[]): number {
  const usados = linhas.map((l) => /^montagem:(\d+)$/.exec(l.chave)?.[1]).filter(Boolean).map(Number);
  return usados.length ? Math.max(...usados) + 1 : 1;
}

export function MonteOSeu() {
  const { estado, enviar, avisar, abrir } = useSacola();
  const [m, setM] = useState<Montagem>(() => montagemPadrao());
  const [indice, setIndice] = useState(0);
  const [manter, setManter] = useState(false);
  const [feito, setFeito] = useState(false);
  const [revendo, setRevendo] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const passoTxtRef = useRef<HTMLParagraphElement>(null);
  const principalRef = useRef<HTMLButtonElement>(null);
  const verSacolaRef = useRef<HTMLButtonElement>(null);

  // Pedido vindo de "Montar com este shape" (Drop, Shape): entra com a estampa e a largura escolhidas, no passo Shape.
  const pedido = useSyncExternalStore(ouvirPedido, pedidoAtual, () => null);
  const [pedidoAplicado, setPedidoAplicado] = useState(0);
  if (pedido && pedido.n !== pedidoAplicado) {
    setPedidoAplicado(pedido.n);
    let novo = montagemPadrao(pedido.shapeId);
    if (pedido.largura && largurasDoShape(pedido.shapeId).includes(pedido.largura)) novo = mudarLargura(novo, pedido.largura);
    setM(novo);
    setIndice(0);
    setFeito(false);
    setManter(false);
    setRevendo(false);
    setAnuncio(`${item(novo.shapeId).nome} ${novo.largura} escolhido. Passo 1 de ${PASSOS.length}, Shape.`);
  }

  // Pedido fechado: a montagem pronta saiu da sacola, então o capítulo volta ao começo. Uma montagem no meio fica.
  const pronta = feito || revendo;
  useEffect(() => {
    if (!pronta) return;
    const recomecar = () => {
      setM(montagemPadrao());
      setIndice(0);
      setFeito(false);
      setManter(false);
      setRevendo(false);
      setAnuncio("");
    };
    window.addEventListener(EVENTO_PEDIDO_FECHADO, recomecar);
    return () => window.removeEventListener(EVENTO_PEDIDO_FECHADO, recomecar);
  }, [pronta]);

  const passo = PASSOS[indice];
  const ultimo = indice === PASSOS.length - 1;
  const total = feito ? totalMontagem(m) : totalAte(m, passo.id);
  const parcelas = parcelamento(total);
  const etapa = feito || revendo ? ETAPA_PRONTO : ETAPA_DO_PASSO[passo.id];
  const textoPasso = feito ? "Montagem pronta" : `Passo ${indice + 1} de ${PASSOS.length} · ${passo.titulo}`;
  const legendaEtapa =
    ETAPAS[etapa].id === "trucks"
      ? `Oito parafusos de base prendem os dois trucks. ${m.truckMm}\u00a0mm para um shape de ${formatarLargura(m.largura)}.`
      : ETAPAS[etapa].id === "rodas"
        ? `${m.rodaTamanho.replace(/ (\d+A)$/, " e dureza $1")}: ${m.rodaTamanho.startsWith("54") ? "para pista, bowl e concreto áspero." : "rápidas no liso, firmes no corrimão."}`
        : ETAPAS[etapa].linha;

  function mudar(novo: Montagem) {
    if (novo.largura !== m.largura || novo.truckMm !== m.truckMm) setManter(false);
    setM(novo);
    setRevendo(false);
  }

  function irPara(k: number) {
    if (k < 0 || k >= PASSOS.length) return;
    setIndice(k);
    setRevendo(false);
    setAnuncio(`Passo ${k + 1} de ${PASSOS.length}, ${PASSOS[k].titulo}. Total até aqui: ${formatarReais(totalAte(m, PASSOS[k].id))}.`);
    // No celular, o botão da barra fica embaixo: traz o começo do passo de volta para a tela.
    const alvo = passoTxtRef.current;
    if (alvo && alvo.getBoundingClientRect().top < 0) {
      rolarAte(alvo, { imediato: querMenosMovimento(), duracao: 0.7 });
    }
  }

  function porNaSacola() {
    const acao: AcaoSacola = { tipo: "adicionar", linha: linhaDaMontagem(m, proximaMontagem(estado.linhas)) };
    const totalDepois = totalCentavos(sacola(estado, acao));
    enviar(acao);
    avisar(avisoMontagemAdicionada(m, totalDepois));
    setFeito(true);
    setRevendo(false);
    requestAnimationFrame(() => verSacolaRef.current?.focus({ preventScroll: true }));
  }

  function avancar() {
    if (ultimo) porNaSacola();
    else irPara(indice + 1);
  }

  function montarOutro() {
    setM(montagemPadrao());
    setIndice(0);
    setFeito(false);
    setManter(false);
    setRevendo(false);
    setAnuncio(`Nova montagem. Passo 1 de ${PASSOS.length}, Shape.`);
    requestAnimationFrame(() => passoTxtRef.current?.focus());
  }

  function verDeNovo() {
    setFeito(false);
    setRevendo(true);
    // O botão principal da lateral some no celular (lá ele fica na barra): o foco vai para o texto do passo.
    requestAnimationFrame(() => {
      // o foco vai para o texto do passo: o botão principal agora poria uma segunda montagem igual na sacola
      passoTxtRef.current?.focus({ preventScroll: true });
    });
  }

  const textoPrincipal = ultimo
    ? revendo
      ? "Pôr outra igual na sacola"
      : "Pôr a montagem na sacola"
    : `Próximo passo: ${PASSOS[indice + 1].titulo}`;
  const confirmacao = `Montagem ${nomeCurtoShape(m.shapeId)} ${formatarLargura(m.largura)} adicionada à sacola.`;

  return (
    <section id="monte" className="capitulo monte" aria-labelledby="monte-titulo">
      <div className="miolo monte-grade">
        <header className="monte-cabeca">
          <h2 id="monte-titulo" className="monte-titulo" tabIndex={-1} data-foco-capitulo="">
            Monte o seu em {PASSOS.length} passos
          </h2>
          <p ref={passoTxtRef} className="monte-passo-txt" tabIndex={-1}>
            {textoPasso}
          </p>
        </header>

        <div className="monte-visual">
          {feito ? <CaixaMontada etiqueta={etiquetaCaixa(m)} /> : <ImagemEtapa indice={etapa} />}
          <p className="monte-legenda">
            <strong>{ETAPAS[etapa].titulo}.</strong> {legendaEtapa}
          </p>
        </div>

        <div className="monte-escolha">
          <ol className="monte-passos" aria-label="Passos da montagem">
            {PASSOS.map((p, k) => {
              const atual = !feito && k === indice;
              const pronto = feito || k < indice;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="monte-passo"
                    data-atual={atual || undefined}
                    data-pronto={pronto || undefined}
                    aria-current={atual ? "step" : undefined}
                    onClick={() => {
                      setFeito(false);
                      irPara(k);
                    }}
                  >
                    <span className="monte-passo-marca" aria-hidden="true">
                      {pronto && <Icone nome="check" tamanho={16} traco={2.6} />}
                    </span>
                    <span className="monte-passo-texto">
                      <strong>{p.titulo}</strong>
                      <span className="monte-passo-escolha">
                        {pronto ? nomeNaMontagem(m, p.id) : atual ? "escolhendo agora" : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {!feito && (
            <div className="monte-opcoes-area" key={passo.id}>
              <OpcoesPasso passo={passo.id} m={m} aoMudar={mudar} manter={manter} aoManter={() => setManter(true)} />
            </div>
          )}
        </div>

        <aside className="monte-resumo" aria-labelledby="monte-resumo-titulo">
          <h3 id="monte-resumo-titulo" className="display monte-resumo-titulo">
            Sua montagem
          </h3>
          <ul className="monte-linhas">
            {PASSOS.map((p, k) => {
              const escolhido = feito || revendo || k <= indice;
              return (
                <li key={p.id} className="monte-linha" data-escolhido={escolhido || undefined}>
                  <span>{escolhido ? nomeNaMontagem(m, p.id) : p.titulo}</span>
                  <span className="monte-linha-preco">{escolhido ? formatarReais(item(itemDoPasso(m, p.id)).precoCentavos) : "a escolher"}</span>
                </li>
              );
            })}
          </ul>
          <div className="monte-total">
            <span className="monte-total-rotulo">Total</span>
            <TotalRolante centavos={total} className="monte-total-valor" />
          </div>
          {parcelas && <p className="monte-parcelas">{parcelas}</p>}
          <p className="monte-incluso">Montagem e aplicação da lixa por nossa conta.</p>

          {!feito ? (
            <div className="monte-acoes">
              <button ref={principalRef} type="button" className="botao monte-botao-compra monte-so-largo" onClick={avancar}>
                {textoPrincipal}
              </button>
              {indice > 0 && (
                <button
                  type="button"
                  className="monte-link"
                  onClick={() => {
                    const k = indice - 1;
                    irPara(k);
                    // no primeiro passo este botão some: o foco vai para o texto do passo, não para o começo da página
                    if (k === 0) requestAnimationFrame(() => passoTxtRef.current?.focus({ preventScroll: true }));
                  }}
                >
                  Passo anterior
                </button>
              )}
            </div>
          ) : (
            <div className="monte-feito">
              <p className="monte-feito-texto">
                <Icone nome="check" tamanho={22} />
                <span>{confirmacao}</span>
              </p>
              <div className="monte-feito-acoes">
                <button ref={verSacolaRef} type="button" className="botao" onClick={abrir}>
                  Ver sacola
                </button>
                <button type="button" className="botao botao--contorno" onClick={montarOutro}>
                  Montar outro
                </button>
                <button type="button" className="botao botao--contorno" onClick={verDeNovo}>
                  Ver de novo
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Celular: barra de vidro fixa com o total e o próximo passo (só enquanto o capítulo está na tela). */}
      <div className="monte-barra">
        <div className="monte-barra-vidro">
          <p className="monte-barra-total">
            <span>Sua montagem</span>
            <TotalRolante centavos={total} className="monte-barra-valor" />
          </p>
          {feito ? (
            <button type="button" className="botao monte-botao-compra" onClick={abrir}>
              Ver sacola
            </button>
          ) : (
            <button type="button" className="botao monte-botao-compra" onClick={avancar}>
              {ultimo ? (revendo ? "Pôr outra igual" : "Pôr na sacola") : "Próximo passo"}
            </button>
          )}
        </div>
      </div>

      <p className="so-leitor" aria-live="polite">
        {anuncio}
      </p>
    </section>
  );
}
