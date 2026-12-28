import { useId, useState, type MouseEvent } from "react";
import { catalogo, item } from "../dados/catalogo.ts";
import type { Largura } from "../dados/tipos.ts";
import { formatarLargura, formatarReais } from "../logica/dinheiro.ts";
import { useSacola } from "../casca/SacolaContexto.tsx";
import { parcelamento } from "../logica/montador.ts";
import { avisoLimite, noLimite } from "../logica/sacola.ts";
import { MontagemRolada } from "../montagem/MontagemRolada.tsx";
import { SeletorLargura } from "./drop/SeletorLargura.tsx";
import { montarComShape } from "./escolha.ts";
import "./Shape.css";

// Capítulo Shape (escopo §4 e §9): a montagem guiada pela rolagem e, junto, a compra do Shape Kickflip.
// Computador: etapas | skate | caixa de compra, no mesmo palco preso. Celular: barra de vidro com larguras,
// preço e botão no pé do palco; nome, ajuda de largura e "Monte o seu" logo depois da montagem.

const ID_SHAPE = "shape-kickflip";
const AJUDA = 'Mais estreito vira mais rápido; mais largo dá mais apoio. Street e corrimão: 7.75" a 8.0". Pista e bowl: 8.25" a 8.5". Na dúvida, 8.0".';

function parcelas(centavos: number): string | null {
  // a mesma regra do resto da loja (logica/montador.ts), sem o "ou" do começo
  return parcelamento(centavos)?.replace(/^ou /, "") ?? null;
}

export function Shape() {
  const shape = item(ID_SHAPE);
  const [largura, setLargura] = useState<Largura>((shape.tamanhoPadrao ?? "8.0") as Largura);
  const [ajuda, setAjuda] = useState(false);
  const { estado, enviar, avisar } = useSacola();
  const idAjuda = useId();
  const idAjudaCel = useId();
  const preco = formatarReais(shape.precoCentavos);
  const parcela = parcelas(shape.precoCentavos);

  const adicionar = () => {
    if (noLimite(estado, shape.id, largura)) {
      avisar(avisoLimite(shape.nome));
      return;
    }
    enviar({ tipo: "adicionar", linha: { itemId: shape.id, nome: shape.nome, tamanho: largura, precoCentavos: shape.precoCentavos } });
    avisar(`${shape.nome} ${formatarLargura(largura)} adicionado à sacola.`);
  };
  const irMontar = (ev: MouseEvent<HTMLAnchorElement>) => {
    ev.preventDefault();
    montarComShape(shape.id, largura);
  };

  const botaoAjuda = (id: string) => (
    <button type="button" className="sh-qual" aria-expanded={ajuda} aria-controls={id} onClick={() => setAjuda((a) => !a)}>
      Qual largura?
    </button>
  );
  const textoAjuda = (id: string) => (
    <p id={id} className="sh-ajuda" hidden={!ajuda}>
      {AJUDA}
    </p>
  );
  const monte = (
    <a className="sh-monte vidro" href="#monte" onClick={irMontar}>
      <span className="sh-monte-texto">
        <strong className="display">Monte o seu em 5 passos</strong>
        <span>shape, lixa, trucks, rodas e rolamentos</span>
      </span>
      <span className="sh-monte-seta" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </a>
  );
  const descricao = (
    <p className="sh-desc">
      <strong>Estampa {shape.estampa}.</strong> {shape.linha}
    </p>
  );

  const compra = (
    <>
      {/* computador: caixa de compra na coluna da direita */}
      <div className="sh-caixa">
        <div className="sh-cabeca">
          <h3 className="sh-nome">{shape.nome}</h3>
          {descricao}
        </div>
        <p className="sh-preco">
          <span className="sh-valor numeros">{preco}</span>
          {parcela && <span className="sh-parcela">ou {parcela}</span>}
        </p>
        <div className="sh-largura">
          <SeletorLargura nome="shape-largura" shape={shape} valor={largura} aoMudar={setLargura} />
          {botaoAjuda(idAjuda)}
          {textoAjuda(idAjuda)}
        </div>
        <button type="button" className="botao sh-comprar display" onClick={adicionar}>
          Adicionar à sacola
        </button>
        {monte}
      </div>

      {/* celular e tablet: barra de vidro no pé do palco */}
      <div className="sh-barra vidro">
        <SeletorLargura nome="shape-largura-cel" shape={shape} valor={largura} aoMudar={setLargura} />
        <div className="sh-barra-linha">
          <p className="sh-barra-preco">
            <span className="sh-valor numeros">{preco}</span>
            {parcela && <span className="sh-parcela">em {catalogo.parcelamento.parcelas}x sem juros</span>}
          </p>
          <button type="button" className="botao" onClick={adicionar} aria-label={`Adicionar à sacola: ${shape.nome} ${formatarLargura(largura)}`}>
            Adicionar
          </button>
        </div>
      </div>
    </>
  );

  return (
    <section id="shape" className="capitulo sh" aria-labelledby="shape-titulo">
      <div className="miolo sh-intro">
        <h2 id="shape-titulo" className="sh-h2">
          O skate peça por peça
        </h2>
        <p className="sh-lead">Role a página e ele se monta, uma peça de cada vez. Toque numa etapa para ir direto a ela.</p>
      </div>

      <MontagemRolada lado={compra} rotulo="Montagem do skate" />

      {/* celular e tablet: o que não cabe na barra fica logo depois da montagem */}
      <div className="miolo sh-coda">
        <div className="sh-coda-cabeca">
          <h3 className="sh-nome">{shape.nome}</h3>
          {botaoAjuda(idAjudaCel)}
        </div>
        {textoAjuda(idAjudaCel)}
        {descricao}
        {monte}
      </div>
    </section>
  );
}
