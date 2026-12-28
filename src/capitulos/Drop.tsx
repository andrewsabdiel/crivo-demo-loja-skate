import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { catalogo, corDaPeca } from "../dados/catalogo.ts";
import type { CorPeca, Item, Largura } from "../dados/tipos.ts";
import { useSacola } from "../casca/SacolaContexto.tsx";
import { formatarReais } from "../logica/dinheiro.ts";
import { tamanhoInicial } from "../logica/filtros.ts";
import { parcelamento } from "../logica/montador.ts";
import { avisoLimite, noLimite, sacola, totalCentavos, type AcaoSacola } from "../logica/sacola.ts";
import { CapsulaEstampas } from "./drop/CapsulaEstampas.tsx";
import { ImagemShapeDrop } from "./drop/ImagemShapeDrop.tsx";
import { SeletorLargura, situacaoLargura } from "./drop/SeletorLargura.tsx";
import { Icone } from "./drop/icones.tsx";
import { useMenosMovimento } from "./drop/movimento.ts";
import { montarComShape } from "./escolha.ts";
import "./Drop.css";

// Drop (escopo §4 e §9): as 4 estampas do drop, troca só manual (decisão 7): setas, pontos, arrastar e teclado.
// A luz do refletor muda para a cor da peça. Sem 3D em tempo real: a imagem do shape é provisória (ImagemShapeDrop).

const SHAPES: Item[] = catalogo.itens.filter((i) => i.noDrop);

/** Legenda curta de cada estampa (texto da prévia aprovada). */
const LEGENDA: Record<string, string> = {
  "shape-kickflip": "Listras de faixa de pedestre em serigrafia.",
  "shape-heelflip": "O piso hidráulico da calçada antiga.",
  "shape-pop-shove-it": "A grade de ferro da casa da esquina.",
  "shape-tre-flip": "Edição do drop, numerada na lateral.",
};

const DICA_LARGURA = 'Street e corrimão: 7.75" a 8.0". Pista e bowl: 8.25" a 8.5". Na dúvida, 8.0".';

/** Quanto arrastar (px) para trocar de estampa. */
const LIMIAR_ARRASTO = 56;

const nomeCurto = (it: Item) => it.nome.replace(/^Shape\s+/, "");
const corDe = (it: Item): CorPeca => corDaPeca[it.id] ?? "limao";

function larguraValida(it: Item, l: Largura | undefined): Largura {
  if (l && situacaoLargura(it, l) === "ok") return l;
  return (tamanhoInicial(it) ?? it.tamanhos?.[0] ?? "8.0") as Largura;
}

export function Drop() {
  const { estado, enviar, avisar } = useSacola();
  const [indice, setIndice] = useState(0);
  const [saindo, setSaindo] = useState<{ indice: number; direcao: 1 | -1 } | null>(null);
  const [direcao, setDirecao] = useState<1 | -1>(1);
  const [largura, setLargura] = useState<Largura | undefined>(undefined);
  const [anuncio, setAnuncio] = useState("");
  const arrasto = useRef<{ id: number; x0: number; dx: number } | null>(null);
  const idPalco = useId();
  const menosMovimento = useMenosMovimento();

  const shape = SHAPES[indice];
  const cor = corDe(shape);
  const larguraAtual = larguraValida(shape, largura);
  const preco = formatarReais(shape.precoCentavos);
  const parcelas = parcelamento(shape.precoCentavos);

  function trocar(k: number, dir?: 1 | -1) {
    const total = SHAPES.length;
    const destino = (k + total) % total;
    if (destino === indice) return;
    const d = dir ?? (destino > indice ? 1 : -1);
    setSaindo({ indice, direcao: d });
    setDirecao(d);
    setIndice(destino);
    const novo = SHAPES[destino];
    setAnuncio(`Estampa ${destino + 1} de ${total}: ${nomeCurto(novo)}, estampa ${novo.estampa}. ${formatarReais(novo.precoCentavos)}.`);
  }

  function aoTeclar(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      trocar(indice + 1, 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      trocar(indice - 1, -1);
    }
  }

  // Arrastar ou deslizar para o lado troca de estampa; o shape acompanha o dedo e volta se não passar do limiar.
  function aoApertar(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    arrasto.current = { id: e.pointerId, x0: e.clientX, dx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.arrastando = "";
  }
  function aoMover(e: PointerEvent<HTMLDivElement>) {
    const a = arrasto.current;
    if (!a || a.id !== e.pointerId) return;
    a.dx = e.clientX - a.x0;
    e.currentTarget.style.setProperty("--drop-arrasto", String(Math.max(-160, Math.min(160, a.dx))));
  }
  function aoSoltar(e: PointerEvent<HTMLDivElement>) {
    const a = arrasto.current;
    if (!a || a.id !== e.pointerId) return;
    arrasto.current = null;
    delete e.currentTarget.dataset.arrastando;
    e.currentTarget.style.setProperty("--drop-arrasto", "0");
    if (a.dx <= -LIMIAR_ARRASTO) trocar(indice + 1, 1);
    else if (a.dx >= LIMIAR_ARRASTO) trocar(indice - 1, -1);
  }

  function adicionar() {
    if (noLimite(estado, shape.id, larguraAtual)) {
      avisar(avisoLimite(shape.nome));
      return;
    }
    const acao: AcaoSacola = {
      tipo: "adicionar",
      linha: { itemId: shape.id, nome: shape.nome, tamanho: larguraAtual, precoCentavos: shape.precoCentavos },
    };
    const totalDepois = totalCentavos(sacola(estado, acao));
    enviar(acao);
    avisar(`${shape.nome} ${larguraAtual} adicionado à sacola. Total da sacola: ${formatarReais(totalDepois)}.`);
  }

  const montar = () => montarComShape(shape.id, larguraAtual);
  const estiloLuz = { "--drop-luz": `var(--peca-${cor})` } as CSSProperties;

  return (
    <section id="drop" className="capitulo drop no-escuro" aria-label="Drop" style={estiloLuz}>
      <div className="miolo drop-grade">
        <div className="drop-texto">
          <p className="drop-sobretitulo">Drop de verão · {SHAPES.length} estampas</p>
          <h2 className="display drop-nome">
            <span key={shape.id} className="drop-troca">
              {nomeCurto(shape)}
            </span>
          </h2>
          <p className="drop-legenda">
            <strong>Estampa {shape.estampa}.</strong> {LEGENDA[shape.id] ?? shape.linha}
          </p>
          <p className="drop-preco-linha">
            <span className="drop-preco">{preco}</span>
            {parcelas && <span className="drop-parcelas">{parcelas}</span>}
          </p>
        </div>

        <div className="drop-carrossel" role="group" aria-roledescription="carrossel" aria-label="Estampas do drop" onKeyDown={aoTeclar}>
          <div
            id={idPalco}
            className="drop-palco"
            role="img"
            aria-label={`${shape.nome}, estampa ${shape.estampa}, visto de baixo. Use as setas do teclado ou arraste para trocar de estampa.`}
            tabIndex={0}
            onPointerDown={aoApertar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
          >
            <div className="drop-luz" aria-hidden="true">
              <span className="drop-lampada" />
              <span className="drop-facho" />
              <span className="drop-halo" />
              <span className="drop-poca" />
              <span className="drop-sombra" />
            </div>
            {!menosMovimento && saindo && saindo.indice !== indice && (
              <div
                key={`sai-${SHAPES[saindo.indice].id}`}
                className="drop-peca drop-peca--sai"
                style={{ "--drop-dir": saindo.direcao } as CSSProperties}
                onAnimationEnd={() => setSaindo(null)}
                aria-hidden="true"
              >
                <div className="drop-giro">
                  <ImagemShapeDrop id={SHAPES[saindo.indice].id} cor={`var(--peca-${corDe(SHAPES[saindo.indice])})`} />
                </div>
              </div>
            )}
            <div
              key={shape.id}
              className="drop-peca drop-peca--entra"
              style={{ "--drop-dir": direcao } as CSSProperties}
              aria-hidden="true"
            >
              <div className="drop-giro">
                <ImagemShapeDrop id={shape.id} cor={`var(--peca-${cor})`} />
              </div>
            </div>
          </div>
          <p className="drop-dica" aria-hidden="true">
            <Icone nome="arrastar" tamanho={16} />
            <span className="drop-dica-pc">Arraste para trocar de estampa</span>
            <span className="drop-dica-cel">Deslize para trocar de estampa</span>
          </p>
          <CapsulaEstampas itens={SHAPES} indice={indice} aoEscolher={(k) => trocar(k)} idControlado={idPalco} />
          <p className="so-leitor" aria-live="polite">
            {anuncio}
          </p>
        </div>

        <div className="drop-compra">
          <SeletorLargura nome="drop-largura" shape={shape} valor={larguraAtual} aoMudar={setLargura} legenda="Largura" dica={DICA_LARGURA} />
          <div className="drop-acoes">
            <button type="button" className="botao botao--giz drop-botao-compra drop-so-largo" onClick={montar}>
              Montar com este shape
            </button>
            <button type="button" className="drop-link" onClick={adicionar}>
              Adicionar à sacola
            </button>
          </div>
        </div>
      </div>

      {/* Celular: barra de vidro fixa com o preço e a ação principal (só enquanto o Drop está na tela). */}
      <div className="drop-barra">
        <div className="drop-barra-vidro">
          <p className="drop-barra-preco">
            <span className="drop-preco">{preco}</span>
            {parcelas && <span className="drop-parcelas">em {catalogo.parcelamento.parcelas}x sem juros</span>}
          </p>
          <button type="button" className="botao botao--giz drop-botao-compra" onClick={montar}>
            Montar com este shape
          </button>
        </div>
      </div>
    </section>
  );
}
