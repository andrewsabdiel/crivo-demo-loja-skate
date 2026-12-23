import { test } from "node:test";
import assert from "node:assert/strict";
import { criarPlano, etapaDaRolagem } from "../src/montagem/plano.ts";
import dados from "../src/montagem/video.json" with { type: "json" };

const p = criarPlano(dados);
test("posições nas paradas", () => {
  assert.equal(p.posicao(0), 0); assert.equal(p.posicao(105), 2); assert.equal(p.posicao(255), 5);
  assert.equal(p.posicao(406), 2); assert.equal(p.posicao(256), 5); assert.equal(p.posicao(511), 0);
});
test("avançar na ida segue sem buscar", () => {
  assert.deepEqual(p.planejar(45, 2), { acao: "tocar", buscar: null, parar: 105, velocidade: 1 });
});
test("voltar a partir da ida busca o espelho", () => {
  assert.deepEqual(p.planejar(105, 1), { acao: "tocar", buscar: 406, parar: 466, velocidade: 1 });
});
test("avançar a partir da volta busca o espelho", () => {
  assert.deepEqual(p.planejar(466, 2), { acao: "tocar", buscar: 45, parar: 105, velocidade: 1 });
});
test("voltar na volta segue", () => {
  assert.deepEqual(p.planejar(406, 1), { acao: "tocar", buscar: null, parar: 466, velocidade: 1 });
});
test("duas etapas tocam 2x, três saltam", () => {
  const t = p.planejar(0, 2); assert.equal(t.acao, "tocar"); assert.equal((t as any).velocidade, 2);
  assert.deepEqual(p.planejar(0, 5), { acao: "saltar", quadro: 255 });
});
test("parado no alvo não faz nada", () => { assert.deepEqual(p.planejar(150, 3), { acao: "nada" }); });
test("no meio do trecho, inverte", () => {
  const t = p.planejar(75, 1) as any; // entre 45 e 105, indo para trás
  assert.equal(t.buscar, 511 - 75); assert.equal(t.parar, 466);
});
test("rolagem", () => {
  assert.equal(etapaDaRolagem(0, 6, 1), 0);
  assert.equal(etapaDaRolagem(0.2 * 0.1, 6, 1), 0);
  assert.equal(etapaDaRolagem(0.2 * 0.2, 6, 1), 1);
  assert.equal(etapaDaRolagem(0.2 * 0.9, 6, -1), 1);
  assert.equal(etapaDaRolagem(0.2 * 0.8, 6, -1), 0);
  assert.equal(etapaDaRolagem(1, 6, 1), 5);
});
