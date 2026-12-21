"""Gera os ícones do app (PWA): um P dourado sobre o verde do jogo.
Uso: python ferramentas/gerar_icones.py   (rodar dentro de proposia/)"""
from PIL import Image, ImageDraw, ImageFont
import os

AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTE = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'

def icone(tam, mascaravel=False):
    S = tam * 4  # desenha grande e reduz, para bordas lisas
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = 0 if mascaravel else S // 5
    d.rounded_rectangle([0, 0, S - 1, S - 1], r, fill=(0, 100, 60))
    m = S * (.2 if mascaravel else .08)  # zona segura do ícone mascarável
    d.rounded_rectangle([m, m, S - m, S - m], int(r * .8), outline=(245, 211, 59), width=max(4, S // 40))
    # letra P dourada com sombra
    f = ImageFont.truetype(FONTE, int(S * (.42 if mascaravel else .55)))
    cx, cy = S * .5, S * .47
    d.text((cx + S * .015, cy + S * .02), 'P', font=f, fill=(0, 50, 30), anchor='mm')
    d.text((cx, cy), 'P', font=f, fill=(245, 211, 59), anchor='mm')
    # ∧ ∨ pequenos embaixo
    f2 = ImageFont.truetype(FONTE, int(S * (.1 if mascaravel else .13)))
    d.text((S * .5, S * (.74 if mascaravel else .82)), 'V · F', font=f2, fill=(255, 253, 246), anchor='mm')
    return im.resize((tam, tam), Image.LANCZOS)

os.makedirs(os.path.join(AQUI, 'img', 'app'), exist_ok=True)
for t in (192, 512):
    icone(t).save(os.path.join(AQUI, 'img', 'app', f'icone-{t}.png'))
    icone(t, True).save(os.path.join(AQUI, 'img', 'app', f'icone-mascara-{t}.png'))
icone(180).convert('RGB').save(os.path.join(AQUI, 'img', 'app', 'apple-touch-icon.png'))
icone(64).save(os.path.join(AQUI, 'img', 'app', 'favicon.png'))
print('ícones gerados em img/app/')
