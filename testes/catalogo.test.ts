import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogo } from "../src/dados/catalogo.ts";
import { PASSOS, opcoesDoPasso, LARGURAS } from "../src/logica/montador.ts";

const itens = catalogo.itens;

test("16 itens com ids únicos", () => {
  assert.equal(itens.length, 16);
  assert.equal(new Set(itens.map((i) => i.id)).size, itens.length);
});

test("preços inteiros e positivos, em centavos", () => {
  for (const i of itens) assert.ok(Number.isInteger(i.precoCentavos) && i.precoCentavos > 0, i.id);
  assert.ok(Number.isInteger(catalogo.parcelamento.minimoCentavos) && catalogo.parcelamento.minimoCentavos > 0);
});

test("tamanhoPadrao está entre os tamanhos", () => {
  for (const i of itens) {
    if (i.tamanhoPadrao === undefined) continue;
    assert.ok(i.tamanhos?.includes(i.tamanhoPadrao), `${i.id}: ${i.tamanhoPadrao}`);
    assert.ok(!(i.esgotado ?? []).includes(i.tamanhoPadrao), `${i.id}: padrão esgotado`);
  }
});

test("esgotado está entre os tamanhos", () => {
  for (const i of itens) for (const t of i.esgotado ?? []) assert.ok(i.tamanhos?.includes(t), `${i.id}: ${t}`);
  const comEsgotado = itens.filter((i) => (i.esgotado ?? []).length > 0).map((i) => i.id);
  assert.deepEqual(comEsgotado, ["shape-heelflip"]);
});

test("todo passo do montador tem opções e o padrão está entre elas", () => {
  assert.deepEqual(catalogo.montador.passos, PASSOS.map((p) => p.id));
  for (const p of PASSOS) {
    const opcoes = opcoesDoPasso(p.id);
    assert.ok(opcoes.length > 0, p.id);
    assert.ok(opcoes.some((o) => o.id === catalogo.montador.padrao[p.id]), `padrão de ${p.id}`);
  }
});

test("larguras de shape são as que o montador conhece e a tabela de truck cobre todas", () => {
  for (const s of itens.filter((i) => i.tipo === "shape")) {
    for (const t of s.tamanhos ?? []) assert.ok((LARGURAS as string[]).includes(t), `${s.id}: ${t}`);
  }
  for (const l of LARGURAS) {
    const n = Number.parseFloat(l);
    assert.equal(catalogo.tabelaTruck.filter((t) => n >= t.shapeDe && n <= t.shapeAte).length, 1, l);
    assert.ok(catalogo.medidasShape.some((m) => m.largura === n), `medidas de ${l}`);
  }
});

test("trucks vendem as medidas da tabela", () => {
  const medidas = catalogo.tabelaTruck.map((t) => `${t.truckMm} mm`);
  for (const t of itens.filter((i) => i.tipo === "truck")) assert.deepEqual(t.tamanhos, medidas, t.id);
});

test("filtros cobrem todos os tipos do catálogo", () => {
  const ids = new Set(catalogo.filtros.tipo.map((f) => f.id));
  for (const i of itens) assert.ok(ids.has(i.tipo), i.id);
  assert.ok(ids.has("tudo"));
  assert.ok(catalogo.filtros.preco.some((f) => f.id === "qualquer"));
});

test("textos do catálogo sem travessão", () => {
  const textos = itens.flatMap((i) => [i.nome, i.linha, i.estampa ?? "", i.avisoEsgotado ?? "", ...(i.specs ?? [])]);
  textos.push(...catalogo.filtros.tipo.map((f) => f.rotulo), ...catalogo.filtros.preco.map((f) => f.rotulo));
  for (const t of textos) assert.doesNotMatch(t, /[\u2013\u2014]/, t);
});
