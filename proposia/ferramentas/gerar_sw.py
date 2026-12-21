"""Atualiza a lista de arquivos e a versão do service worker (sw.js).
Rode sempre que mudar algum arquivo do jogo: python ferramentas/gerar_sw.py
A versão é um resumo do conteúdo, então o app no celular só baixa de novo quando algo muda."""
import hashlib, json, os, re

AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORA = {'ferramentas', 'tests', 'sw.js', 'README.md'}

arquivos = []
for raiz, pastas, nomes in os.walk(AQUI):
    pastas[:] = sorted(p for p in pastas if p not in FORA and not p.startswith('.'))
    for n in sorted(nomes):
        if n in FORA or n.startswith('.'):
            continue
        arquivos.append(os.path.relpath(os.path.join(raiz, n), AQUI).replace(os.sep, '/'))

h = hashlib.sha256()
for a in arquivos:
    h.update(a.encode())
    with open(os.path.join(AQUI, a), 'rb') as f:
        h.update(f.read())
versao = h.hexdigest()[:10]

caminho = os.path.join(AQUI, 'sw.js')
with open(caminho, encoding='utf-8') as f:
    sw = f.read()
lista = json.dumps(['./'] + arquivos, ensure_ascii=False, indent=2)
sw = re.sub(r"const VERSAO = '[^']*';", f"const VERSAO = '{versao}';", sw)
sw = re.sub(r"const ARQUIVOS = \[[\s\S]*?\];", 'const ARQUIVOS = ' + lista + ';', sw)
with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
    f.write(sw)
print(f'sw.js: versão {versao}, {len(arquivos)} arquivos')
