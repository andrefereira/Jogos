// Testa as jornadas guardadas no aparelho e a passagem do formato antigo, em que só cabia uma.
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import {criarJornadas, chaveNuvem} from '../js/jornadas.js';

const armazem = (ini = {}) => { const m = new Map(Object.entries(ini)); return {m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; }}; };
const aluno = (id, name, xp = 0) => ({...E.newState({id, name, turma: ''}), xp});
const nomes = j => j.listar().map(s => s.student.name);

// jornada antiga, com a conta da nuvem, continua lá
const ana = aluno('ana', 'Ana', 70), conta = {codigo: 'X', base: ana};
let a = armazem({proposia_v1: JSON.stringify(ana), proposia_nuvem_v1: JSON.stringify(conta), outra: '1'}), j = criarJornadas(a);
assert.deepEqual(j.ler('ana'), ana); assert.ok(j.naNuvem('ana')); assert.deepEqual(JSON.parse(a.getItem(chaveNuvem('ana'))), conta);
assert.equal(a.getItem('proposia_v1'), null); assert.equal(a.getItem('proposia_nuvem_v1'), null); assert.equal(a.getItem('outra'), '1');
// uma aba velha regrava o formato antigo: vale a que avançou mais
a.setItem('proposia_v1', JSON.stringify(aluno('ana', 'Ana', 20))); j = criarJornadas(a); assert.equal(j.ler('ana').xp, 70);
a.setItem('proposia_v1', JSON.stringify(aluno('ana', 'Ana', 90))); j = criarJornadas(a); assert.equal(j.ler('ana').xp, 90); assert.ok(j.naNuvem('ana'));
// várias jornadas: a última usada primeiro, as outras em ordem alfabética
j.gravar(aluno('z', 'Zeca')); j.gravar(aluno('b', 'Bia')); j.gravar(aluno('c', 'Caio'));
assert.deepEqual(nomes(j), ['Caio', 'Ana', 'Bia', 'Zeca']);
j.apagar('ana'); assert.deepEqual(nomes(j), ['Caio', 'Bia', 'Zeca']); assert.ok(!j.naNuvem('ana'));
// sem espaço para gravar a nova, a antiga não é apagada
a = armazem({proposia_v1: JSON.stringify(ana)}); a.setItem = () => { throw new Error('cheio'); };
criarJornadas(a); assert.ok(a.getItem('proposia_v1'));
console.log('Jornadas ok: várias no mesmo aparelho e a antiga preservada.');
