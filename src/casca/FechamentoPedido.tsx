import { useId, useState, type ComponentType } from "react";
import { formatarReais } from "../logica/dinheiro.ts";
import type { LinhaSacola } from "../logica/sacola.ts";
import { tamanhoCurto } from "./descrever.ts";
import { IconeCasa, IconeLoja, IconeMensagem } from "./Icones.tsx";
import "./FechamentoPedido.css";

// Fechamento simulado (escopo, seção 13): retirar na loja ou receber em casa, o resumo e a mensagem
// que iria para o WhatsApp da loja. Nenhum link de WhatsApp é aberto e nada é enviado.

export type ModoEntrega = "loja" | "casa";

const OPCOES: { id: ModoEntrega; titulo: string; detalhe: string; Icone: ComponentType }[] = [
  { id: "loja", titulo: "Retirar na loja", detalhe: "Pronto em 2 horas, sem custo", Icone: IconeLoja },
  { id: "casa", titulo: "Receber em casa", detalhe: "Frete combinado no WhatsApp", Icone: IconeCasa },
];

export function mensagemDoPedido(linhas: LinhaSacola[], total: number, modo: ModoEntrega): string {
  const itens = linhas.map((l) => {
    const t = tamanhoCurto(l);
    return `${l.quantidade}x ${l.nome}${t ? ` ${t}` : ""}: ${formatarReais(l.precoCentavos * l.quantidade)}`;
  });
  return [
    "Oi, Lasca. Quero fazer este pedido:",
    ...itens,
    `Total: ${formatarReais(total)}`,
    modo === "loja" ? "Vou retirar na loja." : "Quero receber em casa. Qual fica o frete?",
  ].join("\n");
}

interface Props {
  linhas: LinhaSacola[];
  total: number;
  aoVoltar: () => void;
  aoConfirmar: (modo: ModoEntrega) => void;
}

export function FechamentoPedido({ linhas, total, aoVoltar, aoConfirmar }: Props) {
  const [modo, setModo] = useState<ModoEntrega>("loja");
  const nome = useId();
  const idMensagem = useId();

  return (
    <div className="ped">
      <div className="ped-rolagem">
        <fieldset className="ped-opcoes">
          <legend className="ped-legenda">Como você quer receber?</legend>
          {OPCOES.map(({ id, titulo, detalhe, Icone }) => (
            <label key={id} className="ped-opcao">
              <input type="radio" name={nome} value={id} checked={modo === id} onChange={() => setModo(id)} />
              <Icone />
              <span className="ped-opcao-texto">
                <strong>{titulo}</strong>
                <span>{detalhe}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <section className="ped-resumo" aria-label="Resumo do pedido">
          <ul className="ped-itens">
            {linhas.map((l) => {
              const t = tamanhoCurto(l);
              return (
                <li key={l.chave}>
                  <span>
                    {l.quantidade}x {l.nome}
                    {t ? <span className="ped-tamanho"> {t}</span> : null}
                  </span>
                  <span>{formatarReais(l.precoCentavos * l.quantidade)}</span>
                </li>
              );
            })}
            <li className="ped-entrega">
              <span>{modo === "loja" ? "Retirada na loja" : "Frete"}</span>
              <span>{modo === "loja" ? "grátis" : "combinado no WhatsApp"}</span>
            </li>
          </ul>
          <p className="ped-total">
            <span>Total</span>
            <span className="ped-total-valor numeros">{formatarReais(total)}</span>
          </p>
        </section>

        <section className="ped-mensagem" aria-labelledby={idMensagem}>
          <h3 id={idMensagem} className="ped-mensagem-titulo">
            Mensagem que iria para o WhatsApp da loja
          </h3>
          <p className="ped-balao">{mensagemDoPedido(linhas, total, modo)}</p>
          <p className="ped-nota">Demonstração: o WhatsApp não é aberto e nada é enviado.</p>
        </section>
      </div>

      <div className="ped-acoes">
        <button type="button" className="botao sac-principal" onClick={() => aoConfirmar(modo)}>
          <IconeMensagem />
          Enviar pedido pelo WhatsApp
        </button>
        <button type="button" className="sac-link" onClick={aoVoltar}>
          Voltar à sacola
        </button>
      </div>
    </div>
  );
}
