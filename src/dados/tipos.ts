// Tipos do catálogo fictício (src/dados/catalogo.json). Preços sempre em centavos de real.

export type TipoItem = "shape" | "truck" | "roda" | "peca" | "tenis" | "roupa";
export type Largura = "7.75" | "8.0" | "8.25" | "8.5";
export type CorPeca = "limao" | "grama" | "turquesa" | "ceu" | "uva" | "fucsia";

export interface Item {
  id: string;
  tipo: TipoItem;
  nome: string;
  estampa?: string;
  motivo?: string;
  precoCentavos: number;
  /** Tamanhos à venda (larguras de shape, mm de truck, numeração de tênis, P/M/G…). Vazio ou ausente: tamanho único. */
  tamanhos?: string[];
  tamanhoPadrao?: string;
  /** Tamanhos esgotados. */
  esgotado?: string[];
  avisoEsgotado?: string;
  linha: string;
  specs?: string[];
  subtipo?: string;
  unidade?: string;
  noDrop?: boolean;
  noMontador?: boolean;
  montador?: Record<string, unknown>;
}

export interface FiltroTipo { id: "tudo" | TipoItem; rotulo: string; dica?: string }
export interface FiltroPreco { id: string; rotulo: string; minCentavos?: number; maxCentavos?: number }

export interface Catalogo {
  marca: string;
  moeda: "BRL";
  parcelamento: { regra: string; minimoCentavos: number; parcelas: number };
  tabelaTruck: { truckMm: number; shapeDe: number; shapeAte: number }[];
  medidasShape: { largura: number; comprimento: number; entreEixos: number }[];
  filtros: { tipo: FiltroTipo[]; preco: FiltroPreco[] };
  itens: Item[];
  montador: {
    passos: ("shape" | "lixa" | "truck" | "roda" | "rolamento")[];
    padrao: Record<string, string | number>;
    inclusoSemCusto: string[];
    totalPadraoCentavos: number;
    totalMaximoCentavos: number;
  };
}
