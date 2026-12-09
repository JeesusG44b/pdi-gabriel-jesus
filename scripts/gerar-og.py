"""Gera as imagens de prévia de compartilhamento (Open Graph), 1200x630: a do site e a do castelo.

Uso: python3 scripts/gerar-og.py
Requer Pillow e as fontes DIN Condensed Bold e Arial do macOS (só para desenhar o PNG;
os arquivos de fonte não entram no repositório). Saída: public/images/og.png e public/images/og-castelo.png.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[1]
W, H = 1200, 630
FUNDO = (10, 18, 32)        # --background do tema escuro
PAINEL = (39, 38, 56)       # parede do castelo
TEXTO = (232, 238, 247)
SUAVE = (154, 169, 191)
AZUL, BRANCO, VERMELHO = (11, 61, 145), (232, 238, 247), (200, 16, 46)

titulo = ImageFont.truetype("/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf", 104)
sub = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 38)
pequeno = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 28)


def base():
    img = Image.new("RGB", (W, H), FUNDO)
    d = ImageDraw.Draw(img)
    # Faixa tricolor do site, no topo.
    for i, cor in enumerate((AZUL, BRANCO, VERMELHO)):
        d.rectangle([i * W // 3, 0, (i + 1) * W // 3, 12], fill=cor)
    return img, d


def arte(nome, escala, recorte=None):
    """Pixel art ampliada sem suavização."""
    peca = Image.open(RAIZ / "public/castelo/arte" / nome).convert("RGBA")
    if recorte:
        peca = peca.crop(recorte)
    return peca.resize((peca.width * escala, peca.height * escala), Image.NEAREST)


def salvar(img, nome):
    saida = RAIZ / "public/images" / nome
    img.save(saida, optimize=True)
    print(saida.relative_to(RAIZ), img.size, f"{saida.stat().st_size // 1024} kB")


# 1. Site: nome e cargo, com o vitral.
img, d = base()
d.rectangle([760, 60, 1140, 570], fill=PAINEL)
vitral = arte("janela-restaurado.png", 2)
img.paste(vitral, (760 + (380 - vitral.width) // 2, 570 - vitral.height), vitral)
d.text((70, 150), "PDI", font=sub, fill=SUAVE)
d.text((70, 200), "Gabriel Jesus", font=titulo, fill=TEXTO)
d.text((70, 330), "Solutions Engineer", font=sub, fill=TEXTO)
d.text((70, 410), "Trilhas, metas por ciclo e um castelo", font=pequeno, fill=SUAVE)
d.text((70, 448), "que se restaura a cada meta concluída.", font=pequeno, fill=SUAVE)
salvar(img, "og.png")

# 2. Castelo: uma cena do salão, com o avatar diante do vitral, entre duas tochas.
img, d = base()
CHAO = 520
d.rectangle([0, 12, W, CHAO], fill=PAINEL)
piso = arte("tileset.png", 3, (16, 112, 48, 144))  # topo e miolo do piso, 2x2 tiles
for x in range(0, W, piso.width):
    img.paste(piso, (x, CHAO), piso)
vitral = arte("janela-restaurado.png", 2)
img.paste(vitral, (780, CHAO - vitral.height), vitral)
tocha = arte("tocha-parede.png", 2)
for x in (660, 1100):
    img.paste(tocha, (x, CHAO - 60 - tocha.height), tocha)
heroi = arte("heroi-andando.png", 3, (0, 0, 82, 60))
img.paste(heroi, (560, CHAO - heroi.height), heroi)
d.text((70, 130), "MODO CASTELO", font=pequeno, fill=SUAVE)
d.text((70, 175), "Explore este PDI", font=titulo, fill=TEXTO)
d.text((70, 275), "como um castelo", font=titulo, fill=TEXTO)
d.text((70, 400), "Cada meta concluída restaura uma peça.", font=pequeno, fill=SUAVE)
salvar(img, "og-castelo.png")
