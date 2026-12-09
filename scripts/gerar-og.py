"""Gera a imagem de prévia de compartilhamento (Open Graph), 1200x630.

Uso: python3 scripts/gerar-og.py
Requer Pillow e as fontes DIN Condensed Bold e Arial do macOS (só para desenhar o PNG;
os arquivos de fonte não entram no repositório). Saída: public/images/og.png.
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

img = Image.new("RGB", (W, H), FUNDO)
d = ImageDraw.Draw(img)

# Faixa tricolor do site, no topo.
for i, cor in enumerate((AZUL, BRANCO, VERMELHO)):
    d.rectangle([i * W // 3, 0, (i + 1) * W // 3, 12], fill=cor)

# Painel com o vitral do castelo, em pixel art ampliada sem suavização.
d.rectangle([760, 60, 1140, 570], fill=PAINEL)
vitral = Image.open(RAIZ / "public/castelo/arte/janela-restaurado.png").convert("RGBA")
vitral = vitral.resize((vitral.width * 2, vitral.height * 2), Image.NEAREST)
img.paste(vitral, (760 + (380 - vitral.width) // 2, 570 - vitral.height), vitral)

d.text((70, 150), "PDI", font=sub, fill=SUAVE)
d.text((70, 200), "Gabriel Jesus", font=titulo, fill=TEXTO)
d.text((70, 330), "Solutions Engineer", font=sub, fill=TEXTO)
d.text((70, 410), "Trilhas, metas por ciclo e um castelo", font=pequeno, fill=SUAVE)
d.text((70, 448), "que se restaura a cada meta concluída.", font=pequeno, fill=SUAVE)

saida = RAIZ / "public/images/og.png"
img.save(saida, optimize=True)
print(saida.relative_to(RAIZ), img.size, f"{saida.stat().st_size // 1024} kB")
