import { useEffect, useRef, type RefObject } from "react";
import { movimentoReduzido } from "./movimento.ts";
import { pausarRolagem, retomarRolagem } from "../rolagem.ts";
import "./dialogo.css";

/**
 * Liga um <dialog> modal ao estado "aberta": abre com showModal (foco preso pelo navegador),
 * fecha com animação curta (interrompível: reabrir no meio do caminho volta da posição atual),
 * Esc e clique no véu chamam fechar(), e o foco volta para quem abriu (ou para voltarFoco()).
 * aoFecharAssumir: se devolver true, quem chamou já cuidou do foco (ex.: ir para um capítulo) e a volta não acontece.
 */
export function useDialogoAnimado(
  ref: RefObject<HTMLDialogElement | null>,
  aberta: boolean,
  fechar: () => void,
  voltarFoco: () => HTMLElement | null,
  aoFecharAssumir?: () => boolean,
): void {
  const origem = useRef<HTMLElement | null>(null);
  const fecharRef = useRef(fechar);
  const voltarRef = useRef(voltarFoco);
  const assumirRef = useRef(aoFecharAssumir);
  assumirRef.current = aoFecharAssumir;
  const abertaRef = useRef(aberta);
  fecharRef.current = fechar;
  voltarRef.current = voltarFoco;
  abertaRef.current = aberta;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta) {
      d.classList.remove("dlg-saindo");
      if (!d.open) {
        const ativo = document.activeElement;
        origem.current = ativo instanceof HTMLElement && ativo !== document.body ? ativo : null;
        d.showModal();
        pausarRolagem();
      }
      return;
    }
    if (!d.open) return;
    d.classList.add("dlg-saindo");
    const t = window.setTimeout(() => {
      d.classList.remove("dlg-saindo");
      d.close();
    }, movimentoReduzido() ? 160 : 280);
    return () => window.clearTimeout(t);
  }, [aberta, ref]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const aoCancelar = (e: Event) => {
      e.preventDefault();
      fecharRef.current();
    };
    const aoFechar = () => {
      retomarRolagem();
      d.classList.remove("dlg-saindo");
      if (abertaRef.current) fecharRef.current();
      const o = origem.current;
      origem.current = null;
      if (assumirRef.current?.()) return;
      // a origem só serve se ainda puder receber foco (um aviso que sumiu fica inerte)
      const focavel = o && o.isConnected && !o.closest("[inert]") && o.getClientRects().length > 0;
      const alvo = focavel ? o : voltarRef.current();
      alvo?.focus({ preventScroll: true });
    };
    const aoClicar = (e: MouseEvent) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      const fora = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (fora) fecharRef.current();
    };
    d.addEventListener("cancel", aoCancelar);
    d.addEventListener("close", aoFechar);
    d.addEventListener("click", aoClicar);
    return () => {
      d.removeEventListener("cancel", aoCancelar);
      d.removeEventListener("close", aoFechar);
      d.removeEventListener("click", aoClicar);
    };
  }, [ref]);
}
