"""Gera a arte derivada do Gothicvania Church Pack: o avatar e as peças restauradas (SPEC 9.2).

Uso: python3 scripts/castelo/gerar-arte.py
Requer Pillow. Lê as folhas originais do pack em scripts/castelo/originais/ (CC0, sem alteração)
e grava as folhas do avatar em public/castelo/arte/.

O personagem do pack é um monge careca, de torso nu, faixa vermelha, colar azul e descalço.
O avatar tem cabelo curto, barba, camiseta preta, calça jeans escura e tênis claro.
A troca é feita por cor e por região, quadro a quadro, sem mexer na silhueta nem na animação.

As peças restauradas (`*-restaurado.png`) ganham as cores do site: o vidro do vitral fica
azul, branco e vermelho, e as chamas ficam azuis com miolo branco.
"""
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
ORIGEM = RAIZ / "scripts" / "castelo" / "originais"
DESTINO = RAIZ / "public" / "castelo" / "arte"
FRAME_W, FRAME_H = 82, 60

# Paleta do pack (12 cores).
PELE = {(0xE1, 0x92, 0x4D): 0, (0xC5, 0x63, 0x36): 1, (0xA4, 0x49, 0x3E): 2}
MANTO = {(0xE9, 0x31, 0x00): 0, (0xBF, 0x00, 0x00): 1, (0x8A, 0x0B, 0x41): 2}
COLAR = {(0x00, 0xFF, 0xF0): 0, (0x00, 0xB9, 0xFF): 0, (0x16, 0x64, 0xC5): 1}
CALCA = {(0x79, 0x3D, 0x4E): 0, (0x52, 0x24, 0x2F): 1, (0x33, 0x1A, 0x19): 2}

# Paleta do avatar, do tom mais claro ao mais escuro.
NOVA_PELE = [(0xC0, 0x80, 0x52), (0x9C, 0x5E, 0x3A), (0x74, 0x40, 0x2C)]
CAMISETA = [(0x34, 0x34, 0x40), (0x20, 0x20, 0x29), (0x14, 0x14, 0x1A)]
JEANS = [(0x46, 0x52, 0x74), (0x2E, 0x38, 0x54), (0x1E, 0x25, 0x3A)]
CABELO = (0x1A, 0x13, 0x11)
BARBA = (0x2C, 0x1D, 0x18)
TATUAGEM = (0x4A, 0x2C, 0x24)
TENIS = (0xE8, 0xEE, 0xF7)
SOLA = (0x8F, 0x9A, 0xAD)


def rgb(p):
    return p[:3]


def componentes(pontos):
    """Agrupa pixels vizinhos (8 direções)."""
    restantes = set(pontos)
    while restantes:
        pilha = [restantes.pop()]
        grupo = set(pilha)
        while pilha:
            x, y = pilha.pop()
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    v = (x + dx, y + dy)
                    if v in restantes:
                        restantes.remove(v)
                        grupo.add(v)
                        pilha.append(v)
        yield grupo


def vestir(frame, cabeca=None):
    """Devolve o quadro redesenhado. `cabeca` = (x0, y0, x1, y1) quando a detecção automática não serve."""
    px = frame.load()
    opacos = [(x, y) for y in range(FRAME_H) for x in range(FRAME_W) if px[x, y][3] > 0]
    if not opacos:
        return frame
    cor = {p: rgb(px[p]) for p in opacos}
    novo = {}

    # Cintura: primeira linha em que a calça domina.
    cintura = FRAME_H
    for y in range(FRAME_H):
        if sum(1 for (x, yy) in opacos if yy == y and cor[(x, yy)] in CALCA) >= 6:
            cintura = y
            break

    # Cabeça: o bloco de pele no topo do personagem.
    if cabeca is None:
        topo = min(y for (x, y) in opacos if cor[(x, y)] in PELE)
        linhas = [p for p in opacos if cor[p] in PELE and topo <= p[1] <= topo + 9]
        xs = [x for (x, y) in linhas if y <= topo + 5]
        cabeca = (min(xs), topo, max(xs), topo + 9)
    cx0, cy0, cx1, cy1 = cabeca
    na_cabeca = lambda p: cx0 <= p[0] <= cx1 and cy0 <= p[1] <= cy1

    # Calça de verdade: os blocos grandes na cor da calça (as pernas podem estar separadas).
    # Blocos pequenos da mesma cor são sombras do manto (viram camiseta) ou munhequeiras
    # (viram tatuagem no antebraço).
    blocos_calca = list(componentes([p for p in opacos if cor[p] in CALCA and not na_cabeca(p)]))
    calca = set().union(*[b for b in blocos_calca if len(b) >= 25]) if blocos_calca else set()
    pequenos = [b for b in blocos_calca if len(b) < 25]
    munhequeiras = set()

    # 1. Manto e colar viram camiseta; a camiseta cresce 3 px sobre a pele do tronco (peito e mangas).
    camiseta = {p for p in opacos if cor[p] in MANTO or cor[p] in COLAR}
    for _ in range(3):
        borda = set()
        for (x, y) in camiseta:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    v = (x + dx, y + dy)
                    if v in cor and cor[v] in PELE and not na_cabeca(v) and v[1] < cintura + 2:
                        borda.add(v)
        camiseta |= borda
    for bloco in pequenos:
        vizinhos = {(x + dx, y + dy) for (x, y) in bloco for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
        if vizinhos & camiseta:
            camiseta |= bloco
        else:
            munhequeiras |= bloco
    for p in munhequeiras:
        novo[p] = TATUAGEM
    for p in camiseta:
        c = cor[p]
        tom = MANTO.get(c, COLAR.get(c, PELE.get(c, CALCA.get(c, 1))))
        novo[p] = CAMISETA[tom]

    # 2. Calça comprida: a calça do pack e a pele das pernas viram jeans; a ponta de cada perna vira tênis.
    # Perna é um bloco de pele inteiro abaixo da cintura. Braço liga-se à pele de cima,
    # e mão encosta em munhequeira: nenhum dos dois conta como perna.
    perto_de_munhequeira = {(x + dx, y + dy) for b in pequenos for (x, y) in b for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
    for p in calca:
        if p not in novo:
            novo[p] = JEANS[CALCA[cor[p]]]
    for grupo in componentes([p for p in opacos if cor[p] in PELE and not na_cabeca(p)]):
        if len(grupo) < 10 or min(y for (x, y) in grupo) < cintura or grupo & perto_de_munhequeira:
            continue
        base = max(y for (x, y) in grupo)
        for p in grupo:
            if p in novo:
                continue
            if p[1] >= base - 1:
                novo[p] = SOLA if p[1] == base else TENIS
            else:
                novo[p] = JEANS[PELE[cor[p]]]

    # 3. Pele que sobrou (rosto, antebraços, mãos) ganha o tom do avatar.
    for p in opacos:
        if p not in novo and cor[p] in PELE:
            novo[p] = NOVA_PELE[PELE[cor[p]]]

    # 4. Cabelo curto e barba. O personagem olha para a direita: a nuca fica à esquerda.
    largura = cx1 - cx0 + 1
    for p in opacos:
        if not na_cabeca(p) or cor[p] not in PELE:
            continue
        x, y = p
        linha = y - cy0
        frente = (x - cx0) / max(1, largura - 1)  # 0 = nuca, 1 = rosto
        if linha <= 1 or (linha == 2 and frente < 0.75) or (linha <= 4 and frente < 0.25):
            novo[p] = CABELO
        elif linha >= 8 and frente > 0.3:
            novo[p] = BARBA
        elif linha == 7 and frente > 0.3 and frente < 0.6:
            novo[p] = BARBA  # costeleta ligando ao queixo; a boca fica livre

    saida = frame.copy()
    out = saida.load()
    for p, c in novo.items():
        out[p] = (*c, 255)
    return saida


# Quadros em que a cabeça não é o bloco de pele mais alto (personagem encolhido no ar).
CABECA_MANUAL = {}


# Cores do site (SPEC 6.1), clareadas para ler bem sobre a pedra escura.
AZUL = (0x3A, 0x6F, 0xD8)
BRANCO = (0xE8, 0xEE, 0xF7)
VERMELHO = (0xD8, 0x24, 0x3F)
VIDRO = (0x88, 0x89, 0xB0)
CHAMA = {(0xE2, 0x39, 0x0B): BRANCO, (0x9D, 0x2B, 0x15): AZUL}


def restaurar(nome):
    """Grava `<nome>-restaurado.png`: chamas azuis e, na janela, vidro tricolor."""
    peca = Image.open(DESTINO / f"{nome}.png").convert("RGBA")
    px = peca.load()
    w, h = peca.size
    vidro = [(x, y) for y in range(h) for x in range(w) if px[x, y][3] > 0 and rgb(px[x, y]) == VIDRO]
    if vidro:
        x0 = min(x for x, _ in vidro)
        x1 = max(x for x, _ in vidro)
        y0 = min(y for _, y in vidro)
        terco = (x1 - x0 + 1) / 3
        for (x, y) in vidro:
            faixa = int((x - x0) / terco)
            # As três lancetas levam uma cor cada; a roseta de cima fica branca no centro.
            cor = (AZUL, BRANCO, VERMELHO)[min(2, faixa)]
            if y < y0 + 10 and x0 + terco * 0.9 < x < x1 - terco * 0.9:
                cor = BRANCO
            px[x, y] = (*cor, 255)
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 0 and rgb(px[x, y]) in CHAMA:
                px[x, y] = (*CHAMA[rgb(px[x, y])], 255)
    peca.save(DESTINO / f"{nome}-restaurado.png")
    print(f"{nome}-restaurado.png")


def main():
    for nome in ("janela", "coluna", "altar"):
        restaurar(nome)
    for nome in ("andando", "pulando", "caindo"):
        folha = Image.open(ORIGEM / f"heroi-{nome}.png").convert("RGBA")
        saida = Image.new("RGBA", folha.size, (0, 0, 0, 0))
        for i in range(folha.size[0] // FRAME_W):
            quadro = folha.crop((i * FRAME_W, 0, (i + 1) * FRAME_W, FRAME_H))
            saida.paste(vestir(quadro, CABECA_MANUAL.get((nome, i))), (i * FRAME_W, 0))
        saida.save(DESTINO / f"heroi-{nome}.png")
        print(f"heroi-{nome}.png: {folha.size[0] // FRAME_W} quadros")


if __name__ == "__main__":
    main()
