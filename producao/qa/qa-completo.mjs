#!/usr/bin/env node
// QA completo da Lasca (skill qa-crivo da CRIVO), num comando só:
//   1. testes e QA das imagens (producao/qa/qa-imagens.mjs);
//   2. build como no GitHub Pages (BASE_PATH=/crivo-demo-loja-skate/);
//   3. o build servido pelo vite preview e varrido pelo qa-tela em 320, 390, 768, 1024, 1440 e 1920 px,
//      mais 390 com movimento reduzido;
//   4. qa-infra na pasta dist, refeita na raiz (segredos, dependências, 404, robots, links, cabeçalhos, peso).
//      Depois do QA, a pasta dist fica com o build na raiz; rode npm run build com BASE_PATH para publicar.
//
//   npm run qa                         # tudo
//   npm run qa -- --sem-tela           # sem navegador (só testes, imagens, build e infraestrutura)
//   npm run qa -- --out <pasta>        # onde gravar os relatórios
//
// Os scripts qa-tela e qa-infra ficam na skill da CRIVO (.claude/skills/qa-crivo/scripts). Fora da pasta da CRIVO,
// aponte QA_CRIVO para essa pasta; sem ela, as etapas 3 e 4 são puladas com aviso.
// O relatório final para o responsável continua em ferramentas/qa/relatorios/demo-loja-skate/AAAA-MM-DD.md, com a parte de olho.
// Um trabalho pesado por vez: não rode junto com render do Blender.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const CRIVO = path.resolve(RAIZ, "..", "..");
const argv = process.argv.slice(2);
const flag = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const hoje = new Date().toISOString().slice(0, 10);
const OUT = path.resolve(flag("--out", existsSync(path.join(CRIVO, ".runtime")) ? path.join(CRIVO, ".runtime", `claude-${hoje}`, "qa-demo-loja-skate") : path.join(RAIZ, ".qa")));
const SKILL = process.env.QA_CRIVO ?? path.join(CRIVO, ".claude", "skills", "qa-crivo", "scripts");
const BASE = "/crivo-demo-loja-skate/";
const PORTA = Number(flag("--porta", "5191"));
mkdirSync(OUT, { recursive: true });

const env = { ...process.env, BASE_PATH: BASE, MSYS_NO_PATHCONV: "1" };
const etapas = [];
function rodar(nome, cmd, args, opcoes = {}) {
  console.log(`\n=== ${nome}`);
  const r = spawnSync(cmd, args, { cwd: RAIZ, env, stdio: "inherit", shell: process.platform === "win32" && cmd === "npm", ...opcoes });
  const codigo = r.status ?? 1;
  etapas.push({ nome, codigo });
  return codigo;
}

rodar("testes", "npm", ["test"]);
rodar("imagens", process.execPath, ["producao/qa/qa-imagens.mjs", "--out", OUT]);
const build = rodar("build", "npm", ["run", "build"]);

const temSkill = existsSync(path.join(SKILL, "qa-tela.mjs"));
if (!temSkill) console.log(`\n(qa-tela e qa-infra não encontrados em ${SKILL}: defina QA_CRIVO)`);

if (temSkill && build === 0 && !argv.includes("--sem-tela")) {
  const vite = path.join(RAIZ, "node_modules", "vite", "bin", "vite.js");
  const servidor = spawn(process.execPath, [vite, "preview", "--port", String(PORTA), "--strictPort"], { cwd: RAIZ, env, stdio: "ignore" });
  const url = `http://localhost:${PORTA}${BASE}`;
  let pronto = false;
  for (let i = 0; i < 60 && !pronto; i++) {
    try { pronto = (await fetch(url)).ok; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  if (!pronto) { console.log(`\no vite preview não respondeu em ${url}`); etapas.push({ nome: "tela", codigo: 1 }); }
  else {
    const args = [path.join(SKILL, "qa-tela.mjs"), "--url", url, "--rotas", "", "--larguras", "320,390,768,1024,1440,1920", "--out", path.join(OUT, "tela")];
    // código 1 é falha do navegador (tempo esgotado com o PC ocupado), não achado da tela: tenta mais uma vez
    if (rodar("tela", process.execPath, args) === 1) { etapas.pop(); rodar("tela (2ª tentativa)", process.execPath, args); }
  }
  servidor.kill();
}
if (temSkill && build === 0) {
  // o qa-infra confere os links a partir da raiz da pasta: com o subcaminho do GitHub Pages
  // (/crivo-demo-loja-skate/...) todo link pareceria quebrado. Refaz o build na raiz só para esta conferência.
  rodar("build na raiz (para conferir links)", "npm", ["run", "build"], { env: { ...env, BASE_PATH: "/" } });
  rodar("infraestrutura", process.execPath, [path.join(SKILL, "qa-infra.mjs"), "--projeto", RAIZ, "--saida-estatica", "dist", "--sem-build", "--out", path.join(OUT, "infra")]);
}

console.log(`\n=== Resumo (relatórios em ${OUT})`);
for (const e of etapas) console.log(`${e.codigo === 0 ? "passa" : e.codigo === 2 ? "BLOQUEIA" : "FALHOU"}  ${e.nome}`);
process.exit(etapas.some((e) => e.codigo !== 0) ? 2 : 0);
