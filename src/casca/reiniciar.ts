// "Reiniciar demonstração": esvazia a sacola, volta a mostrar a Abertura e leva ao topo.

export const EVENTO_REINICIAR = "lasca:reiniciar";
export const CHAVE_ABERTURA = "lasca-abertura";

export function reiniciarDemonstracao(esvaziarSacola: () => void): void {
  esvaziarSacola();
  try {
    sessionStorage.removeItem(CHAVE_ABERTURA);
  } catch {
    /* sem armazenamento: nada a limpar */
  }
  history.replaceState(null, "", window.location.pathname + window.location.search);
  window.scrollTo({ top: 0, behavior: "auto" });
  window.dispatchEvent(new Event(EVENTO_REINICIAR));
}
