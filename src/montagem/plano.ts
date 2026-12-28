// Conta pura da montagem rolada (técnica em pesquisas/realista-2026-12-21/tecnica.md), sem DOM.
// O vídeo tem duas metades: ida (quadros 0..N-1) e a mesma sequência invertida (N..2N-1).
// Avançar toca a ida até a parada; voltar salta para o espelho na volta e toca para frente.
// O playbackRate nunca é negativo.

export interface DadosVideo {
  fps: number;
  quadrosPorMetade: number;
  paradas: { ida: { quadros: number[] }; volta: { quadros: number[] } };
}

export type Plano =
  | { acao: "nada" }
  /** Distância grande (rolagem rápida): busca direto o quadro da parada, sem tocar o trecho. */
  | { acao: "saltar"; quadro: number }
  /** buscar: quadro para onde pular antes de tocar (inverteu o sentido), ou null para seguir de onde está. */
  | { acao: "tocar"; buscar: number | null; parar: number; velocidade: number };

/** Mais que isto (em etapas) vira salto. Duas etapas num gesto ainda tocam, em velocidade dobrada. */
export const LIMITE_SALTO = 2.01;

export function criarPlano(d: DadosVideo) {
  const N = d.quadrosPorMetade;
  const TOTAL = 2 * N;
  const ida = d.paradas.ida.quadros;
  const volta = d.paradas.volta.quadros;
  const espelho = (q: number) => TOTAL - 1 - q;
  /** Tempo de busca: um quarto de quadro depois do início, longe da borda. */
  const tempo = (q: number) => (q + 0.25) / d.fps;
  const quadroDe = (segundos: number) => Math.max(0, Math.min(TOTAL - 1, Math.floor(segundos * d.fps + 1e-3)));

  /** Posição em etapas (fracionária) de um quadro de qualquer metade. */
  function posicao(q: number): number {
    const qi = q < N ? q : espelho(q);
    if (qi <= ida[0]) return 0;
    for (let k = 0; k < ida.length - 1; k++) {
      if (qi <= ida[k + 1]) return k + (qi - ida[k]) / (ida[k + 1] - ida[k]);
    }
    return ida.length - 1;
  }

  function planejar(quadroAgora: number, alvo: number): Plano {
    const q = Math.round(quadroAgora);
    const pos = posicao(q);
    const dist = Math.abs(alvo - pos);
    if (dist < 0.02) return { acao: "nada" };
    if (dist > LIMITE_SALTO) return { acao: "saltar", quadro: ida[alvo] };
    const avancar = alvo > pos;
    const naIda = q < N;
    return {
      acao: "tocar",
      buscar: avancar === naIda ? null : espelho(q),
      parar: avancar ? ida[alvo] : volta[alvo],
      velocidade: Math.min(2.5, Math.max(1, dist)),
    };
  }

  return { fps: d.fps, N, TOTAL, ida, volta, espelho, tempo, quadroDe, posicao, planejar };
}

/** Etapa alvo pela rolagem: começa a ir para a próxima depois de 15% do trecho, no sentido do gesto. */
export function etapaDaRolagem(progresso: number, total: number, direcao: number): number {
  const pos = progresso * (total - 1);
  const k = direcao < 0 ? Math.floor(pos + 0.15) : Math.ceil(pos - 0.15);
  return Math.max(0, Math.min(total - 1, k));
}
