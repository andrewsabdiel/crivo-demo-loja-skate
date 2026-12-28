import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogo, item } from "../src/dados/catalogo.ts";
import type { Item } from "../src/dados/tipos.ts";
import { filtrarItens, contarPorTipo, contarPorPreco, esgotado, cabeNoPreco, tamanhoInicial } from "../src/logica/filtros.ts";

const itens = catalogo.itens;
const ids = (lista: Item[]) => lista.map((i) => i.id);

test("tipo: Tudo mostra os 16 itens", () => {
  assert.equal(filtrarItens(itens, "tudo", "qualquer").length, 16);
});

test("tipo: cada filtro mostra só o seu tipo, com as contagens do escopo", () => {
  const esperado = { tudo: 16, shape: 4, truck: 2, roda: 2, peca: 3, tenis: 2, roupa: 3 };
  assert.deepEqual(contarPorTipo(itens, "qualquer"), esperado);
  for (const [tipo, n] of Object.entries(esperado)) {
    const lista = filtrarItens(itens, tipo as keyof typeof esperado, "qualquer");
    assert.equal(lista.length, n, tipo);
    if (tipo !== "tudo") assert.ok(lista.every((i) => i.tipo === tipo), tipo);
  }
  assert.deepEqual(ids(filtrarItens(itens, "peca", "qualquer")), ["lixa-ollie", "rolamentos-fakie", "parafina-boardslide"]);
});

test("preço: bordas das faixas (10000, 10001, 30000, 30001)", () => {
  assert.equal(cabeNoPreco(10000, "ate100"), true);
  assert.equal(cabeNoPreco(10001, "ate100"), false);
  assert.equal(cabeNoPreco(10000, "100a300"), false);
  assert.equal(cabeNoPreco(10001, "100a300"), true);
  assert.equal(cabeNoPreco(30000, "100a300"), true);
  assert.equal(cabeNoPreco(30001, "100a300"), false);
  assert.equal(cabeNoPreco(30000, "acima300"), false);
  assert.equal(cabeNoPreco(30001, "acima300"), true);
  assert.equal(cabeNoPreco(1, "qualquer"), true);
  assert.equal(cabeNoPreco(1, "id-que-nao-existe"), true);
});

test("preço: bordas aplicadas a itens", () => {
  const falso = (id: string, precoCentavos: number): Item => ({ id, tipo: "peca", nome: id, precoCentavos, linha: "" });
  const lista = [falso("a", 10000), falso("b", 10001), falso("c", 30000), falso("d", 30001)];
  assert.deepEqual(ids(filtrarItens(lista, "tudo", "ate100")), ["a"]);
  assert.deepEqual(ids(filtrarItens(lista, "tudo", "100a300")), ["b", "c"]);
  assert.deepEqual(ids(filtrarItens(lista, "tudo", "acima300")), ["d"]);
  assert.deepEqual(ids(filtrarItens(lista, "tudo", "qualquer")), ["a", "b", "c", "d"]);
});

test("preço: contagens do catálogo batem com o escopo (3, 9, 4)", () => {
  assert.deepEqual(contarPorPreco(itens, "tudo"), { qualquer: 16, ate100: 3, "100a300": 9, acima300: 4 });
  assert.deepEqual(contarPorTipo(itens, "ate100"), { tudo: 3, shape: 0, truck: 0, roda: 0, peca: 3, tenis: 0, roupa: 0 });
  assert.deepEqual(contarPorTipo(itens, "acima300"), { tudo: 4, shape: 0, truck: 1, roda: 0, peca: 0, tenis: 2, roupa: 1 });
});

test("tipo e preço juntos; sem resultado dá lista vazia", () => {
  assert.deepEqual(ids(filtrarItens(itens, "truck", "acima300")), ["truck-crooked"]);
  assert.deepEqual(filtrarItens(itens, "shape", "ate100"), []);
  assert.equal(contarPorTipo(itens, "ate100").shape, 0);
});

test("esgotado: Heelflip só em 8.5", () => {
  const heel = item("shape-heelflip");
  assert.equal(esgotado(heel, "8.5"), true);
  assert.equal(esgotado(heel, "8.0"), false);
  assert.equal(esgotado(heel), false, "o item continua à venda nas outras larguras");
  assert.equal(esgotado(item("shape-kickflip"), "8.5"), false);
  assert.equal(esgotado(item("bone-nollie")), false);
  const tudoFora: Item = { ...heel, esgotado: [...(heel.tamanhos ?? [])] };
  assert.equal(esgotado(tudoFora), true);
});

test("tamanhoInicial: padrão, único ou nenhum", () => {
  assert.equal(tamanhoInicial(item("shape-heelflip")), "8.0");
  assert.equal(tamanhoInicial(item("shape-tre-flip")), "8.25");
  assert.equal(tamanhoInicial(item("bone-nollie")), "Único");
  assert.equal(tamanhoInicial(item("tenis-no-comply")), undefined);
  assert.equal(tamanhoInicial({ ...item("shape-heelflip"), tamanhoPadrao: "8.5" }), undefined);
});
