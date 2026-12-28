import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PASSOS, montagemPadrao, truckIndicado, mudarLargura, mudarTruckMm, avisoTruck, textoTruckIndicado, textoTrocarTruck,
  opcoesDoPasso, totalAte, totalMontagem, etiquetaCaixa, linhaDaMontagem, parcelamento, escolher, trocarShape,
  largurasDoShape, rodaTamanhoDe, avisoMontagemAdicionada, pecasDaMontagem, type Montagem,
} from "../src/logica/montador.ts";
import { catalogo } from "../src/dados/catalogo.ts";
import { sacola, sacolaVazia, totalCentavos } from "../src/logica/sacola.ts";

const TRAVESSAO = /[\u2013\u2014]/;

test("montagem padrão do catálogo", () => {
  assert.deepEqual(montagemPadrao(), {
    shapeId: "shape-kickflip",
    largura: "8.0",
    lixaId: "lixa-ollie",
    truckId: "truck-50-50",
    truckMm: 139,
    rodaId: "rodas-manual",
    rodaTamanho: "52 mm 101A",
    rolamentoId: "rolamentos-fakie",
  });
});

test("montagem com o shape do Drop mantém a largura quando ela existe", () => {
  const m = montagemPadrao("shape-tre-flip");
  assert.equal(m.shapeId, "shape-tre-flip");
  assert.equal(m.largura, "8.0");
  assert.equal(m.truckMm, 139);
});

test("trocar para um shape sem a largura atual usa a largura padrão dele e ajusta o truck", () => {
  const estreito = mudarLargura(montagemPadrao(), "7.75");
  const tre = trocarShape(estreito, "shape-tre-flip");
  assert.equal(tre.largura, "8.25");
  assert.equal(tre.truckMm, 149);
  const heel = trocarShape(mudarLargura(montagemPadrao(), "8.5"), "shape-heelflip");
  assert.equal(heel.largura, "8.0", "Heelflip 8.5 está esgotado");
});

test("larguras disponíveis por shape", () => {
  assert.deepEqual(largurasDoShape("shape-kickflip"), ["7.75", "8.0", "8.25", "8.5"]);
  assert.deepEqual(largurasDoShape("shape-heelflip"), ["7.75", "8.0", "8.25"]);
  assert.deepEqual(largurasDoShape("shape-tre-flip"), ["8.0", "8.25", "8.5"]);
});

test("truck indicado pela tabela: 139 até 8.125, 149 de 8.25 a 8.6", () => {
  assert.equal(truckIndicado("7.75"), 139);
  assert.equal(truckIndicado("8.0"), 139);
  assert.equal(truckIndicado("8.25"), 149);
  assert.equal(truckIndicado("8.5"), 149);
});

test("mudarLargura ajusta o truck e não muda o resto", () => {
  const m = montagemPadrao();
  const largo = mudarLargura(m, "8.25");
  assert.equal(largo.largura, "8.25");
  assert.equal(largo.truckMm, 149);
  assert.deepEqual({ ...largo, largura: m.largura, truckMm: m.truckMm }, m);
  assert.equal(mudarLargura(largo, "7.75").truckMm, 139);
  assert.equal(m.largura, "8.0", "a montagem original não é alterada");
});

test("aviso de truck com o texto exato do escopo", () => {
  const forcado = mudarTruckMm(mudarLargura(montagemPadrao(), "8.5"), 139);
  assert.equal(avisoTruck(forcado), 'Esse truck fica estreito para um shape de 8.5".');
  assert.equal(textoTrocarTruck(forcado), "Trocar para 149 mm");
  const largo = mudarTruckMm(montagemPadrao(), 149);
  assert.equal(avisoTruck(largo), 'Esse truck fica largo para um shape de 8.0".');
  assert.equal(avisoTruck(montagemPadrao()), null);
  assert.equal(avisoTruck(mudarLargura(montagemPadrao(), "8.5")), null);
  assert.equal(textoTruckIndicado(mudarLargura(montagemPadrao(), "8.25")), 'Truck 149 mm, na medida do seu shape de 8.25".');
});

test("opções de cada passo vêm do catálogo", () => {
  assert.deepEqual(opcoesDoPasso("shape").map((i) => i.id), ["shape-kickflip", "shape-heelflip", "shape-pop-shove-it", "shape-tre-flip"]);
  assert.deepEqual(opcoesDoPasso("lixa").map((i) => i.id), ["lixa-ollie"]);
  assert.deepEqual(opcoesDoPasso("truck").map((i) => i.id), ["truck-50-50", "truck-crooked"]);
  assert.deepEqual(opcoesDoPasso("roda").map((i) => i.id), ["rodas-manual", "rodas-powerslide"]);
  assert.deepEqual(opcoesDoPasso("rolamento").map((i) => i.id), ["rolamentos-fakie"]);
});

test("rodas guardam diâmetro em tamanhos e dureza em specs", () => {
  assert.equal(rodaTamanhoDe("rodas-manual"), "52 mm 101A");
  assert.equal(rodaTamanhoDe("rodas-powerslide"), "54 mm 99A");
  assert.equal(escolher(montagemPadrao(), "roda", "rodas-powerslide").rodaTamanho, "54 mm 99A");
});

test("total acumulado por passo na montagem padrão", () => {
  const m = montagemPadrao();
  assert.deepEqual(PASSOS.map((p) => totalAte(m, p.id)), [23990, 29480, 57470, 73460, 82450]);
  assert.equal(totalMontagem(m), 82450);
  assert.equal(totalMontagem(m), catalogo.montador.totalPadraoCentavos);
});

test("caminho da apresentação: Kickflip 8.25 com rodas de 54 mm dá R$ 834,50", () => {
  let m: Montagem = montagemPadrao("shape-kickflip");
  m = mudarLargura(m, "8.25");
  assert.equal(m.truckMm, 149);
  m = escolher(m, "roda", "rodas-powerslide");
  assert.equal(totalMontagem(m), 83450);
  assert.equal(etiquetaCaixa(m), 'LASCA · KICKFLIP 8.25" · MONTADO');
});

test("montagem mais cara: Tre Flip, Crooked e Powerslide dá R$ 1.054,50", () => {
  let m = montagemPadrao();
  m = escolher(m, "shape", "shape-tre-flip");
  m = escolher(m, "truck", "truck-crooked");
  m = escolher(m, "roda", "rodas-powerslide");
  assert.equal(totalMontagem(m), 105450);
  assert.equal(totalMontagem(m), catalogo.montador.totalMaximoCentavos);
  // Nenhuma combinação passa do máximo nem fica abaixo do padrão.
  const totais: number[] = [];
  for (const s of opcoesDoPasso("shape"))
    for (const l of opcoesDoPasso("lixa"))
      for (const t of opcoesDoPasso("truck"))
        for (const r of opcoesDoPasso("roda"))
          for (const b of opcoesDoPasso("rolamento")) {
            let c = escolher(montagemPadrao(), "shape", s.id);
            c = escolher(escolher(escolher(escolher(c, "lixa", l.id), "truck", t.id), "roda", r.id), "rolamento", b.id);
            totais.push(totalMontagem(c));
          }
  assert.equal(Math.min(...totais), 82450);
  assert.equal(Math.max(...totais), 105450);
});

test("etiqueta da caixa", () => {
  assert.equal(etiquetaCaixa(montagemPadrao()), 'LASCA · KICKFLIP 8.0" · MONTADO');
  assert.equal(etiquetaCaixa(montagemPadrao("shape-pop-shove-it")), 'LASCA · POP SHOVE-IT 8.0" · MONTADO');
});

test("linha da sacola da montagem", () => {
  const m = montagemPadrao();
  const linha = linhaDaMontagem(m, 1);
  assert.equal(linha.chave, "montagem:1");
  assert.equal(linha.itemId, "shape-kickflip");
  assert.equal(linha.nome, "Montagem Kickflip");
  assert.equal(linha.tamanho, "8.0");
  assert.equal(linha.precoCentavos, 82450);
  assert.deepEqual(linha.pecas, pecasDaMontagem(m));
  assert.deepEqual(linha.pecas, ['Shape Kickflip 8.0"', "Lixa Ollie", "Truck 50-50 139 mm", "Rodas Manual 52 mm 101A", "Rolamentos Fakie"]);
  // Duas montagens iguais ficam em linhas separadas; a mesma chave soma.
  let e = sacola(sacolaVazia, { tipo: "adicionar", linha });
  e = sacola(e, { tipo: "adicionar", linha: linhaDaMontagem(m, 2) });
  assert.equal(e.linhas.length, 2);
  assert.equal(totalCentavos(e), 164900);
  assert.equal(
    avisoMontagemAdicionada(m, 82450),
    "Montagem Kickflip 8.0 adicionada à sacola. Total da sacola: R$ 824,50.",
  );
});

test("parcelamento só a partir do mínimo", () => {
  assert.equal(parcelamento(14999), null);
  assert.equal(parcelamento(14990), null, "camiseta não parcela");
  assert.equal(parcelamento(5490), null);
  assert.equal(parcelamento(15000), "ou 3x de R$ 50,00 sem juros");
  assert.equal(parcelamento(23990), "ou 3x de R$ 79,97 sem juros");
  assert.equal(parcelamento(82450), "ou 3x de R$ 274,83 sem juros");
  assert.equal(parcelamento(105450), "ou 3x de R$ 351,50 sem juros");
});

test("textos sem travessão", () => {
  const m = mudarTruckMm(mudarLargura(montagemPadrao(), "8.5"), 139);
  const textos = [avisoTruck(m) ?? "", textoTruckIndicado(m), etiquetaCaixa(m), parcelamento(82450) ?? "", ...pecasDaMontagem(m)];
  for (const t of textos) assert.doesNotMatch(t, TRAVESSAO, t);
});

test("medidas do shape por largura batem com as specs do catálogo", async () => {
  const { textoMedidas, medidasDoShape } = await import("../src/logica/montador.ts");
  const { item } = await import("../src/dados/catalogo.ts");
  assert.equal(textoMedidas("8.0"), '8.0" x 31.5", entre-eixos 14.12"');
  assert.equal(textoMedidas("7.75"), '7.75" x 31.4", entre-eixos 14"');
  assert.equal(medidasDoShape("8.5").comprimento, 32.1);
  for (const s of opcoesDoPasso("shape")) {
    const padrao = s.tamanhoPadrao as Parameters<typeof textoMedidas>[0];
    assert.ok(item(s.id).specs?.includes(textoMedidas(padrao)), s.id);
  }
});
