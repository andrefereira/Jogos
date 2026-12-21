// Confere se o sw.js guarda todos os arquivos do jogo (rode ferramentas/gerar_sw.py se falhar).
import {readFileSync, readdirSync, statSync, existsSync} from 'node:fs';
import {join, relative, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const fora = new Set(['ferramentas', 'tests', 'sw.js', 'README.md']);
const todos = [];
(function andar(d) { for (const n of readdirSync(d).sort()) { if (fora.has(n) || n.startsWith('.')) continue; const c = join(d, n); statSync(c).isDirectory() ? andar(c) : todos.push(relative(raiz, c).split('\\').join('/')); } })(raiz);
const sw = readFileSync(join(raiz, 'sw.js'), 'utf8');
const lista = JSON.parse(sw.match(/const ARQUIVOS = (\[[\s\S]*?\]);/)[1]);
const faltam = todos.filter(a => !lista.includes(a)), sobram = lista.filter(a => a !== './' && !existsSync(join(raiz, a)));
const man = JSON.parse(readFileSync(join(raiz, 'manifest.webmanifest'), 'utf8'));
const icones = man.icons.filter(i => !existsSync(join(raiz, i.src)));
if (faltam.length || sobram.length || icones.length) { console.log('PWA com problema', {faltam, sobram, icones}); process.exit(1); }
console.log(`PWA ok: ${lista.length} arquivos guardados para jogar sem internet.`);
