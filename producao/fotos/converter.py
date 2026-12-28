"""Converte as fotos do Blender (PNG com fundo transparente) para AVIF e WebP nas larguras do site.

  python producao/fotos/converter.py drop     # shapes de pé do Drop  -> public/midia/drop/<id>-<w>.{avif,webp}
  python producao/fotos/converter.py pecas    # fotos de produto 4:5   -> public/midia/pecas/<id>-<w>.{avif,webp}

Origem: blender/render/fotos/<prefixo>-<nome>.png, feitas por blender/scripts/fotos_pecas.py.
As larguras e os caminhos têm de bater com src/dados/fotos.ts; o QA (npm run qa:imagens) confere.
Cada arquivo fica abaixo de 400 KB: se passar, a qualidade desce até caber.
Precisa do Pillow com AVIF (Pillow 11.3 ou mais novo).
"""
import os, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BLENDER = os.path.join(RAIZ, "..", "..", "referencias", "vitrine-demos", "entradas", "footshop-loja-tenis-3d", "blender")
ORIGEM = os.path.join(BLENDER, "render", "fotos")
TETO = 400 * 1024

# nome no render -> id do catálogo
SHAPES = {"kickflip": "shape-kickflip", "heelflip": "shape-heelflip", "pop-shove-it": "shape-pop-shove-it", "tre-flip": "shape-tre-flip"}
CONJUNTOS = {
    "drop": {"prefixo": "drop", "itens": SHAPES, "larguras": [240, 360, 540, 720], "pasta": "midia/drop"},
    "pecas": {"prefixo": "", "itens": {}, "larguras": [320, 480, 720, 960], "pasta": "midia/pecas"},
}


def gravar(img, caminho, formato):
    for qualidade in (80, 72, 64, 56, 48):
        if formato == "AVIF":
            img.save(caminho, "AVIF", quality=qualidade, speed=4)
        else:
            img.save(caminho, "WEBP", quality=qualidade, method=6, alpha_quality=90)
        if os.path.getsize(caminho) <= TETO:
            return qualidade
    return qualidade


def converter(nome):
    c = CONJUNTOS[nome]
    destino = os.path.join(RAIZ, "public", *c["pasta"].split("/"))
    os.makedirs(destino, exist_ok=True)
    for render, id_ in c["itens"].items():
        png = os.path.join(ORIGEM, f"{c['prefixo']}-{render}.png" if c["prefixo"] else f"{render}.png")
        img = Image.open(png).convert("RGBA")
        for w in c["larguras"]:
            h = round(img.height * w / img.width)
            menor = img.resize((w, h), Image.LANCZOS)
            for ext, formato in (("avif", "AVIF"), ("webp", "WEBP")):
                arq = os.path.join(destino, f"{id_}-{w}.{ext}")
                q = gravar(menor, arq, formato)
                print(f"{os.path.relpath(arq, RAIZ)}  {w}x{h}  q{q}  {os.path.getsize(arq) // 1024} KB")


if __name__ == "__main__":
    for nome in sys.argv[1:] or ["drop"]:
        converter(nome)
