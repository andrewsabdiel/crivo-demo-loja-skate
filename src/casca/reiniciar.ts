// "Reiniciar demonstração": esvazia a sacola, volta os capítulos ao começo (App), mostra a Abertura e leva ao topo.
import { esquecerPedido } from "../capitulos/escolha.ts";
import { rolarAte } from "../rolagem.ts";

export const EVENTO_REINICIAR = "lasca:reiniciar";
/** Pedido de demonstração confirmado: a sacola esvaziou. */
export const EVENTO_PEDIDO_FECHADO = "lasca:pedido-fechado";
export const CHAVE_ABERTURA = "lasca-abertura";

export function reiniciarDemonstracao(esvaziarSacola: () => void): void {
  esvaziarSacola();
  esquecerPedido();
  try {
    sessionStorage.removeItem(CHAVE_ABERTURA);
  } catch {
    /* sem armazenamento: nada a limpar */
  }
  history.replaceState(null, "", window.location.pathname + window.location.search);
  rolarAte(0, { imediato: true });
  window.dispatchEvent(new Event(EVENTO_REINICIAR));
}
