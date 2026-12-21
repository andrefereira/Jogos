# Recorta as ilustrações da apostila (pasta Imagens/ e img/) e gera as imagens do jogo em proposia/img/.
# Uso: python gerar_imagens.py PASTA_DO_PROJETO PASTA_DE_SAIDA
import sys, os
from PIL import Image
from collections import deque
P, OUT = sys.argv[1], sys.argv[2]
I = lambda n: os.path.join(P, 'Imagens', n + '-29.jpg')
os.makedirs(OUT, exist_ok=True)

def sem_fundo(im, tol=38):
    """Deixa transparente o fundo creme ligado às bordas da imagem."""
    im = im.convert('RGBA'); w, h = im.size; px = im.load()
    ref = [px[0, 0], px[w-1, 0], px[0, h-1], px[w-1, h-1]]
    perto = lambda c: any(sum(abs(c[i]-r[i]) for i in range(3)) < tol for r in ref)
    vis = bytearray(w*h); q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h-1))
    for y in range(h):
        q.append((0, y)); q.append((w-1, y))
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or vis[y*w+x]: continue
        vis[y*w+x] = 1
        c = px[x, y]
        if not perto(c): continue
        px[x, y] = (c[0], c[1], c[2], 0)
        q.extend(((x+1, y), (x-1, y), (x, y+1), (x, y-1)))
    return im.crop(im.getbbox())

SPRITES = {  # corpo inteiro, sem fundo, para andar no mapa
 'criatura_feliz': ('1', (700, 100, 1650, 950)),
 'criatura_triste': ('1', (1800, 120, 2470, 940)),
 'senhorx': ('2', (440, 620, 920, 1480)),
 'inferencio': ('3', (50, 580, 600, 1460)),
 'generale': ('4', (100, 780, 560, 1500)),
 'senhorou': ('5', (120, 60, 700, 1500)),
 'aparencia': ('6', (70, 600, 680, 1500)),
 'governador': ('7', (90, 600, 610, 1530)),
 'menina': ('8', (120, 70, 420, 760)),
 'menino': ('8', (420, 70, 730, 760)),
 'mestradanca': ('9', (90, 170, 590, 1420)),
}
ROSTOS = {
 'senhorx': ('2', (120, 70, 560, 540)),
 'inferencio': ('3', (170, 140, 560, 500)),
 'generale': ('4', (1900, 320, 2280, 790)),
 'senhorou': ('5', (2230, 800, 2740, 1490)),
 'aparencia': ('6', (190, 140, 560, 520)),
 'governador': ('7', (70, 100, 490, 570)),
}
for k, (f, b) in SPRITES.items():
    im = sem_fundo(Image.open(I(f)).crop(b)); im.thumbnail((200, 200), Image.LANCZOS); im.save(os.path.join(OUT, 's_' + k + '.png'))
for k, (f, b) in ROSTOS.items():
    im = Image.open(I(f)).crop(b).convert('RGB'); im.thumbnail((180, 180), Image.LANCZOS); im.save(os.path.join(OUT, 'r_' + k + '.jpg'), quality=82)
# poses do avatar: de costas e de lado (folha 8-29). Todas as de lado ficam olhando para a direita;
# o jogo espelha quando o aluno anda para a esquerda.
def sem_sombra_no_chao(im):
    """Apaga a sombra creme desenhada embaixo dos pés (as meias brancas ficam)."""
    px = im.load(); w, h = im.size
    for y in range(int(h * .88), h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and r > 195 and r - b > 18 and abs(r - g) < 30:
                px[x, y] = (r, g, b, 0)
    return im.crop(im.getbbox())
POSES = {
 'menino_lado': ((798, 129, 1044, 786), True),     # desenho olha para a esquerda: espelhar
 'menino_costas': ((2229, 141, 2429, 746), False),
 'menina_lado': ((2464, 129, 2699, 746), True),    # três quartos, olhando para a esquerda: espelhar
 'menina_costas': ((1084, 106, 1373, 786), False),
}
for k, (b, espelhar) in POSES.items():
    im = sem_sombra_no_chao(sem_fundo(Image.open(I('8')).crop(b)))
    if espelhar: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im.thumbnail((200, 200), Image.LANCZOS); im.save(os.path.join(OUT, 's_' + k + '.png'))
CENAS = {'imigracao': '11', 'espelho': '12', 'praia': '13', 'colina': '14', 'rio': '15', 'portao': '17', 'espelho2': '18', 'pontes': '20', 'aparencia': '24'}
for k, f in CENAS.items():
    im = Image.open(I(f)).convert('RGB'); im.thumbnail((900, 900), Image.LANCZOS); im.save(os.path.join(OUT, 'c_' + k + '.jpg'), quality=74)
im = Image.open(os.path.join(P, 'img', 'mapa_proposia.jpg')).convert('RGB'); im.thumbnail((1100, 1100)); im.save(os.path.join(OUT, 'c_mapa.jpg'), quality=76)
# ícones dos conectivos e das pontes
ICONES = {
 'neg': (171, 177, 623, 640), 'e': (674, 177, 1126, 640), 'ou': (1180, 177, 1633, 640), 'se': (1685, 177, 2138, 640), 'sse': (2192, 177, 2645, 640),
 'mp': (171, 845, 623, 1110), 'mt': (674, 845, 1126, 1110), 'sh': (1180, 845, 2148, 1110), 'ponte': (2192, 845, 2645, 1110),
 'sd': (171, 1152, 623, 1418), 'simp': (674, 1152, 1126, 1418), 'conj': (1180, 1152, 1653, 1418), 'adic': (1693, 1152, 2146, 1418), 'dc': (2192, 1152, 2645, 1418),
}
ic = Image.open(os.path.join(P, 'img', 'icones_proposia.jpg'))
for k, b in ICONES.items():
    im = sem_fundo(ic.crop(b), tol=30); im.thumbnail((160, 120), Image.LANCZOS); im.save(os.path.join(OUT, 'i_' + k + '.png'))
print('ok')
