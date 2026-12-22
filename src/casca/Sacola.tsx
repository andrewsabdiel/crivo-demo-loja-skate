import { useEffect, useRef, useState } from "react";
import { useSacola } from "./SacolaContexto.tsx";
import { ImagemPeca } from "./ImagemPeca.tsx";
import { useDialogoAnimado } from "./dialogo.ts";
import { FechamentoPedido, type ModoEntrega } from "./FechamentoPedido.tsx";
import { descreverTamanho, ehMontagem, itemDoCatalogo } from "./descrever.ts";
import { IconeFechar, IconeMais, IconeMenos, IconeSacola } from "./Icones.tsx";
import { formatarReais } from "../logica/dinheiro.ts";
import { QUANTIDADE_MAXIMA, type LinhaSacola } from "../logica/sacola.ts";
import { movimentoReduzido } from "./movimento.ts";
import { irParaCapitulo } from "./menuCapitulos.ts";
import "./Sacola.css";

// Sacola em gaveta: <dialog> modal, 440 px pela direita no computador, folha de baixo até 92% no celular.
// Lista → fechar pedido (simulado) → fim da demonstração. Nada é cobrado nem enviado.

type Etapa = "lista" | "pedido" | "fim";

function Miniatura({ itemId }: { itemId: string }) {
  if (!itemDoCatalogo(itemId)) {
    return <span className="sac-miniatura sac-miniatura--vazia" aria-hidden="true" />;
  }
  return (
    <span className="sac-miniatura-moldura" aria-hidden="true">
      <ImagemPeca
        id={itemId}
        tamanhos="64px"
        className="sac-miniatura"
        style={{ aspectRatio: "1 / 1", width: 64, height: 64, borderRadius: "var(--raio-p)" }}
      />
    </span>
  );
}

function Linha({
  linha,
  aoMudar,
  aoRemover,
}: {
  linha: LinhaSacola;
  aoMudar: (q: number) => void;
  aoRemover: () => void;
}) {
  const tamanho = descreverTamanho(linha);
  const montagem = ehMontagem(linha);
  return (
    <li className="sac-linha">
      <Miniatura itemId={linha.itemId} />
      <div className="sac-linha-corpo">
        <div className="sac-linha-topo">
          <h3 className="sac-linha-nome">{linha.nome}</h3>
          <span className="sac-linha-preco">{formatarReais(linha.precoCentavos * linha.quantidade)}</span>
        </div>
        {(tamanho || linha.quantidade > 1) && (
          <p className="sac-linha-detalhe">
            {tamanho}
            {tamanho && linha.quantidade > 1 ? " · " : ""}
            {linha.quantidade > 1 && <span>{formatarReais(linha.precoCentavos)} cada</span>}
          </p>
        )}
        {montagem && linha.pecas && linha.pecas.length > 0 && (
          <p className="sac-linha-pecas">{linha.pecas.join(" · ")}</p>
        )}
        <div className="sac-linha-acoes">
          <div className="sac-quantidade" role="group" aria-label={`Quantidade de ${linha.nome}`}>
            <button
              type="button"
              className="sac-redondo"
              aria-label={`Diminuir quantidade de ${linha.nome}`}
              disabled={linha.quantidade <= 1}
              onClick={() => aoMudar(linha.quantidade - 1)}
            >
              <IconeMenos />
            </button>
            <span className="sac-qtd numeros">
              <span aria-hidden="true">{linha.quantidade}</span>
              <span className="so-leitor">{`${linha.quantidade} ${linha.quantidade === 1 ? "unidade" : "unidades"}`}</span>
            </span>
            <button
              type="button"
              className="sac-redondo"
              aria-label={`Aumentar quantidade de ${linha.nome}`}
              disabled={linha.quantidade >= QUANTIDADE_MAXIMA}
              onClick={() => aoMudar(linha.quantidade + 1)}
            >
              <IconeMais />
            </button>
          </div>
          <button type="button" className="sac-link" onClick={aoRemover} aria-label={`Remover ${linha.nome}`}>
            Remover
          </button>
        </div>
      </div>
    </li>
  );
}

export function Sacola() {
  const { estado, enviar, total, quantidade, aberta, fechar } = useSacola();
  const ref = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const desfazer = useRef<HTMLButtonElement>(null);
  const [etapa, setEtapa] = useState<Etapa>("lista");
  const [anuncio, setAnuncio] = useState("");
  const focarDesfazer = useRef(false);

  useDialogoAnimado(ref, aberta, fechar, () => document.getElementById("cab-sacola"));

  // Ao fechar, a próxima abertura começa pela lista.
  useEffect(() => {
    if (aberta) return;
    const t = window.setTimeout(() => {
      setEtapa("lista");
      setAnuncio("");
    }, movimentoReduzido() ? 170 : 300);
    return () => window.clearTimeout(t);
  }, [aberta]);

  // Troca de etapa: o foco vai para o título da etapa nova.
  const primeiraEtapa = useRef(true);
  useEffect(() => {
    if (primeiraEtapa.current) {
      primeiraEtapa.current = false;
      return;
    }
    if (aberta) titulo.current?.focus();
  }, [etapa]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (focarDesfazer.current && estado.removida) {
      focarDesfazer.current = false;
      desfazer.current?.focus();
    }
  }, [estado.removida]);

  const mudar = (linha: LinhaSacola, q: number) => {
    enviar({ tipo: "quantidade", chave: linha.chave, quantidade: q });
    setAnuncio(`${linha.nome}: ${q} ${q === 1 ? "unidade" : "unidades"}.`);
  };
  const remover = (linha: LinhaSacola) => {
    focarDesfazer.current = true;
    enviar({ tipo: "remover", chave: linha.chave });
    setAnuncio(`${linha.nome} saiu da sacola.`);
  };
  const voltarLinha = () => {
    const nome = estado.removida?.linha.nome;
    enviar({ tipo: "desfazer" });
    setAnuncio(nome ? `${nome} voltou para a sacola.` : "");
    titulo.current?.focus();
  };
  const confirmar = (_modo: ModoEntrega) => {
    setEtapa("fim");
    enviar({ tipo: "esvaziar" });
  };

  const temMontagem = estado.linhas.some((l) => ehMontagem(l) || itemDoCatalogo(l.itemId)?.tipo === "shape");
  const vazia = estado.linhas.length === 0;
  const textoTitulo = etapa === "pedido" ? "Fechar pedido" : etapa === "fim" ? "Fim da demonstração" : "Sacola";

  return (
    <dialog ref={ref} className="dlg dlg-lado sac" aria-labelledby="sac-titulo">
      <div className="sac-painel">
        <span className="sac-alca" aria-hidden="true" />
        <div className="sac-topo">
          <h2 id="sac-titulo" ref={titulo} tabIndex={-1} className="sac-titulo display">
            {textoTitulo}
            {etapa === "lista" && (
              <>
                {" "}
                <span className="numeros" aria-hidden="true">({quantidade})</span>
                <span className="so-leitor">
                  , {quantidade === 0 ? "vazia" : `${quantidade} ${quantidade === 1 ? "item" : "itens"}`}
                </span>
              </>
            )}
          </h2>
          <button type="button" className="sac-fechar" aria-label="Fechar sacola" onClick={fechar}>
            <IconeFechar />
          </button>
        </div>

        <p className="so-leitor" role="status" aria-live="polite">
          {anuncio}
        </p>

        {etapa === "lista" && vazia && (
          <div className="sac-vazia">
            <IconeSacola tamanho={48} largura={1.4} />
            <p className="sac-vazia-titulo">Sua sacola está vazia</p>
            <p className="sac-vazia-texto">Comece pelo shape: a largura dele decide o truck.</p>
            <a
              className="botao"
              href="#drop"
              onClick={(e) => {
                e.preventDefault();
                fechar();
                window.setTimeout(() => irParaCapitulo("drop", movimentoReduzido()), movimentoReduzido() ? 180 : 320);
              }}
            >
              Ver os shapes
            </a>
            {estado.removida && (
              <p className="sac-removida">
                Removido: {estado.removida.linha.nome}.
                <button ref={desfazer} type="button" className="sac-link sac-link--forte" onClick={voltarLinha}>
                  Desfazer
                </button>
              </p>
            )}
          </div>
        )}

        {etapa === "lista" && !vazia && (
          <div className="sac-corpo">
            <ul className="sac-lista">
              {estado.linhas.map((l) => (
                <Linha key={l.chave} linha={l} aoMudar={(q) => mudar(l, q)} aoRemover={() => remover(l)} />
              ))}
            </ul>
            {estado.removida && (
              <p className="sac-removida">
                Removido: {estado.removida.linha.nome}.
                <button ref={desfazer} type="button" className="sac-link sac-link--forte" onClick={voltarLinha}>
                  Desfazer
                </button>
              </p>
            )}
            <div className="sac-resumo">
              {temMontagem && (
                <p className="sac-resumo-linha">
                  <span>Montagem na loja</span>
                  <span>grátis</span>
                </p>
              )}
              <p className="sac-resumo-total">
                <span>Subtotal</span>
                <span className="sac-total numeros">{formatarReais(total)}</span>
              </p>
              <p className="sac-aviso">Nada é cobrado nesta loja de demonstração.</p>
              <button type="button" className="botao sac-principal" onClick={() => setEtapa("pedido")}>
                Fechar pedido
              </button>
            </div>
          </div>
        )}

        {etapa === "pedido" && (
          <FechamentoPedido linhas={estado.linhas} total={total} aoVoltar={() => setEtapa("lista")} aoConfirmar={confirmar} />
        )}

        {etapa === "fim" && (
          <div className="sac-fim">
            <h3 className="sac-fim-titulo display">Pedido de demonstração registrado</h3>
            <p className="sac-fim-texto">
              Numa loja de verdade, o pedido abriria o WhatsApp da loja com as peças, os tamanhos e o
              total já escritos. <strong>Nada foi enviado nem cobrado.</strong>
            </p>
            <p className="sac-fim-texto">A sacola foi esvaziada.</p>
            <div className="sac-fim-acoes">
              <button type="button" className="botao" onClick={fechar}>
                Voltar para a loja
              </button>
              <a className="botao botao--contorno" href="https://crivosistemas.com.br" rel="noopener">
                Conhecer a CRIVO
              </a>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
