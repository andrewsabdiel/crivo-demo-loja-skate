// Sacola da demo: funções puras (estado → estado). Nada é cobrado; o estado fica no sessionStorage.

export interface LinhaSacola {
  /** itemId + tamanho, ou "montagem:<n>" para um skate montado. */
  chave: string;
  itemId: string;
  nome: string;
  tamanho?: string;
  precoCentavos: number;
  quantidade: number;
  /** Peças de uma montagem do "Monte o seu" (nome de cada uma), para mostrar na sacola. */
  pecas?: string[];
}

export interface EstadoSacola {
  linhas: LinhaSacola[];
  /** Última linha removida, para o "Desfazer". */
  removida?: { linha: LinhaSacola; posicao: number };
}

export const sacolaVazia: EstadoSacola = { linhas: [] };

export type AcaoSacola =
  | { tipo: "adicionar"; linha: Omit<LinhaSacola, "chave" | "quantidade"> & { chave?: string; quantidade?: number } }
  | { tipo: "quantidade"; chave: string; quantidade: number }
  | { tipo: "remover"; chave: string }
  | { tipo: "desfazer" }
  | { tipo: "esvaziar" };

export function chaveDe(itemId: string, tamanho?: string): string {
  return tamanho ? `${itemId}@${tamanho}` : itemId;
}

export const QUANTIDADE_MAXIMA = 9;

/** A linha já está no máximo: somar mais uma não muda nada, então a loja avisa em vez de dizer "adicionado". */
export function noLimite(estado: EstadoSacola, itemId: string, tamanho?: string): boolean {
  const linha = estado.linhas.find((l) => l.chave === chaveDe(itemId, tamanho));
  return linha !== undefined && linha.quantidade >= QUANTIDADE_MAXIMA;
}

export function avisoLimite(nome: string): string {
  return `${nome} já está com ${QUANTIDADE_MAXIMA} unidades na sacola, o máximo por peça.`;
}

export function sacola(estado: EstadoSacola, acao: AcaoSacola): EstadoSacola {
  switch (acao.tipo) {
    case "adicionar": {
      const chave = acao.linha.chave ?? chaveDe(acao.linha.itemId, acao.linha.tamanho);
      const soma = acao.linha.quantidade ?? 1;
      const existe = estado.linhas.find((l) => l.chave === chave);
      if (existe) {
        return {
          linhas: estado.linhas.map((l) =>
            l.chave === chave ? { ...l, quantidade: Math.min(QUANTIDADE_MAXIMA, l.quantidade + soma) } : l,
          ),
        };
      }
      return { linhas: [...estado.linhas, { ...acao.linha, chave, quantidade: Math.min(QUANTIDADE_MAXIMA, soma) }] };
    }
    case "quantidade": {
      if (acao.quantidade <= 0) return sacola(estado, { tipo: "remover", chave: acao.chave });
      const q = Math.min(QUANTIDADE_MAXIMA, Math.floor(acao.quantidade));
      return { ...estado, linhas: estado.linhas.map((l) => (l.chave === acao.chave ? { ...l, quantidade: q } : l)) };
    }
    case "remover": {
      const posicao = estado.linhas.findIndex((l) => l.chave === acao.chave);
      if (posicao < 0) return estado;
      return {
        linhas: estado.linhas.filter((l) => l.chave !== acao.chave),
        removida: { linha: estado.linhas[posicao], posicao },
      };
    }
    case "desfazer": {
      if (!estado.removida) return estado;
      const linhas = [...estado.linhas];
      linhas.splice(Math.min(estado.removida.posicao, linhas.length), 0, estado.removida.linha);
      return { linhas };
    }
    case "esvaziar":
      return sacolaVazia;
  }
}

export function totalCentavos(estado: EstadoSacola): number {
  return estado.linhas.reduce((s, l) => s + l.precoCentavos * l.quantidade, 0);
}

export function quantidadeTotal(estado: EstadoSacola): number {
  return estado.linhas.reduce((s, l) => s + l.quantidade, 0);
}
