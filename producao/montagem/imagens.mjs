#!/usr/bin/env node
// Imagens paradas da montagem rolada: PNG do Blender -> AVIF + WebP em cada largura de src/montagem/etapas.ts.
//
// Uso (da raiz do projeto, Node 24, que lê o etapas.ts direto):
//   node producao/montagem/imagens.mjs                       # render final: blender/render/paradas/{pc,cel}-qNNNN.png
//   node producao/montagem/imagens.mjs --formatos pc         # só um formato
//   node producao/montagem/imagens.mjs --origem previa       # reserva: quadros 640x400 da prévia (pc e cel recortado em 4:5)
//   node producao/montagem/imagens.mjs --entrada <pasta>     # outra pasta de PNG com o mesmo padrão de nome
//   node producao/montagem/imagens.mjs --recorte cel=0.15,0.25,0.70
//        recorte antes de reduzir, em frações da imagem de origem: x, y e largura (a altura sai da proporção).
//        Provisório: a câmera "cel" da cena de 22/12/2026 deixa o skate pequeno; sem --recorte quando a câmera for corrigida.
//
// Rodado em 22/12/2026 (render das 6 paradas, 48 amostras, escala 1.0):
//   node producao/montagem/imagens.mjs --formatos pc
//   node producao/montagem/imagens.mjs --formatos cel --recorte "cel=0.17,0.22,0.62"
//
// Saída: public/<caminhoImagem(formato, indice, largura, ext)>, com indice = posição da etapa em ETAPAS (0 a 5).
// Cada arquivo deve ficar abaixo de --teto KB (padrão 400): se passar, o script recodifica mais leve.
// Antes de rodar: TEMP e TMP em E:\CRIVO-LOCAL\tmp (regra da CRIVO). Um trabalho pesado por vez; ffmpeg com 4 threads.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ETAPAS, LARGURAS, caminhoImagem } from "../../src/montagem/etapas.ts";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "..", "..");
const BLENDER = "E:/MEUS PROJETOS/CRIVO/referencias/vitrine-demos/entradas/footshop-loja-tenis-3d/blender";

const argv = process.argv.slice(2);
const arg = (nome, padrao) => (argv.includes(nome) ? argv[argv.indexOf(nome) + 1] : padrao);

const origem = arg("--origem", "render"); // render | previa
const formatos = arg("--formatos", "pc,cel").split(",");
const teto = Number(arg("--teto", "400")) * 1024;
const entrada = arg("--entrada", origem === "previa" ? path.join(BLENDER, "render/previa-anim/pc") : path.join(BLENDER, "render/paradas"));
const saidaBase = arg("--saida", path.join(RAIZ, "public"));
/** --recorte "cel=x,y,l;pc=x,y,l" em frações da origem. */
const recortes = Object.fromEntries(
  (arg("--recorte", "") || "").split(";").filter(Boolean).map((r) => {
    const [f, v] = r.split("=");
    return [f, v.split(",").map(Number)];
  }),
);

/** PNG de origem da etapa i no formato f. */
function fonte(formato, etapa) {
  const q = String(etapa.quadro).padStart(4, "0");
  return origem === "previa" ? path.join(entrada, `q${q}.png`) : path.join(entrada, `${formato}-q${q}.png`);
}

/** Proporção de cada formato (largura / altura): pc 16:10, cel 4:5. */
const PROPORCAO = { pc: 16 / 10, cel: 4 / 5 };

function ffmpeg(args) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "inherit", "inherit"] });
  if (r.status !== 0) throw new Error(`ffmpeg falhou: ${args.join(" ")}`);
}

/** Filtro: recorta no centro para a proporção do formato (só muda algo na reserva da prévia) e reduz com lanczos. */
function filtro(formato, largura) {
  const altura = Math.round(largura / PROPORCAO[formato] / 2) * 2;
  const p = PROPORCAO[formato];
  const r = recortes[formato];
  const corte = r
    ? `crop='iw*${r[2]}':'iw*${r[2]}/${p}':'iw*${r[0]}':'ih*${r[1]}'`
    : `crop='min(iw,ih*${p})':'min(ih,iw/${p})'`;
  return `${corte},scale=${largura}:${altura}:flags=lanczos`;
}

function avif(png, formato, largura, destino, crf) {
  ffmpeg([
    "-i", png, "-vf", `${filtro(formato, largura)},format=yuv420p`, "-frames:v", "1",
    "-c:v", "libaom-av1", "-still-picture", "1", "-crf", String(crf), "-cpu-used", "4", "-threads", "4",
    "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-colorspace", "bt709", "-color_range", "tv",
    destino,
  ]);
}

function webp(png, formato, largura, destino, qualidade) {
  ffmpeg(["-i", png, "-vf", filtro(formato, largura), "-frames:v", "1", "-c:v", "libwebp", "-quality", String(qualidade), "-compression_level", "6", destino]);
}

const relatorio = [];
for (const formato of formatos) {
  if (!LARGURAS[formato]) throw new Error(`Formato desconhecido: ${formato}`);
  ETAPAS.forEach((etapa, indice) => {
    const png = fonte(formato, etapa);
    if (!existsSync(png)) throw new Error(`Falta o PNG da etapa ${etapa.id} (${formato}): ${png}`);
    for (const largura of LARGURAS[formato]) {
      for (const ext of ["avif", "webp"]) {
        const destino = path.join(saidaBase, caminhoImagem(formato, indice, largura, ext));
        mkdirSync(path.dirname(destino), { recursive: true });
        // tenta a qualidade padrão e, se passar do teto, desce em degraus
        const degraus = ext === "avif" ? [30, 34, 38, 42] : [80, 72, 64, 56];
        let tamanho = 0;
        for (const q of degraus) {
          if (ext === "avif") avif(png, formato, largura, destino, q);
          else webp(png, formato, largura, destino, q);
          tamanho = statSync(destino).size;
          if (tamanho <= teto) break;
        }
        relatorio.push({ arquivo: path.relative(saidaBase, destino).replaceAll("\\", "/"), kb: Math.round(tamanho / 1024) });
        if (tamanho > teto) console.warn(`ACIMA DO TETO: ${destino} (${Math.round(tamanho / 1024)} KB)`);
      }
    }
  });
}

for (const r of relatorio) console.log(`${String(r.kb).padStart(5)} KB  ${r.arquivo}`);
console.log(`${relatorio.length} arquivos, maior ${Math.max(...relatorio.map((r) => r.kb))} KB, origem ${origem} (${entrada})${Object.keys(recortes).length ? `, recorte ${arg("--recorte")}` : ""}`);
