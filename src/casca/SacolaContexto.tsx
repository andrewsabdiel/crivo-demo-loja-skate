import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import { sacola, sacolaVazia, totalCentavos, quantidadeTotal, type AcaoSacola, type EstadoSacola } from "../logica/sacola.ts";

const CHAVE = "lasca-sacola";

function carregar(): EstadoSacola {
  try {
    const bruto = sessionStorage.getItem(CHAVE);
    return bruto ? { linhas: JSON.parse(bruto) } : sacolaVazia;
  } catch {
    return sacolaVazia;
  }
}

interface ValorSacola {
  estado: EstadoSacola;
  enviar: (acao: AcaoSacola) => void;
  total: number;
  quantidade: number;
  aberta: boolean;
  abrir: () => void;
  fechar: () => void;
  /** Mensagem para a região viva (leitor de tela) e para o aviso visual "adicionado". */
  aviso: string;
  avisar: (texto: string) => void;
  limparAviso: () => void;
}

const Contexto = createContext<ValorSacola | null>(null);

export function ProvedorSacola({ children }: { children: ReactNode }) {
  const [estado, enviar] = useReducer(sacola, undefined, carregar);
  const [aberta, setAberta] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE, JSON.stringify(estado.linhas));
    } catch {
      /* navegação privada sem armazenamento: a sacola vive só na memória */
    }
  }, [estado.linhas]);

  const abrir = useCallback(() => setAberta(true), []);
  const fechar = useCallback(() => setAberta(false), []);
  const avisar = useCallback((texto: string) => {
    setAviso("");
    requestAnimationFrame(() => setAviso(texto));
  }, []);

  const limparAviso = useCallback(() => setAviso(""), []);

  const valor = useMemo<ValorSacola>(
    () => ({ estado, enviar, total: totalCentavos(estado), quantidade: quantidadeTotal(estado), aberta, abrir, fechar, aviso, avisar, limparAviso }),
    [estado, aberta, abrir, fechar, aviso, avisar, limparAviso],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSacola(): ValorSacola {
  const v = useContext(Contexto);
  if (!v) throw new Error("useSacola fora do ProvedorSacola");
  return v;
}
