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
console.log(falhas ? `${falhas} problema(s).` : 'Mapas e escola ok: 34 lugares alcançáveis e 34 aulas.');
process.exit(falhas ? 1 : 0);
