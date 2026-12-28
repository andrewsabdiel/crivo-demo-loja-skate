#!/usr/bin/env node
// Vídeo "ida e volta" da montagem rolada (técnica em pesquisas/realista-2026-12-21/tecnica.md):
// os N quadros da animação seguidos dos mesmos N invertidos, H.264 yuv420p, sem áudio, +faststart,
// com quadro-chave IDR forçado em cada parada nas duas metades. Também grava src/montagem/video.json.
//
// Uso (da raiz do projeto, Node 24, que lê o etapas.ts direto):
//   node producao/montagem/video.mjs                                   # prévia 640x400 para pc e cel (provisório)
//   node producao/montagem/video.mjs --formato pc --quadros <pasta> --largura 1920 --altura 1200
//   node producao/montagem/video.mjs --formato cel --quadros <pasta> --largura 960 --altura 1200
//   opções: --padrao q%04d.png  --inicio 1  --fps 30  --crf 23  --preset slow  --teto 1.5 (MB)  --tambem cel
//
// Os quadros vêm do render "--anim" do Blender (render/<formato>/qNNNN.png, 1-based). As paradas são os
// quadros de ETAPAS em src/montagem/etapas.ts. O filtro reverse guarda a metade de ida na memória
// (uns 900 MB a 1920x1200): rodar com o PC livre, um trabalho pesado por vez, ffmpeg com 4 threads.
// Antes de rodar: TEMP e TMP em E:\CRIVO-LOCAL\tmp (regra da CRIVO).

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ETAPAS } from "../../src/montagem/etapas.ts";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "..", "..");
const BLENDER = "E:/MEUS PROJETOS/CRIVO/referencias/vitrine-demos/entradas/footshop-loja-tenis-3d/blender";

const argv = process.argv.slice(2);
const arg = (nome, padrao) => (argv.includes(nome) ? argv[argv.indexOf(nome) + 1] : padrao);

const formato = arg("--formato", "pc");
const pastaQuadros = arg("--quadros", path.join(BLENDER, "render/previa-anim/pc"));
const padrao = arg("--padrao", "q%04d.png");
const inicio = Number(arg("--inicio", "1"));
const largura = Number(arg("--largura", "640"));
const altura = Number(arg("--altura", "400"));
const fps = Number(arg("--fps", "30"));
const crf = Number(arg("--crf", "23"));
const preset = arg("--preset", "slow");
const tetoMB = Number(arg("--teto", "1.5"));
const tambem = arg("--tambem", formato === "pc" && !argv.includes("--formato") ? "cel" : "").split(",").filter(Boolean);
const nomeArquivo = arg("--nome", `montagem-${formato}-${largura}.mp4`);
const saida = path.join(RAIZ, "public/midia/montagem", nomeArquivo);
const json = path.join(RAIZ, "src/montagem/video.json");

// quantos quadros existem a partir de --inicio
const prefixo = padrao.split("%")[0];
const arquivos = readdirSync(pastaQuadros).filter((n) => n.startsWith(prefixo) && n.endsWith(".png"));
const N = arquivos.length;
const ultimo = Math.max(...ETAPAS.map((e) => e.quadro));
if (N < ultimo - inicio + 1) throw new Error(`Só ${N} quadros em ${pastaQuadros}; a última parada é o quadro ${ultimo}.`);

// índices 0-based das paradas na metade de ida e o espelho na volta (mesmo desenho)
const TOTAL = 2 * N;
const ida = ETAPAS.map((e) => e.quadro - inicio);
const volta = ida.map((q) => TOTAL - 1 - q);
const chaves = [...new Set([...ida, ...volta])].sort((a, b) => a - b);
const expr = "expr:" + chaves.map((q) => `eq(n,${q})`).join("+");

const COR = "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p";
mkdirSync(path.dirname(saida), { recursive: true });
const args = [
  "-hide_banner", "-loglevel", "error", "-y",
  "-framerate", String(fps), "-start_number", String(inicio), "-i", path.join(pastaQuadros, padrao),
  "-filter_complex", `[0:v]scale=${largura}:${altura}:flags=lanczos,${COR},split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0[v]`,
  "-map", "[v]", "-an", "-c:v", "libx264", "-preset", preset, "-crf", String(crf), "-profile:v", "high", "-pix_fmt", "yuv420p",
  "-g", String(TOTAL + 1), "-keyint_min", String(TOTAL + 1), "-sc_threshold", "0", "-forced-idr", "1", "-force_key_frames", expr,
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
  "-threads", "4", "-movflags", "+faststart", saida,
];
const r = spawnSync("ffmpeg", args, { stdio: ["ignore", "inherit", "inherit"] });
if (r.status !== 0) throw new Error("ffmpeg falhou");

// conferência: os quadros-chave precisam cair exatamente nas paradas
const p = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "frame=key_frame", "-of", "csv=p=0", saida], { encoding: "utf8" });
const linhas = p.stdout.trim().split(/\r?\n/);
const achadas = linhas.map((l, i) => (l.trim().startsWith("1") ? i : -1)).filter((i) => i >= 0);
const tamanhoMB = statSync(saida).size / 1024 / 1024;
console.log(`${path.relative(RAIZ, saida)}: ${linhas.length} quadros, ${tamanhoMB.toFixed(2)} MB`);
console.log(`quadros-chave esperados: ${chaves.join(" ")}`);
console.log(`quadros-chave no arquivo: ${achadas.join(" ")}`);
if (linhas.length !== TOTAL) console.warn(`ATENÇÃO: esperava ${TOTAL} quadros.`);
if (chaves.some((q) => !achadas.includes(q))) console.warn("ATENÇÃO: falta quadro-chave numa parada.");
if (tamanhoMB > tetoMB) console.warn(`ATENÇÃO: acima de ${tetoMB} MB; tente --crf ${crf + 2}.`);

// video.json: tempos em segundos do início de cada quadro (o componente soma 1/4 de quadro ao buscar)
const tempo = (q) => Number((q / fps).toFixed(4));
const atual = existsSync(json) ? JSON.parse(readFileSync(json, "utf8")) : {};
const arquivo = { src: `midia/montagem/${nomeArquivo}`, largura, altura };
const dados = {
  _sobre: "Gerado por producao/montagem/video.mjs. Vídeo ida e volta: metade de ida (quadros 0 a N-1) e a mesma sequência invertida (N a 2N-1). Tempos em segundos, no início do quadro.",
  fps,
  quadrosPorMetade: N,
  duracaoMetade: Number((N / fps).toFixed(4)),
  duracaoTotal: Number((TOTAL / fps).toFixed(4)),
  paradas: {
    ida: { quadros: ida, tempos: ida.map(tempo) },
    volta: { quadros: volta, tempos: volta.map(tempo) },
  },
  arquivos: { ...(atual.arquivos ?? {}), [formato]: arquivo, ...Object.fromEntries(tambem.map((f) => [f, arquivo])) },
};
writeFileSync(json, JSON.stringify(dados, null, 2) + "\n");
console.log(`gravado ${path.relative(RAIZ, json)} (${[formato, ...tambem].join(", ")})`);
