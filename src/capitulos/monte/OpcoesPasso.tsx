import { useRef } from "react";
import { corDaPeca, item } from "../../dados/catalogo.ts";
import { formatarReais } from "../../logica/dinheiro.ts";
import {
  TRUCKS_MM,
  avisoTruck,
  escolher,
  itemDoPasso,
  mudarLargura,
  mudarTruckMm,
  opcoesDoPasso,
  textoTrocarTruck,
  textoTruckIndicado,
  truckIndicado,
  type Montagem,
  type Passo,
} from "../../logica/montador.ts";
import { SeletorLargura } from "../drop/SeletorLargura.tsx";
import { Icone } from "../drop/icones.tsx";
import "./OpcoesPasso.css";

/** Linha curta de cada opção (texto da prévia aprovada). */
const SUB: Record<string, string> = {
  "lixa-ollie": "grão médio, microperfurada",
  "truck-50-50": "alumínio, amortecedores 90A",
  "truck-crooked": "eixo e kingpin ocos, 92A",
  "rodas-manual": "52 mm, 101A: piso liso, ledge e corrimão",
  "rodas-powerslide": "54 mm, 99A: pista, bowl e concreto áspero",
  "rolamentos-fakie": "jogo com 8, padrão 608",
};

/** Bolinha de cada opção: a cor da peça, ou a do material (lixa preta, metal). */
function corDaBolinha(id: string): string {
  const cor = corDaPeca[id];
  if (cor) return `var(--peca-${cor})`;
  if (id.startsWith("lixa")) return "var(--tinta)";
  return "var(--giz-apagado)";
}

const LEGENDA: Record<Passo, string> = {
  shape: "Estampa",
  lixa: "Lixa",
  truck: "Truck",
  roda: "Rodas",
  rolamento: "Rolamentos",
};

export function OpcoesPasso({
  passo,
  m,
  aoMudar,
  manter,
  aoManter,
}: {
  passo: Passo;
  m: Montagem;
  aoMudar: (m: Montagem) => void;
  manter: boolean;
  aoManter: () => void;
}) {
  const eixoRef = useRef<HTMLFieldSetElement>(null);
  const opcoes = opcoesDoPasso(passo);
  const escolhido = itemDoPasso(m, passo);
  const aviso = passo === "truck" ? avisoTruck(m) : null;

  const focarEixo = () => requestAnimationFrame(() => eixoRef.current?.querySelector<HTMLInputElement>("input:checked")?.focus());

  return (
    <div className="monte-opcoes">
      <fieldset className="monte-grupo">
        <legend className="so-leitor">{LEGENDA[passo]}</legend>
        {opcoes.map((op) => (
          <label key={op.id} className="monte-opcao">
            <input type="radio" name={`monte-${passo}`} value={op.id} checked={escolhido === op.id} onChange={() => aoMudar(escolher(m, passo, op.id))} />
            <span className="monte-opcao-bolinha" style={{ background: corDaBolinha(op.id) }} aria-hidden="true" />
            <span className="monte-opcao-texto">
              <strong>{op.nome}</strong>
              <span>{passo === "shape" ? `Estampa ${op.estampa}` : (SUB[op.id] ?? op.linha)}</span>
            </span>
            <span className="monte-opcao-preco">{formatarReais(op.precoCentavos)}</span>
          </label>
        ))}
      </fieldset>

      {passo === "shape" && (
        <SeletorLargura nome="monte-largura" shape={item(m.shapeId)} valor={m.largura} aoMudar={(l) => aoMudar(mudarLargura(m, l))} />
      )}

      {passo === "lixa" && <p className="monte-nota">A aplicação da lixa é por nossa conta.</p>}
      {passo === "rolamento" && <p className="monte-nota">Dois rolamentos entram em cada roda antes de a roda ir para o eixo.</p>}

      {passo === "truck" && (
        <>
          <fieldset className="monte-eixo" ref={eixoRef}>
            <legend className="monte-eixo-legenda">Eixo</legend>
            <div className="monte-eixo-celulas">
              {TRUCKS_MM.map((mm) => (
                <label key={mm} className="monte-eixo-celula">
                  <input
                    type="radio"
                    name="monte-eixo"
                    value={mm}
                    checked={m.truckMm === mm}
                    onChange={() => aoMudar(mudarTruckMm(m, mm))}
                    aria-label={`eixo de ${mm} milímetros${mm === truckIndicado(m.largura) ? ", indicado para o seu shape" : ""}`}
                  />
                  <span aria-hidden="true">{mm} mm</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="monte-medida" aria-live="polite">
            {aviso && !manter ? (
              <div className="monte-alerta">
                <p className="monte-alerta-texto">
                  <Icone nome="atencao" tamanho={18} />
                  <span>{aviso}</span>
                </p>
                <div className="monte-alerta-acoes">
                  <button
                    type="button"
                    className="botao monte-botao-p"
                    onClick={() => {
                      aoMudar(mudarTruckMm(m, truckIndicado(m.largura)));
                      focarEixo();
                    }}
                  >
                    {textoTrocarTruck(m)}
                  </button>
                  <button
                    type="button"
                    className="botao botao--contorno monte-botao-p"
                    onClick={() => {
                      aoManter();
                      focarEixo();
                    }}
                  >
                    Manter assim
                  </button>
                </div>
              </div>
            ) : aviso ? (
              <p className="monte-nota">
                Você manteve o truck de {m.truckMm} mm. {textoTruckIndicado(m)}
              </p>
            ) : (
              <p className="monte-ok">
                <Icone nome="check" tamanho={18} />
                <span>{textoTruckIndicado(m)} Pode trocar.</span>
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
