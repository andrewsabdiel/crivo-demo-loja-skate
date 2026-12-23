/** Caminho de um arquivo de public/ respeitando a base do site (GitHub Pages, landing). */
export function midia(caminho: string): string {
  return import.meta.env.BASE_URL + caminho.replace(/^\//, "");
}
