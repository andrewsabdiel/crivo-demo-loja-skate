import { catalogo } from "../../dados/catalogo.ts";
import type { FiltroTipo } from "../../dados/tipos.ts";
import { MenuFiltro } from "./MenuFiltro.tsx";
import { contagemPecas } from "./textos.ts";
import "./BarraFiltros.css";

type IdTipo = FiltroTipo["id"];

interface Props {
  tipo: IdTipo;
  precoId: string;
  /** Quantas peças cada tipo mostraria com o preço atual (contarPorTipo). */
  contagem: Record<IdTipo, number>;
  onTipo: (id: IdTipo) => void;
  onPreco: (id: string) => void;
}

/**
 * Cápsula de vidro grudada sob o cabeçalho. No computador: segmentado de 7 tipos e o menu "Preço".
 * No celular (abaixo de 760 px): dois menus, "Categoria: Tudo" e "Preço". Os dois arranjos existem no HTML
 * e o CSS mostra um só (display: none também tira o outro do leitor de tela).
 */
export function BarraFiltros({ tipo, precoId, contagem, onTipo, onPreco }: Props) {
  const tipos = catalogo.filtros.tipo;
  const precos = catalogo.filtros.preco;
  const precoPadrao = precos[0]?.id ?? "qualquer";
  const rotuloTipo = tipos.find((t) => t.id === tipo)?.rotulo ?? "Tudo";
  const rotuloPreco = precoId === precoPadrao ? "Preço" : (precos.find((p) => p.id === precoId)?.rotulo ?? "Preço");
  const nomeDoTipo = (t: FiltroTipo) => `${t.rotulo}, ${contagemPecas(contagem[t.id] ?? 0)}${t.dica ? ` (${t.dica})` : ""}`;

  const menuPreco = (classe: string) => (
    <MenuFiltro
      className={classe}
      rotulo={rotuloPreco}
      nomeGrupo="Faixa de preço"
      opcoes={precos.map((p) => ({ id: p.id, rotulo: p.rotulo }))}
      escolhido={precoId}
      onEscolher={onPreco}
      ativo={precoId !== precoPadrao}
      alinhar="fim"
    />
  );

  return (
    <div className="vt-barra vidro" role="group" aria-label="Filtros da vitrine">
      {/* computador e tablet */}
      <div className="vt-barra-larga">
        <div className="vt-segmentado" role="group" aria-label="Tipo de peça">
          {tipos.map((t) => (
            <button
              key={t.id}
              type="button"
              className="vt-segmento"
              aria-pressed={t.id === tipo}
              aria-label={nomeDoTipo(t)}
              title={t.dica}
              onClick={() => onTipo(t.id)}
            >
              {t.rotulo}
            </button>
          ))}
        </div>
        {menuPreco("vt-barra-preco")}
      </div>

      {/* celular */}
      <div className="vt-barra-estreita">
        <MenuFiltro
          className="vt-barra-categoria"
          prefixo="Categoria: "
          rotulo={rotuloTipo}
          nomeGrupo="Tipo de peça"
          opcoes={tipos.map((t) => ({ id: t.id, rotulo: t.rotulo, extra: String(contagem[t.id] ?? 0) }))}
          escolhido={tipo}
          onEscolher={(id) => onTipo(id as IdTipo)}
          ativo={tipo !== "tudo"}
          alinhar="inicio"
        />
        {menuPreco("vt-barra-preco-cel")}
      </div>
    </div>
  );
}
