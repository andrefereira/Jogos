// Confere se as poses de lado do avatar olham para a direita (o jogo espelha para a esquerda).
// Usa o Python com Pillow, que já é usado para gerar as imagens.
import {execFileSync} from 'node:child_process';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const img = join(dirname(fileURLToPath(import.meta.url)), '..', 'img');
const py = `
import sys
from PIL import Image
for n in ['menino', 'menina']:
    im = Image.open(sys.argv[1] + '/s_' + n + '_lado.png').convert('RGBA'); w, h = im.size; px = im.load()
    pele = [x for y in range(int(h*.1), int(h*.3)) for x in range(w) if px[x, y][3] > 200 and px[x, y][0] > px[x, y][2] + 25 and px[x, y][0] > 120]
    corpo = [x for y in range(int(h*.35), int(h*.6)) for x in range(w) if px[x, y][3] > 200]
    print(n, 'direita' if sum(pele)/len(pele) > sum(corpo)/len(corpo) else 'esquerda')
`;
const out = execFileSync('python3', ['-c', py, img], {encoding: 'utf8'}).trim().split('\n');
const erradas = out.filter(l => !l.endsWith('direita'));
if (erradas.length) { console.log('Pose de lado virada errado:', erradas); process.exit(1); }
console.log('Poses de lado ok: ' + out.join(', '));
