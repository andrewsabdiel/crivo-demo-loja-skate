import { test } from "node:test";
import assert from "node:assert/strict";
import { sacola, sacolaVazia, totalCentavos, quantidadeTotal, chaveDe, QUANTIDADE_MAXIMA, noLimite, type EstadoSacola } from "../src/logica/sacola.ts";
import { formatarReais } from "../src/logica/dinheiro.ts";

const shape = { itemId: "shape-kickflip", nome: "Shape Kickflip", tamanho: "8.0", precoCentavos: 23990 };
const lixa = { itemId: "lixa-ollie", nome: "Lixa Ollie", precoCentavos: 5490 };
const bone = { itemId: "bone-nollie", nome: "Boné Nollie", tamanho: "Único", precoCentavos: 13990 };

function com(...linhas: (typeof shape | typeof lixa | typeof bone)[]): EstadoSacola {
  return linhas.reduce<EstadoSacola>((e, linha) => sacola(e, { tipo: "adicionar", linha }), sacolaVazia);
}

test("adicionar o mesmo item e tamanho soma na mesma linha", () => {
  const e = com(shape, shape);
  assert.equal(e.linhas.length, 1);
  assert.equal(e.linhas[0].chave, chaveDe("shape-kickflip", "8.0"));
  assert.equal(e.linhas[0].quantidade, 2);
});

test("tamanho diferente vira outra linha", () => {
  const e = sacola(com(shape), { tipo: "adicionar", linha: { ...shape, tamanho: "8.25" } });
  assert.equal(e.linhas.length, 2);
});

test("quantidade não passa de 9, somando ou definindo", () => {
  let e = sacola(sacolaVazia, { tipo: "adicionar", linha: { ...shape, quantidade: 7 } });
  e = sacola(e, { tipo: "adicionar", linha: { ...shape, quantidade: 5 } });
  assert.equal(e.linhas[0].quantidade, QUANTIDADE_MAXIMA);
  e = sacola(e, { tipo: "quantidade", chave: e.linhas[0].chave, quantidade: 42 });
  assert.equal(e.linhas[0].quantidade, 9);
  const nova = sacola(sacolaVazia, { tipo: "adicionar", linha: { ...lixa, quantidade: 12 } });
  assert.equal(nova.linhas[0].quantidade, 9);
});

test("quantidade 0 remove a linha e guarda para desfazer", () => {
  const e = sacola(com(shape, lixa), { tipo: "quantidade", chave: chaveDe("shape-kickflip", "8.0"), quantidade: 0 });
  assert.deepEqual(e.linhas.map((l) => l.itemId), ["lixa-ollie"]);
  assert.equal(e.removida?.posicao, 0);
});

test("remover e desfazer devolve a linha na mesma posição", () => {
  const antes = com(shape, lixa, bone);
  const sem = sacola(antes, { tipo: "remover", chave: "lixa-ollie" });
  assert.deepEqual(sem.linhas.map((l) => l.itemId), ["shape-kickflip", "bone-nollie"]);
  const volta = sacola(sem, { tipo: "desfazer" });
  assert.deepEqual(volta.linhas, antes.linhas);
  assert.equal(volta.removida, undefined);
  // Desfazer de novo não faz nada.
  assert.deepEqual(sacola(volta, { tipo: "desfazer" }), volta);
});

test("remover chave inexistente não muda nada", () => {
  const e = com(shape);
  assert.equal(sacola(e, { tipo: "remover", chave: "nada" }), e);
});

test("total e quantidade somam preço vezes quantidade", () => {
  let e = com(shape, shape, lixa);
  assert.equal(totalCentavos(e), 23990 * 2 + 5490);
  assert.equal(quantidadeTotal(e), 3);
  assert.equal(formatarReais(totalCentavos(e)), "R$ 534,70");
  e = sacola(e, { tipo: "esvaziar" });
  assert.equal(totalCentavos(e), 0);
  assert.equal(quantidadeTotal(e), 0);
});

test("formatarReais usa espaço normal", () => {
  assert.equal(formatarReais(82450), "R$ 824,50");
  assert.equal(formatarReais(105450), "R$ 1.054,50");
});

test("noLimite avisa só na linha que já tem 9, separando por tamanho", () => {
  const e = sacola(com(lixa), { tipo: "adicionar", linha: { ...shape, quantidade: 9 } });
  assert.equal(noLimite(e, shape.itemId, "8.0"), true);
  assert.equal(noLimite(e, shape.itemId, "8.25"), false);
  assert.equal(noLimite(e, lixa.itemId), false);
  assert.equal(noLimite(sacolaVazia, shape.itemId, "8.0"), false);
});
