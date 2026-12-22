// Testa o servidor de verdade (no mesmo motor que a Cloudflare usa), com um banco vazio só para o teste.
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {unstable_startWorker} from 'wrangler';
import {newState} from '../../proposia/js/engine.js';

let worker;
before(async () => {
  worker = await unstable_startWorker({
    config: fileURLToPath(new URL('../wrangler.jsonc', import.meta.url)),
    dev: {persist: false, server: {port: 0}, inspector: false, logLevel: 'error'},
  });
});
after(() => worker.dispose());

async function api(metodo, caminho, {codigo, corpo} = {}) {
  const r = await worker.fetch('http://servidor' + caminho, {
    method: metodo, headers: codigo ? {Authorization: 'Bearer ' + codigo} : {}, body: corpo && JSON.stringify(corpo),
  });
  return {status: r.status, ...await r.json()};
}
const estado = (nome, mais = {}) => ({...newState({id: nome, name: nome, turma: ''}), ...mais});
const novoAluno = (nome, turma) => api('POST', '/alunos', {corpo: {estado: estado(nome), turma}});
async function professorComTurma() {
  const prof = await api('POST', '/professores', {corpo: {nome: 'Prof. Teste'}});
  const turma = await api('POST', '/professor/turmas', {codigo: prof.codigo, corpo: {nome: '6º A'}});
  return {prof, turma};
}

test('aluno cria conta, grava e lê em outro aparelho', async () => {
  const a = await novoAluno('Ana');
  assert.equal(a.status, 201);
  assert.match(a.codigo, /^[2-9A-HJKMNP-Z]{4}(-[2-9A-HJKMNP-Z]{4}){2}$/);
  const g = await api('PUT', '/progresso', {codigo: a.codigo, corpo: {estado: estado('Ana', {xp: 50}), versao: 1, envio: 'e1'}});
  assert.deepEqual([g.status, g.versao], [200, 2]);
  const l = await api('GET', '/progresso', {codigo: a.codigo.toLowerCase().replaceAll('-', ' ')});
  assert.deepEqual([l.status, l.versao, l.estado.xp, l.envio, l.turma], [200, 2, 50, 'e1', null]);
});

test('gravação a partir de versão velha não apaga a nova', async () => {
  const a = await novoAluno('Bia');
  await api('PUT', '/progresso', {codigo: a.codigo, corpo: {estado: estado('Bia', {xp: 70}), versao: 1, envio: 'um'}});
  const r = await api('PUT', '/progresso', {codigo: a.codigo, corpo: {estado: estado('Bia', {xp: 10}), versao: 1, envio: 'dois'}});
  assert.deepEqual([r.status, r.versao, r.estado.xp, r.envio], [409, 2, 70, 'um']);
});

test('recusa progresso inválido ou grande demais e código errado', async () => {
  for (const ruim of [null, {}, estado(''), estado('x'.repeat(25)), estado('a', {xp: -1}), estado('a', {mastery: {99: 10}}), estado('a', {mastery: {1: 101}}), estado('a', {mastery: {1: '<b>'}})])
    assert.equal((await api('POST', '/alunos', {corpo: {estado: ruim}})).status, 400);
  assert.equal((await api('POST', '/alunos', {corpo: {estado: estado('a', {recent: {x: 'y'.repeat(65 * 1024)}})}})).status, 413);
  assert.equal((await api('POST', '/alunos', {corpo: {estado: estado('a', {recent: {x: 'y'.repeat(200 * 1024)}})}})).status, 413);
  assert.equal((await api('GET', '/progresso')).status, 401);
  assert.equal((await api('GET', '/progresso', {codigo: 'AAAA-AAAA-AAAA'})).status, 401);
  assert.equal((await api('GET', '/nada')).status, 404);
});

test('aluno apaga a própria conta', async () => {
  const a = await novoAluno('Caio');
  assert.equal((await api('DELETE', '/progresso', {codigo: a.codigo})).status, 200);
  assert.equal((await api('GET', '/progresso', {codigo: a.codigo})).status, 401);
});

test('professor vê só o resumo dos alunos da sua turma', async () => {
  const {prof, turma} = await professorComTurma(), outro = await professorComTurma();
  const a = await novoAluno('Duda', turma.codigo.toLowerCase());
  assert.deepEqual(a.turma, {codigo: turma.codigo, nome: '6º A'});
  await api('PUT', '/progresso', {codigo: a.codigo, corpo: {estado: estado('Duda', {xp: 30, missions: 2, mastery: {1: 45}}), versao: 1, envio: 'x'}});
  const t = await api('GET', '/professor/turmas/' + turma.id, {codigo: prof.codigo});
  assert.equal(t.alunos.length, 1);
  const {id, atualizado_em, ...resto} = t.alunos[0];
  assert.deepEqual(resto, {nome: 'Duda', xp: 30, missoes: 2, dominio: {1: 45}});
  assert.equal((await api('GET', '/professor', {codigo: prof.codigo})).turmas[0].alunos, 1);
  // nem outro professor, nem um aluno, nem quem só tem o código da turma
  for (const c of [outro.prof.codigo, a.codigo, turma.codigo]) assert.ok((await api('GET', '/professor/turmas/' + turma.id, {codigo: c})).status >= 401);
  assert.equal((await api('POST', `/professor/turmas/${turma.id}/alunos/${id}/codigo`, {codigo: outro.prof.codigo})).status, 404);
  assert.equal((await api('POST', `/professor/turmas/${outro.turma.id}/alunos/${id}/codigo`, {codigo: outro.prof.codigo})).status, 404);
});

test('professor gera código novo, tira o aluno e apaga a turma sem apagar o progresso', async () => {
  const {prof, turma} = await professorComTurma();
  const a = await novoAluno('Edu', turma.codigo), b = await novoAluno('Fê', turma.codigo);
  const {alunos} = await api('GET', '/professor/turmas/' + turma.id, {codigo: prof.codigo});
  const idA = alunos.find(x => x.nome === 'Edu').id;
  const novo = await api('POST', `/professor/turmas/${turma.id}/alunos/${idA}/codigo`, {codigo: prof.codigo});
  assert.equal((await api('GET', '/progresso', {codigo: a.codigo})).status, 401);
  assert.equal((await api('GET', '/progresso', {codigo: novo.codigo})).estado.student.name, 'Edu');
  assert.equal((await api('DELETE', `/professor/turmas/${turma.id}/alunos/${idA}`, {codigo: prof.codigo})).status, 200);
  assert.equal((await api('GET', '/progresso', {codigo: novo.codigo})).turma, null);
  assert.equal((await api('DELETE', '/professor/turmas/' + turma.id, {codigo: prof.codigo})).status, 200);
  const f = await api('GET', '/progresso', {codigo: b.codigo});
  assert.deepEqual([f.status, f.turma], [200, null]);
  assert.equal((await api('DELETE', '/professor', {codigo: prof.codigo})).status, 200);
  assert.equal((await api('GET', '/professor', {codigo: prof.codigo})).status, 401);
});

test('aluno entra e sai de uma turma', async () => {
  const {turma} = await professorComTurma(), a = await novoAluno('Gil');
  assert.equal((await api('PUT', '/progresso/turma', {codigo: a.codigo, corpo: {turma: 'T-ZZZZZZ'}})).status, 404);
  assert.equal((await api('PUT', '/progresso/turma', {codigo: a.codigo, corpo: {turma: turma.codigo.slice(2)}})).turma.nome, '6º A');
  assert.equal((await api('PUT', '/progresso/turma', {codigo: a.codigo, corpo: {turma: null}})).turma, null);
});

// ---------- sala de encontro ----------
async function entrarNaSala(codigo, w = 1, x = 5) {
  const {sala, ingresso} = await api('POST', '/sala', {codigo});
  const caminho = `/sala/${sala}?ingresso=${ingresso}`;
  const ws = new WebSocket((await worker.url).href.replace('http', 'ws').replace(/\/$/, '') + caminho);
  const recebidas = [], j = {ws, recebidas, caminho, fim: null, mandar: m => ws.send(JSON.stringify(m))};
  ws.addEventListener('message', e => recebidas.push(JSON.parse(e.data)));
  ws.addEventListener('close', e => { j.fim = e.code; });
  await new Promise((ok, erro) => { ws.addEventListener('open', ok); ws.addEventListener('error', erro); });
  j.mandar({t: 'mundo', w, x, y: 5, v: {avatar: 'menina', chapeu: 'bone', amigo: '<b>oi', cor: null}});
  await ate(() => recebidas.some(m => m.t === 'todos'));
  return j;
}
async function ate(f) { for (let i = 0; i < 100; i++) { if (f()) return; await new Promise(r => setTimeout(r, 20)); } assert.fail('não aconteceu: ' + f); }
const ultima = (j, t) => j.recebidas.findLast(m => m.t === t);

test('colegas da mesma turma se veem, andam e acenam; outra turma não vê nada', async () => {
  const {turma} = await professorComTurma(), {turma: outra} = await professorComTurma();
  const [a, b, c] = await Promise.all([novoAluno('Ana', turma.codigo), novoAluno('Bia', turma.codigo), novoAluno('Caio', outra.codigo)]);
  const A = await entrarNaSala(a.codigo), C = await entrarNaSala(c.codigo), B = await entrarNaSala(b.codigo);
  const [ana] = ultima(B, 'todos').l;
  assert.deepEqual({...ana, k: ''}, {k: '', nome: 'Ana', w: 1, x: 5, y: 5, v: {avatar: 'menina', chapeu: 'bone', amigo: null, cor: null}});
  await ate(() => ultima(A, 'chegou')?.nome === 'Bia');
  B.mandar({t: 'anda', x: 7.5, y: 8}); await ate(() => ultima(A, 'anda')?.x === 7.5);
  B.mandar({t: 'gesto', g: 'palavrão'}); B.mandar({t: 'anda', x: -1, y: 'z'}); B.mandar({t: 'gesto', g: 'acenar'});
  await ate(() => ultima(A, 'gesto')); assert.equal(ultima(A, 'gesto').g, 'acenar');
  // em outro mundo o colega continua na lista, mas os passos não são repassados
  B.mandar({t: 'mundo', w: 2, x: 1, y: 1, v: {}}); await ate(() => ultima(A, 'chegou').w === 2);
  B.mandar({t: 'anda', x: 3, y: 3}); B.ws.close(); await ate(() => ultima(A, 'saiu'));
  assert.equal(ultima(A, 'anda').x, 7.5);
  assert.deepEqual(C.recebidas, [{t: 'todos', l: []}]);
  A.ws.close(); C.ws.close();
});

test('a sala exige turma e ingresso de uso único', async () => {
  const {turma} = await professorComTurma(), a = await novoAluno('Hugo', turma.codigo), b = await novoAluno('Iara');
  assert.equal((await api('POST', '/sala', {codigo: b.codigo})).status, 409);
  assert.equal((await api('POST', '/sala', {codigo: turma.codigo})).status, 401);
  const A = await entrarNaSala(a.codigo);
  const status = c => new Promise(ok => { const ws = new WebSocket(A.ws.url.replace(/ingresso=.*/, 'ingresso=' + c)); ws.addEventListener('open', () => ok('abriu')); ws.addEventListener('error', () => ok('recusou')); });
  assert.equal(await status(A.caminho.split('=')[1]), 'recusou'); assert.equal(await status('inventado'), 'recusou');
  A.ws.close();
});

test('sai da sala quem perde a turma, abre o jogo em outro aparelho ou manda mensagens demais', async () => {
  const {prof, turma} = await professorComTurma();
  const [a, b, c] = [await novoAluno('Ana', turma.codigo), await novoAluno('Bia', turma.codigo), await novoAluno('Caio', turma.codigo)];
  const A = await entrarNaSala(a.codigo), B = await entrarNaSala(b.codigo), C = await entrarNaSala(c.codigo);
  const A2 = await entrarNaSala(a.codigo); await ate(() => A.fim === 4000);
  assert.deepEqual(ultima(A2, 'todos').l.map(x => x.nome).sort(), ['Bia', 'Caio']);
  for (let i = 0; i < 60; i++) C.mandar({t: 'anda', x: i, y: 1});
  await ate(() => C.fim === 4008);
  const {alunos} = await api('GET', '/professor/turmas/' + turma.id, {codigo: prof.codigo});
  await api('DELETE', `/professor/turmas/${turma.id}/alunos/${alunos.find(x => x.nome === 'Bia').id}`, {codigo: prof.codigo});
  await ate(() => B.fim === 4001); await ate(() => A2.recebidas.filter(m => m.t === 'saiu').length === 2);
  await api('DELETE', '/professor/turmas/' + turma.id, {codigo: prof.codigo}); await ate(() => A2.fim === 4001);
});

test('limita a criação de contas em massa', async () => {
  const s = await Promise.all(Array.from({length: 130}, (_, i) => novoAluno('L' + i)));
  assert.ok(s.some(r => r.status === 429));
});
