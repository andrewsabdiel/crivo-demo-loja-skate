# Origem das imagens e vídeos

Toda imagem e todo vídeo em `public/midia/` têm uma linha aqui (regra M04-14 do manual de projetos da CRIVO). O QA das imagens (`npm run qa:imagens`) confere: arquivo sem linha nesta tabela bloqueia.

A primeira coluna é um padrão de caminho relativo a `public/`, com `*` valendo qualquer trecho sem barra.

| Arquivos | Origem | Licença | Aprovação |
|---|---|---|---|
| `midia/montagem/pc/etapa-*` | Render no Blender (Cycles) da cena `cena_montagem.py`, com o "Enjoi Skateboard Pack" de Olof CG modificado pela CRIVO | Modelo CC BY 4.0 (crédito no LEIA-ME); render da CRIVO | provisório (render de 22/12/2026, estampa provisória) |
| `midia/montagem/cel/etapa-*` | Mesmo render, câmera do celular, recortado em 4:5 | idem | provisório (22/12/2026) |
| `midia/montagem/montagem-*.mp4` | Animação da mesma cena, ida e volta, codificada por `producao/montagem/video.mjs` | idem | provisório (prévia de 640 px, 22/12/2026) |

Quando uma imagem nova entrar, acrescente a linha antes do commit, com a data do sim do responsável na última coluna.
