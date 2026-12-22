# Lasca, demo de loja de skate da CRIVO — instruções para agentes

Demo de loja de skate e streetwear feita pela CRIVO (dados fictícios, nada é vendido). Vive como projeto próprio (repositório `andrewsabdiel/crivo-demo-loja-skate`, publicado no GitHub Pages) e depois entra na landing da CRIVO como projeto demonstrativo.

- Escopo, análise da referência, prévia, pesquisas e cena do Blender: `E:\MEUS PROJETOS\CRIVO\referencias\vitrine-demos\entradas\footshop-loja-tenis-3d\` (`escopo.md`, `FICHA.md`).
- Kit de skills e andamento: `E:\MEUS PROJETOS\CRIVO\ferramentas\kits-de-skills\demo-loja-skate.md`.
- Tudo por render: sem 3D em tempo real (decisão de 21/12/2026). Montagem do skate em imagens e vídeo do Blender, com a rolagem parando em cada etapa.
- Imagens e vídeos realistas. Desenhos da prévia são provisórios.
- Trocas em fade, sem dissolve em pontos. Movimento reduzido deixa tudo pronto e legível.
- Textos em português do Brasil, sem travessão.
- Git: trabalhar em branch (`feat/…`, `fix/…`) e abrir PR. Merge na `main` publica o site no GitHub Pages: só com o sim do responsável. Dependência nova também pede o sim.
- QA obrigatório (`qa-crivo`) antes do PR, de entregar prévia e de pedir deploy.

## Disco E: (regra da CRIVO)

Tudo deste projeto acontece no disco E:, dentro de `E:\MEUS PROJETOS\CRIVO`: código, clones, worktrees, imagens, downloads, renders, prévias, relatórios, logs e temporários. Nada no C: nem em outro disco.

- Temporários dos agentes: `E:\MEUS PROJETOS\CRIVO\.runtime\<agente>-AAAA-MM-DD\`.
- Caches e pasta temporária das ferramentas: `E:\CRIVO-LOCAL` (`TEMP`/`TMP` = `E:\CRIVO-LOCAL\tmp`, `npm_config_cache` = `E:\CRIVO-LOCAL\cache\npm`, `BUN_INSTALL_CACHE_DIR` = `E:\CRIVO-LOCAL\cache\bun`, `PIP_CACHE_DIR` = `E:\CRIVO-LOCAL\cache\pip`). Definir antes de instalar dependências, renderizar ou abrir navegador headless.
- Arquivo baixado pelo navegador: mover da pasta Downloads para a pasta do projeto.
- Ficam no C: só os programas instalados no sistema e a configuração dos próprios aplicativos.

Regra completa e demais regras da CRIVO: `E:\MEUS PROJETOS\CRIVO\AGENTS.md`, que vale junto com este arquivo e vence em caso de conflito.
