// Testa a junção do progresso e o envio para a nuvem com um servidor de mentira.
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import {criarNuvem, juntar} from '../js/nuvem.js';

const copia = o => JSON.parse(JSON.stringify(o));
const novo = mais => ({...E.newState({id: 'ana', name: 'Ana', turma: ''}), ...mais});

// servidor de mentira: uma conta só; "cair" simula resposta perdida ou falta de internet
const srv = {conta: null, cair: null, puts: 0};
globalThis.fetch = async (url, {method, body}) => {
  const c = body ? JSON.parse(body) : null, resp = (status, d) => new Response(JSON.stringify(d), {status});
  if (srv.cair === 'antes') throw new TypeError('sem internet');
  const s = srv.conta;
  let r;
  if (method === 'POST') { srv.conta = {estado: c.estado, versao: 1, envio: null, turma: null}; r = resp(201, {codigo: 'AAAA-BBBB-CCCC', versao: 1, turma: null}); }
  else if (!s) r = resp(401, {erro: 'não existe'});
  else if (method === 'GET') r = resp(200, s);
  else { srv.puts++; if (c.versao !== s.versao) r = resp(409, {erro: 'velho', ...s}); else { Object.assign(s, {estado: c.estado, envio: c.envio, versao: s.versao + 1}); r = resp(200, {versao: s.versao, turma: null}); } }
  if (srv.cair === 'depois') throw new TypeError('resposta perdida');
  return r;
};
function aparelho() {
  const m = new Map(), a = {st: null};
  a.nuvem = criarNuvem({servidor: 'http://x', ler: () => a.st, trocar: s => { a.st = s; }, espera: 1e6,
    armazem: {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k)}});
  return a;
}
const ganhar = (a, id, n = 1) => { for (let i = 0; i < n; i++) E.applyAnswer(a.st, id, {correct: true}); };

// junção
{
  const base = novo({xp: 100, coins: 50, mastery: {1: 40}, bought: ['bone']});
  const local = copia(base), nuvem = copia(base);
  Object.assign(local, {xp: 120, coins: 10, bought: ['bone', 'gato'], lidas: [1]}); local.mastery = {1: 60, 2: 10};
  Object.assign(nuvem, {xp: 130, coins: 80}); nuvem.mastery = {1: 90, 3: 20};
  const r = juntar(base, local, nuvem);
  assert.deepEqual([r.xp, r.coins, r.mastery, r.bought, r.lidas], [150, 40, {1: 100, 2: 10, 3: 20}, ['bone', 'gato'], [1]]);
  assert.deepEqual(juntar(base, base, nuvem), nuvem);
  assert.deepEqual(juntar(base, local, base), {...local});
}
// dois aparelhos jogando sem internet ao mesmo tempo não perdem nada
const A = aparelho(), B = aparelho();
A.st = novo(); const codigo = await A.nuvem.criar(A.st);
B.nuvem.entrar(codigo, await B.nuvem.buscar(codigo));
ganhar(A, 1, 3); ganhar(B, 1, 2);
await A.nuvem.sincronizar(); await B.nuvem.sincronizar(); await A.nuvem.sincronizar({puxar: true});
assert.equal(A.st.xp, 50); assert.equal(B.st.xp, 50); assert.equal(A.st.mastery[1], 50);
assert.equal(A.nuvem.info().situacao, 'salvo');
// resposta perdida: o que chegou não é somado de novo, e o que foi feito depois também chega
srv.cair = 'depois'; ganhar(A, 1); await A.nuvem.sincronizar(); assert.equal(A.nuvem.info().situacao, 'offline');
ganhar(A, 1); await A.nuvem.sincronizar();
srv.cair = null; await A.nuvem.sincronizar();
assert.equal(A.st.xp, 70); assert.equal(srv.conta.estado.xp, 70);
// sem internet: fica guardado e vai depois
srv.cair = 'antes'; ganhar(B, 2); await B.nuvem.sincronizar();
srv.cair = null; await B.nuvem.sincronizar();
assert.equal(srv.conta.estado.xp, 80); assert.equal(B.st.xp, 80);
// só andar pelo mapa não gera envio
const antes = srv.puts; B.st.pos = {w: 1, x: 5}; await B.nuvem.sincronizar(); assert.equal(srv.puts, antes);
// código renovado pelo professor: junta com o que ficou no aparelho
srv.cair = 'antes'; ganhar(B, 2); await B.nuvem.sincronizar(); srv.cair = null;
B.nuvem.entrar('DDDD-EEEE-FFFF', await B.nuvem.buscar('DDDD-EEEE-FFFF'), B.st); await B.nuvem.sincronizar();
assert.equal(srv.conta.estado.xp, 90);
// abrir outra jornada no meio de um envio não mistura as duas, e a primeira continua de onde parou
{
  const deB = B.st; ganhar(B, 2); const envio = B.nuvem.sincronizar();
  B.nuvem.usar('bia'); B.st = E.newState({id: 'bia', name: 'Bia', turma: ''}); await envio;
  assert.equal(B.st.xp, 0); assert.equal(B.nuvem.info(), null);
  B.nuvem.usar('ana'); B.st = deB; await B.nuvem.sincronizar({puxar: true});
  assert.deepEqual([B.st.xp, srv.conta.estado.xp, B.nuvem.info().situacao], [100, 100, 'salvo']);
}
// conta apagada ou código trocado: o jogo local continua
srv.conta = null; ganhar(B, 2); await B.nuvem.sincronizar();
assert.equal(B.nuvem.info().situacao, 'invalido'); assert.equal(B.st.xp, 110);
console.log('Nuvem ok: junção, dois aparelhos, falta de internet e troca de código.');
