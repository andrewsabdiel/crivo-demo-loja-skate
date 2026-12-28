import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { criarPlano } from "./plano.ts";
import dadosVideo from "./video.json" with { type: "json" };

// Máquina da montagem rolada: recebe a etapa pedida pela rolagem (irPara) e decide se toca o trecho do vídeo,
// salta direto ou só troca a imagem. "etapa" é a etapa em que o skate está parado (imagem por cima, texto, aviso);
// "movendo" é verdade enquanto o vídeo toca um trecho (a imagem parada sai de cima).

export const plano = criarPlano(dadosVideo);

const temVFC = typeof HTMLVideoElement !== "undefined" && "requestVideoFrameCallback" in HTMLVideoElement.prototype;

/**
 * @param video elemento de vídeo (o componente só o desenha quando modoVideo é verdade)
 * @param src endereço do vídeo, ou null para o modo imagens (movimento reduzido, Save-Data, longe da seção)
 */
export function useMontagem(video: RefObject<HTMLVideoElement | null>, src: string | null, total: number) {
  const [etapa, setEtapa] = useState(0);
  /** Etapa pedida (para onde o skate vai): o indicador e o texto já mostram o destino durante o trecho. */
  const [destino, setDestino] = useState(0);
  const [movendo, setMovendo] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const alvo = useRef(0);
  const parar = useRef<number | null>(null);
  const pronto = useRef(false);
  const vigia = useRef<{ vfc: number; raf: number }>({ vfc: 0, raf: 0 });
  const modoVideo = src !== null && !falhou;
  const modoVideoRef = useRef(modoVideo);
  modoVideoRef.current = modoVideo;

  const pararVigia = useCallback((v: HTMLVideoElement | null) => {
    if (v && temVFC && vigia.current.vfc) v.cancelVideoFrameCallback(vigia.current.vfc);
    if (vigia.current.raf) cancelAnimationFrame(vigia.current.raf);
    vigia.current = { vfc: 0, raf: 0 };
  }, []);

  /** Chegou à parada: pausa, assenta no quadro-chave exato e mostra a imagem da etapa. */
  const chegar = useCallback(
    (v: HTMLVideoElement) => {
      pararVigia(v);
      v.pause();
      if (parar.current !== null) v.currentTime = plano.tempo(parar.current);
      parar.current = null;
      setEtapa(alvo.current);
      setMovendo(false);
    },
    [pararVigia],
  );

  /** Confere se o quadro atual já alcançou a parada (mesma metade do vídeo e no máximo 1,5 quadro antes). */
  const conferir = useCallback(
    (v: HTMLVideoElement, segundos: number): boolean => {
      const p = parar.current;
      if (p === null) return true;
      const q = segundos * plano.fps;
      const mesmaMetade = q < plano.N === p < plano.N;
      if (mesmaMetade && q >= p - 1.5) {
        chegar(v);
        return true;
      }
      return false;
    },
    [chegar],
  );

  const vigiar = useCallback(
    (v: HTMLVideoElement) => {
      pararVigia(v);
      if (temVFC) {
        const passo: VideoFrameRequestCallback = (_agora, meta) => {
          if (!conferir(v, meta.mediaTime)) vigia.current.vfc = v.requestVideoFrameCallback(passo);
        };
        vigia.current.vfc = v.requestVideoFrameCallback(passo);
      } else {
        const passo = () => {
          if (!conferir(v, v.currentTime)) vigia.current.raf = requestAnimationFrame(passo);
        };
        vigia.current.raf = requestAnimationFrame(passo);
      }
    },
    [conferir, pararVigia],
  );

  const irParaImagens = useCallback((n: number) => {
    parar.current = null;
    setMovendo(false);
    setEtapa(n);
  }, []);

  const irPara = useCallback(
    (pedida: number) => {
      const n = Math.max(0, Math.min(total - 1, pedida));
      if (n === alvo.current && (parar.current === null || parar.current === plano.ida[n] || parar.current === plano.volta[n])) return;
      alvo.current = n;
      setDestino(n);
      const v = video.current;
      if (!modoVideoRef.current || !v || !pronto.current) {
        irParaImagens(n);
        return;
      }
      const p = plano.planejar(plano.quadroDe(v.currentTime), n);
      if (p.acao === "nada") {
        if (parar.current !== null) chegar(v);
        else setEtapa(n);
        return;
      }
      if (p.acao === "saltar") {
        parar.current = p.quadro;
        chegar(v);
        return;
      }
      parar.current = p.parar;
      v.playbackRate = p.velocidade;
      if (p.buscar !== null) v.currentTime = plano.tempo(p.buscar);
      setMovendo(true);
      if (v.paused) {
        v.play().then(
          () => vigiar(v),
          (erro: unknown) => {
            // A própria montagem pausou antes de o vídeo começar (rolagem rápida): não é falha, o vídeo continua valendo.
            if (erro instanceof DOMException && erro.name === "AbortError") return;
            // Modo de Pouca Energia do iOS, aba em segundo plano ou política de autoplay: segue só com imagens.
            pararVigia(v);
            setFalhou(true);
            irParaImagens(alvo.current);
          },
        );
      } else {
        vigiar(v);
      }
    },
    [total, video, chegar, vigiar, pararVigia, irParaImagens],
  );

  // Liga e desliga o vídeo: ao carregar, assenta no quadro da etapa atual; erro leva ao modo imagens.
  useEffect(() => {
    const v = video.current;
    pronto.current = false;
    if (!modoVideo || !v) return;
    v.muted = true;
    v.defaultMuted = true;
    const aoMetadados = () => {
      v.currentTime = plano.tempo(plano.ida[alvo.current]);
    };
    const aoPoder = () => {
      pronto.current = true;
    };
    const aoErro = () => {
      setFalhou(true);
      irParaImagens(alvo.current);
    };
    // reserva quando o requestVideoFrameCallback não dispara (aba escondida, navegador antigo)
    const aoTempo = () => {
      if (parar.current !== null && !v.paused) conferir(v, v.currentTime);
    };
    const aoFim = () => chegar(v);
    v.addEventListener("loadedmetadata", aoMetadados);
    v.addEventListener("canplay", aoPoder);
    v.addEventListener("error", aoErro);
    v.addEventListener("timeupdate", aoTempo);
    v.addEventListener("ended", aoFim);
    if (v.readyState >= HTMLMediaElement.HAVE_METADATA) aoMetadados();
    if (v.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) aoPoder();
    return () => {
      v.removeEventListener("loadedmetadata", aoMetadados);
      v.removeEventListener("canplay", aoPoder);
      v.removeEventListener("error", aoErro);
      v.removeEventListener("timeupdate", aoTempo);
      v.removeEventListener("ended", aoFim);
      pararVigia(v);
      v.pause();
      pronto.current = false;
      parar.current = null;
      setMovendo(false);
    };
  }, [modoVideo, src, video, chegar, conferir, pararVigia, irParaImagens]);

  return { etapa, destino, movendo, modoVideo, irPara };
}
