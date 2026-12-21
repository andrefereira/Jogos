// Confere os cenários: todo lugar tem porta alcançável a partir da chegada, e cada habilidade aparece uma vez.
// Rode com: node tests/mapas.mjs
import {montar, rota} from '../js/mapas.js';
import {SKILLS} from '../js/skills.js';
import {ESCOLA} from '../js/escola.js';
let falhas = 0;
const vistos = new Set();
for (const w of [1, 2, 3, 4]) {
  const m = montar(w);
  if (!m.livre(...m.chegada)) { falhas++; console.log('✘ mundo', w, 'chegada bloqueada'); }
  for (const o of m.objs) {
    if (!rota(m, m.chegada, o.porta)) { falhas++; console.log('✘ mundo', w, 'porta inalcançável:', o.skill || o.tipo); }
    if (o.skill) { if (vistos.has(o.skill)) { falhas++; console.log('✘ habilidade repetida', o.skill); } vistos.add(o.skill); }
  }
  for (const t of ['escola', 'loja']) if (!m.objs.some(o => o.tipo === t)) { falhas++; console.log('✘ mundo', w, 'sem', t); }
}
for (const s of SKILLS) {
  if (!vistos.has(s.id)) { falhas++; console.log('✘ habilidade sem lugar no mapa:', s.id); }
  if (!ESCOLA[s.id] || ESCOLA[s.id].length < 300) { falhas++; console.log('✘ aula vazia na escola:', s.id); }
}
// cada lugar tem um guia na porta e uma explicação curta
const {lugarDoGuia} = await import('../js/mapas.js');
const {EXPLICA, GUIA_PERSONAGEM} = await import('../js/explicacoes.js');
let guias = 0;
for (const w of [1, 2, 3, 4]) {
  const m = montar(w), ocupado = new Set();
  for (const o of m.objs.filter(o => o.tipo === 'lugar')) { if (lugarDoGuia(m, o, ocupado)) guias++; else { falhas++; console.log('✘ sem espaço para o guia:', o.skill); } }
}
for (const s of SKILLS) { const x = EXPLICA[s.id]; if (!x || !x.fala || !x.regra || !x.ex || !x.ex.length) { falhas++; console.log('✘ explicação faltando:', s.id); } }
// nenhum personagem repetido no mesmo mundo (os pergaminhos podem se repetir)
const NOME = {'Senhor x': 'senhorx', 'Mestre Inferêncio': 'inferencio', 'General E': 'generale', 'Senhor OU': 'senhorou', 'Engenheiro Aparência': 'aparencia', 'Governador de Proposia': 'governador', 'Mestra de Dança': 'mestradanca'};
for (const w of [1, 2, 3, 4]) {
  const guias = SKILLS.filter(s => s.mundo === w && GUIA_PERSONAGEM[s.id]).map(s => NOME[s.quem]);
  const todos = [...guias, ...montar(w).gente.map(g => g[0]).filter(k => !guias.includes(k))];
  const rep = todos.filter((k, i) => todos.indexOf(k) !== i);
  if (rep.length) { falhas++; console.log('✘ personagem repetido no mundo', w, rep); }
  for (const s of SKILLS.filter(s => s.mundo === w && GUIA_PERSONAGEM[s.id])) if (!NOME[s.quem]) { falhas++; console.log('✘ guia sem desenho:', s.id); }
}
console.log(falhas ? `${falhas} problema(s).` : `Mapas e escola ok: 34 lugares alcançáveis, 34 aulas, ${guias} guias com explicação, sem personagens repetidos.`);
process.exit(falhas ? 1 : 0);
