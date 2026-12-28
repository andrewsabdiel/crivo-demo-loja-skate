#!/usr/bin/env node
// QA das imagens e vídeos da Lasca. Sem dependências: lê os cabeçalhos dos arquivos com o Node.
//
//   npm run qa:imagens                                   # confere public/ contra os manifestos
//   npm run qa:imagens -- --mestres <pasta de PNG>        # também os PNG do Blender antes da conversão
//   npm run qa:imagens -- --out <pasta>                   # grava qa-imagens.md e qa-imagens.json
//
// O que confere, com o mesmo critério do qa-crivo (bloqueia, corrigir, anotar):
//   - todo arquivo citado nos manifestos existe (src/dados/fotos.ts, src/montagem/etapas.ts, src/montagem/video.json);
//   - a largura real é a do nome do arquivo e a proporção é a declarada;
//   - foto marcada como transparente tem canal alfa (WebP e AVIF);
//   - peso: imagem acima de 400 KB anota, acima de 500 KB corrige; vídeo acima de 8 MB corrige;
//   - todo arquivo de public/midia tem a sua linha em FONTES.md (origem e licença, regra M04-14);
//   - arquivo em public/midia que nenhum manifesto cita (anota);
//   - com --mestres: PNG com alfa, peça inteira no quadro (sem encostar na borda) e com folga.
// Sai com código 2 se algum item bloqueia.

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { FOTOS, FOTOS_DROP, razao } from "../../src/dados/fotos.ts";
import { ETAPAS, LARGURAS, caminhoImagem } from "../../src/montagem/etapas.ts";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PUBLIC = path.join(RAIZ, "public");
const argv = process.argv.slice(2);
const flag = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const MESTRES = flag("--mestres", "");
const OUT = flag("--out", "");

const achados = [];
const nota = (nivel, regra, onde, detalhe) => achados.push({ nivel, regra, onde, detalhe });
const KB = 1024;

// ---------------------------------------------------------------- leitura dos cabeçalhos
function medirWebp(b) {
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return null;
  const tipo = b.toString("ascii", 12, 16);
  if (tipo === "VP8X") return { largura: 1 + b.readUIntLE(24, 3), altura: 1 + b.readUIntLE(27, 3), alfa: (b[20] & 0x10) !== 0 };
  if (tipo === "VP8L") {
    const v = b.readUInt32LE(21);
    return { largura: 1 + (v & 0x3fff), altura: 1 + ((v >> 14) & 0x3fff), alfa: ((v >> 28) & 1) === 1 };
  }
  if (tipo === "VP8 ") return { largura: b.readUInt16LE(26) & 0x3fff, altura: b.readUInt16LE(28) & 0x3fff, alfa: false };
  return null;
}

function medirAvif(b) {
  const i = b.indexOf("ispe");
  if (i < 0) return null;
  const cabeca = b.subarray(0, Math.min(b.length, 4096)).toString("latin1");
  return { largura: b.readUInt32BE(i + 8), altura: b.readUInt32BE(i + 12), alfa: cabeca.includes("auxiliary:alpha") };
}

function lerPng(arquivo) {
  const b = readFileSync(arquivo);
  if (b.toString("ascii", 1, 4) !== "PNG") return null;
  const largura = b.readUInt32BE(16), altura = b.readUInt32BE(20), prof = b[24], cor = b[25];
  const png = { largura, altura, alfa: cor === 4 || cor === 6, prof, cor };
  if (cor !== 6 || prof !== 8) return png;               // só RGBA de 8 bits é decodificado
  const partes = [];
  for (let p = 8; p < b.length; ) {
    const n = b.readUInt32BE(p), t = b.toString("ascii", p + 4, p + 8);
    if (t === "IDAT") partes.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const cru = inflateSync(Buffer.concat(partes));
  const linha = largura * 4, a = new Uint8Array(largura * altura);
  let ant = new Uint8Array(linha), cur = new Uint8Array(linha);
  for (let y = 0; y < altura; y++) {
    const f = cru[y * (linha + 1)], o = y * (linha + 1) + 1;
    for (let x = 0; x < linha; x++) {
      const r = cru[o + x], esq = x >= 4 ? cur[x - 4] : 0, cima = ant[x], diag = x >= 4 ? ant[x - 4] : 0;
      let v;
      if (f === 0) v = r;
      else if (f === 1) v = r + esq;
      else if (f === 2) v = r + cima;
      else if (f === 3) v = r + ((esq + cima) >> 1);
      else { const p = esq + cima - diag, pa = Math.abs(p - esq), pb = Math.abs(p - cima), pc = Math.abs(p - diag); v = r + (pa <= pb && pa <= pc ? esq : pb <= pc ? cima : diag); }
      cur[x] = v & 255;
    }
    for (let x = 0; x < largura; x++) a[y * largura + x] = cur[x * 4 + 3];
    [ant, cur] = [cur, ant];
  }
  png.mapaAlfa = a;
  return png;
}

// ---------------------------------------------------------------- o que os manifestos pedem
const pedidos = []; // { arquivo, largura?, proporcao?, transparente?, origem }
for (const [nomeMapa, mapa] of [["FOTOS", FOTOS], ["FOTOS_DROP", FOTOS_DROP]]) {
  for (const [id, f] of Object.entries(mapa)) {
    if (!f) continue;
    for (const w of f.larguras) for (const ext of ["avif", "webp"]) {
      pedidos.push({ arquivo: f[ext].replace("{w}", String(w)), largura: w, proporcao: f.proporcao, transparente: f.transparente, origem: `${nomeMapa}.${id}` });
    }
  }
}
const PROPORCAO_ETAPA = { pc: "16 / 10", cel: "4 / 5" };
for (const formato of Object.keys(LARGURAS)) {
  ETAPAS.forEach((etapa, i) => {
    for (const w of LARGURAS[formato]) for (const ext of ["avif", "webp"]) {
      pedidos.push({ arquivo: caminhoImagem(formato, i, w, ext), largura: w, proporcao: PROPORCAO_ETAPA[formato], origem: `montagem.${formato}.${etapa.id}` });
    }
  });
}
const video = JSON.parse(readFileSync(path.join(RAIZ, "src/montagem/video.json"), "utf8"));
for (const [formato, a] of Object.entries(video.arquivos ?? {})) if (a?.src) pedidos.push({ arquivo: a.src, origem: `video.${formato}` });

// ---------------------------------------------------------------- conferência dos arquivos pedidos
const vistos = new Set();
for (const p of pedidos) {
  if (vistos.has(p.arquivo)) continue;
  vistos.add(p.arquivo);
  const arq = path.join(PUBLIC, p.arquivo);
  if (!existsSync(arq)) { nota("bloqueia", "falta-arquivo", p.arquivo, `pedido por ${p.origem}`); continue; }
  const tamanho = statSync(arq).size, ext = path.extname(arq).slice(1);
  if (ext === "mp4" || ext === "webm") {
    if (tamanho > 8 * KB * KB) nota("corrigir", "video-pesado", p.arquivo, `${(tamanho / KB / KB).toFixed(1)} MB (teto 8 MB)`);
    continue;
  }
  if (tamanho > 500 * KB) nota("corrigir", "imagem-pesada", p.arquivo, `${Math.round(tamanho / KB)} KB (teto 500 KB)`);
  else if (tamanho > 400 * KB) nota("anotar", "imagem-pesada", p.arquivo, `${Math.round(tamanho / KB)} KB (alvo 400 KB)`);
  const b = readFileSync(arq);
  const m = ext === "webp" ? medirWebp(b) : ext === "avif" ? medirAvif(b) : null;
  if (!m) { nota("corrigir", "formato", p.arquivo, "cabeçalho não reconhecido"); continue; }
  if (p.largura && m.largura !== p.largura) nota("bloqueia", "largura", p.arquivo, `tem ${m.largura} px, o nome diz ${p.largura}`);
  if (p.proporcao) {
    const esperada = razao(p.proporcao), real = m.largura / m.altura;
    if (Math.abs(real / esperada - 1) > 0.015) nota("corrigir", "proporcao", p.arquivo, `${m.largura}x${m.altura} (${real.toFixed(3)}), esperado ${p.proporcao}`);
  }
  if (p.transparente && !m.alfa) nota("corrigir", "sem-transparencia", p.arquivo, "foto marcada como transparente sem canal alfa");
}

// ---------------------------------------------------------------- FONTES.md e arquivos soltos
function listar(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listar(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}
const fontesMd = existsSync(path.join(RAIZ, "FONTES.md")) ? readFileSync(path.join(RAIZ, "FONTES.md"), "utf8") : "";
if (!fontesMd) nota("bloqueia", "sem-fontes", "FONTES.md", "o registro de origem das imagens não existe");
const padroes = [...fontesMd.matchAll(/^\|\s*`([^`]+)`/gm)].map((m) => new RegExp("^" + m[1].replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*") + "$"));
for (const arq of listar(path.join(PUBLIC, "midia"))) {
  const rel = path.relative(PUBLIC, arq).split(path.sep).join("/");
  if (/(^|\/)(desktop\.ini|\.DS_Store|Thumbs\.db)$/i.test(rel)) continue;
  if (!padroes.some((r) => r.test(rel))) nota("bloqueia", "sem-origem", rel, "sem linha em FONTES.md");
  if (!vistos.has(rel)) nota("anotar", "sem-uso", rel, "nenhum manifesto cita este arquivo");
}

// ---------------------------------------------------------------- PNG mestres (antes da conversão)
if (MESTRES) {
  for (const arq of listar(path.resolve(MESTRES)).filter((a) => a.toLowerCase().endsWith(".png"))) {
    const nome = path.relative(path.resolve(MESTRES), arq).split(path.sep).join("/");
    const png = lerPng(arq);
    if (!png) { nota("corrigir", "formato", nome, "não é PNG"); continue; }
    if (!png.alfa) { nota("anotar", "mestre-sem-alfa", nome, "PNG sem transparência (ok para foto de fundo, não para foto de produto)"); continue; }
    if (!png.mapaAlfa) { nota("anotar", "mestre-nao-lido", nome, `PNG de ${png.prof} bits, cor ${png.cor}: só RGBA de 8 bits é medido`); continue; }
    // a peça é o que é quase opaco; a sombra guardada no chão é translúcida e pode passar da borda
    const { largura: W, altura: H, mapaAlfa: a } = png;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[y * W + x] > 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { nota("bloqueia", "mestre-vazio", nome, "nenhum pixel opaco"); continue; }
    const folga = Math.min(x0, y0, W - 1 - x1, H - 1 - y1) / Math.min(W, H);
    if (folga <= 0) nota("corrigir", "peca-cortada", nome, `a peça encosta na borda (caixa ${x0},${y0} a ${x1},${y1} em ${W}x${H})`);
    else if (folga < 0.03) nota("anotar", "pouca-folga", nome, `folga de ${(folga * 100).toFixed(1)}% até a borda`);
    const ocupa = ((x1 - x0 + 1) * (y1 - y0 + 1)) / (W * H);
    if (ocupa < 0.2) nota("anotar", "peca-pequena", nome, `a peça ocupa ${(ocupa * 100).toFixed(0)}% do quadro`);
  }
}

// ---------------------------------------------------------------- relatório
const conta = (n) => achados.filter((a) => a.nivel === n).length;
const resumo = `QA das imagens: ${conta("bloqueia")} bloqueia, ${conta("corrigir")} corrigir, ${conta("anotar")} anotar (${vistos.size} arquivos pedidos pelos manifestos${MESTRES ? ", mestres em " + MESTRES : ""})`;
const ordem = { bloqueia: 0, corrigir: 1, anotar: 2 };
const linhas = achados.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]).map((a) => `| ${a.nivel} | ${a.regra} | \`${a.onde}\` | ${a.detalhe} |`);
const md = `# ${resumo}\n\n${linhas.length ? "| Nível | Regra | Arquivo | Detalhe |\n|---|---|---|---|\n" + linhas.join("\n") : "Nada a apontar."}\n`;
if (OUT) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, "qa-imagens.md"), md);
  writeFileSync(path.join(OUT, "qa-imagens.json"), JSON.stringify({ resumo, achados }, null, 2));
}
console.log(md);
process.exit(conta("bloqueia") ? 2 : 0);
