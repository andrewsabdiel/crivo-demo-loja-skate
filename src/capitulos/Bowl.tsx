import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { catalogo } from "../dados/catalogo.ts";
import { useSacola } from "../casca/SacolaContexto.tsx";
import { useMovimentoReduzido } from "../casca/movimento.ts";
import { BowlQueda, MAXIMO_PECAS } from "../casca/BowlQueda.tsx";
import { EVENTO_REINICIAR, reiniciarDemonstracao } from "../casca/reiniciar.ts";
import { irParaCapitulo } from "../casca/menuCapitulos.ts";
import { IconeSeta } from "../casca/Icones.tsx";
import "./Bowl.css";

// Rodapé "Bowl" (escopo §3 e §9): próximo drop com e-mail (sem envio), ajuda, o bowl em corte com as peças
// caindo dentro, créditos, a linha de fim da demonstração e a faixa-convite da CRIVO.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DO_DROP = catalogo.itens.filter((i) => i.noDrop).map((i) => i.id);
const PARA_SOLTAR = catalogo.itens.map((i) => i.id);

function pecasIniciais(ids: string[]): string[] {
  const unicos = [...new Set(ids)];
  return (unicos.length > 0 ? unicos : DO_DROP).slice(0, 8);
}

function ProximoDrop() {
  const [valor, setValor] = useState("");
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  const id = useId();

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const email = valor.trim();
    if (!email) {
      setOk("");
      setErro("Escreva seu e-mail para receber o aviso.");
      campo.current?.focus();
      return;
    }
    if (!EMAIL.test(email)) {
      setOk("");
      setErro("Esse e-mail parece incompleto. Confira o @ e o domínio.");
      campo.current?.focus();
      return;
    }
    setErro("");
    setOk("Aviso de demonstração: nenhum e-mail foi enviado.");
  };

  return (
    <section className="bowl-drop" aria-labelledby={`${id}-titulo`}>
      <h3 id={`${id}-titulo`} className="bowl-drop-titulo display">
        Próximo drop
      </h3>
      <p className="bowl-drop-texto">Deixe seu e-mail e a loja avisa quando as estampas novas chegarem.</p>
      <form className="bowl-form" noValidate onSubmit={enviar}>
        <label htmlFor={`${id}-email`} className="bowl-rotulo">
          Seu e-mail
        </label>
        <div className="bowl-campo-linha">
          <input
            ref={campo}
            id={`${id}-email`}
            className="bowl-campo"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="voce@email.com"
            value={valor}
            aria-invalid={erro ? true : undefined}
            aria-describedby={`${id}-retorno`}
            onChange={(e) => {
              setValor(e.target.value);
              if (erro) setErro("");
            }}
          />
          <button type="submit" className="botao botao--giz bowl-enviar">
            Quero o aviso
          </button>
        </div>
        <p id={`${id}-retorno`} className={erro ? "bowl-retorno bowl-retorno--erro" : "bowl-retorno"} role="status" aria-live="polite">
          {erro || ok}
        </p>
      </form>
    </section>
  );
}

export function Bowl() {
  const { estado, quantidade, abrir, enviar, avisar } = useSacola();
  const reduzido = useMovimentoReduzido();
  const [rodada, setRodada] = useState(0);
  const [extras, setExtras] = useState<string[]>([]);
  const [iniciais, setIniciais] = useState<string[] | null>(null);
  const cheio = useRef<HTMLParagraphElement>(null);
  const focarCheio = useRef(false);
  const idTitulo = useId();

  // As peças do bowl saem da sacola no momento em que o rodapé aparece pela primeira vez; com a sacola vazia, as do drop.
  const raiz = useRef<HTMLElement>(null);
  const linhasRef = useRef(estado.linhas);
  linhasRef.current = estado.linhas;
  useEffect(() => {
    if (iniciais) return;
    const el = raiz.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setIniciais(pecasIniciais(linhasRef.current.map((l) => l.itemId)));
          obs.disconnect();
        }
      },
      { rootMargin: "0px 0px 40% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [iniciais, rodada]);

  useEffect(() => {
    const zerar = () => {
      setIniciais(null);
      setExtras([]);
      setRodada((r) => r + 1);
    };
    window.addEventListener(EVENTO_REINICIAR, zerar);
    return () => window.removeEventListener(EVENTO_REINICIAR, zerar);
  }, []);

  const pecas = [...(iniciais ?? []), ...extras].slice(0, MAXIMO_PECAS);
  const lotado = pecas.length >= MAXIMO_PECAS;

  // O botão "Soltar outra peça" some quando o bowl lota: o foco não pode cair no vazio.
  useEffect(() => {
    if (!lotado || !focarCheio.current) return;
    focarCheio.current = false;
    const ativo = document.activeElement;
    if (!ativo || ativo === document.body) cheio.current?.focus();
  }, [lotado]);

  const soltar = () => {
    const usadas = new Set(pecas);
    const livres = PARA_SOLTAR.filter((id) => !usadas.has(id));
    const fonte = livres.length > 0 ? livres : PARA_SOLTAR;
    const id = fonte[Math.floor(Math.random() * fonte.length)];
    focarCheio.current = true;
    setExtras((x) => ((iniciais?.length ?? 0) + x.length >= MAXIMO_PECAS ? x : [...x, id]));
  };

  const reiniciar = () => {
    reiniciarDemonstracao(() => enviar({ tipo: "esvaziar" }));
    avisar("Demonstração reiniciada. A sacola está vazia.");
    document.getElementById("cab-logo")?.focus({ preventScroll: true });
  };

  return (
    <>
      <footer id="bowl" ref={raiz} className="bowl no-escuro" aria-labelledby={idTitulo}>
        <h2 id={idTitulo} className="so-leitor">
          Bowl, rodapé da loja
        </h2>
        <div className="bowl-miolo">
          <div className="bowl-topo">
            <ProximoDrop key={`proximo-${rodada}`} />
            <section className="bowl-ajuda" aria-labelledby={`${idTitulo}-ajuda`}>
              <h3 id={`${idTitulo}-ajuda`} className="bowl-sobretitulo">
                Ajuda
              </h3>
              <ul className="bowl-ajuda-lista">
                <li>
                  <a
                    href="#shape"
                    className="bowl-ajuda-link"
                    onClick={(e) => {
                      if (irParaCapitulo("shape", reduzido)) e.preventDefault();
                    }}
                  >
                    <span>Tamanhos</span>
                    <IconeSeta />
                  </a>
                  <p>Street e corrimão pedem 7.75" a 8.0". Pista e bowl, 8.25" a 8.5". Na dúvida, 8.0".</p>
                </li>
                <li>
                  <strong>Manutenção</strong>
                  <p>Aperto de truck e troca de rolamento no balcão, sem custo para quem montou aqui.</p>
                </li>
                <li>
                  <strong>Entrega</strong>
                  <p>Retirada na loja em 2 horas ou frete combinado no WhatsApp.</p>
                </li>
              </ul>
            </section>
          </div>

          <div className="bowl-cena">
            <div className="bowl-cena-controles">
              {quantidade > 0 && (
                <p className="bowl-sacola">
                  Sua sacola tem <span className="numeros">{quantidade}</span> {quantidade === 1 ? "peça" : "peças"}
                  <span aria-hidden="true"> · </span>
                  <button type="button" className="bowl-link" onClick={abrir}>
                    Fechar pedido
                  </button>
                </p>
              )}
              {!lotado ? (
                <button type="button" className="botao botao--contorno bowl-soltar" onClick={soltar}>
                  Soltar outra peça
                </button>
              ) : (
                <p ref={cheio} tabIndex={-1} className="bowl-cheio">
                  O bowl está cheio.
                </p>
              )}
            </div>
            <BowlQueda key={rodada} pecas={pecas} reduzido={reduzido} />
          </div>

          <section className="bowl-creditos" aria-labelledby={`${idTitulo}-creditos`}>
            <h3 id={`${idTitulo}-creditos`} className="bowl-sobretitulo">
              Créditos
            </h3>
            <ul>
              <li>Loja de demonstração feita pela CRIVO. Nenhum produto está à venda e nenhum pedido é enviado.</li>
              <li>
                Skate em 3D:{" "}
                <a className="bowl-credito-link" href="https://sketchfab.com/3d-models/enjoi-skateboard-pack-c98e688369eb476ea052a1228969f55e" target="_blank" rel="noopener noreferrer">
                  'Enjoi Skateboard Pack'<span className="so-leitor"> (abre em outra aba)</span>
                </a>
                , de Olof CG,{" "}
                <a className="bowl-credito-link" href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener noreferrer">
                  CC BY 4.0<span className="so-leitor"> (abre em outra aba)</span>
                </a>
                . Modificado pela CRIVO: gráficos de marca removidos, materiais e texturas trocados.
              </li>
              <li>Fontes: Sofia Sans Extra Condensed e Schibsted Grotesk, SIL Open Font License.</li>
            </ul>
          </section>

          <div className="bowl-fim">
            <p className="bowl-fim-selo">
              <span className="bowl-ponto" aria-hidden="true" />
              Loja de demonstração · nada é vendido
            </p>
            <div className="bowl-fim-acoes">
              <button type="button" className="bowl-link" onClick={reiniciar}>
                Reiniciar demonstração
              </button>
              <a className="bowl-link" href="https://crivosistemas.com.br" rel="noopener">
                Voltar para a CRIVO
              </a>
            </div>
          </div>
        </div>
      </footer>

      <aside className="bowl-convite" aria-labelledby={`${idTitulo}-convite`}>
        <div className="bowl-convite-miolo">
          <div>
            <p className="bowl-convite-marca">CRIVO</p>
            <h2 id={`${idTitulo}-convite`} className="bowl-convite-titulo display">
              Sua loja pode ser assim
            </h2>
            <p className="bowl-convite-texto">
              A CRIVO desenha e programa lojas e sites sob medida, com o catálogo e o jeito do seu negócio.
            </p>
          </div>
          <a className="botao bowl-convite-botao" href="https://crivosistemas.com.br/#agendar" rel="noopener">
            Quero uma loja assim
          </a>
        </div>
      </aside>
    </>
  );
}
