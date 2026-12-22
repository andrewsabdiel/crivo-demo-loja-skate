# Lasca · loja de skate (demonstração da CRIVO)

Demo de uma loja de skate e streetwear feita pela [CRIVO](https://crivosistemas.com.br). A marca, as peças, os preços e os pedidos são fictícios: nada é vendido nem cobrado.

O que a demo mostra:

- **Drop:** quatro estampas de shape com nome de manobra, troca manual.
- **Shape:** a montagem do skate peça por peça, guiada pela rolagem. A página para em cada etapa (shape, lixa, trucks, rodas, rolamentos, pronto) e o vídeo corre entre elas, para a frente e para trás.
- **Monte o seu:** cinco passos com o total somando e o truck certo para a largura do shape.
- **Vitrine:** filtros por tipo e preço, detalhe da peça e tamanhos esgotados.
- **Sacola:** quantidade, remover com "Desfazer" e fechamento simulado (retirada na loja ou pedido pelo WhatsApp).

## Rodar

```
npm install
npm run dev        # http://localhost:5190
npm test           # lógica da sacola, filtros e montagem
npm run build      # site estático em dist/
```

Publicação: o GitHub Pages publica a `main` pelo workflow `.github/workflows/pages.yml`.

## Créditos

Skate em 3D: "Enjoi Skateboard Pack", de Olof CG, CC BY 4.0. Modificado pela CRIVO: gráficos de marca removidos, materiais e texturas trocados. Fontes: Sofia Sans Extra Condensed e Schibsted Grotesk (SIL Open Font License).
