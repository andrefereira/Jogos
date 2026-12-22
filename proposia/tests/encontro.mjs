// Testa a conexão com os colegas usando um servidor e um WebSocket de mentira.
import assert from 'node:assert/strict';
import {criarEncontro} from '../js/encontro.js';

let status = 200, pedidos = 0; const soquetes = [];
globalThis.fetch = async () => { pedidos++; return new Response(JSON.stringify(status === 200 ? {sala: 's', ingresso: 'i'} : {erro: 'x'}), {status}); };
class Soquete {
  constructor(url) { this.url = url; this.readyState = 0; this.enviadas = []; soquetes.push(this); }
  send(t) { this.enviadas.push(JSON.parse(t)); }
  close(code = 1000) { if (this.readyState === 3) return; this.readyState = 3; this.onclose({code}); }
  abrir() { this.readyState = 1; this.onopen(); }
  chega(m) { this.onmessage({data: JSON.stringify(m)}); }
}
const tique = () => new Promise(r => setTimeout(r, 5));
const conta = {codigo: 'C', turma: {codigo: 'T'}, situacao: 'salvo'}, bia = {k: 'b', nome: 'Bia', w: 1, x: 2, y: 2, v: {}};
let atual = conta; const gestos = [];
const novo = (servidor = 'https://x') => criarEncontro({servidor, Soquete, conta: () => atual, gesto: (k, g) => gestos.push(k + g)});

// sem servidor, sem conta ou sem turma: nenhum pedido
novo('').entrar(1, 1, 1, {}); atual = null; novo().entrar(1, 1, 1, {}); atual = {...conta, turma: null}; novo().entrar(1, 1, 1, {});
await tique(); assert.equal(pedidos, 0); atual = conta;

const e = novo(); e.entrar(1, 1, 1, {}); await tique();
const s = soquetes[0]; assert.equal(s.url, 'wss://x/sala/s?ingresso=i'); s.abrir(); s.chega({t: 'todos', l: []});
// sozinho, os passos não são enviados; quando alguém chega, vai a posição atual
e.posicao(3, 3); e.gesto('acenar'); assert.deepEqual(s.enviadas.map(m => m.t), ['mundo']);
s.chega({t: 'chegou', ...bia}); assert.deepEqual(s.enviadas.at(-1), {t: 'anda', x: 3, y: 3});
for (let i = 0; i < 50; i++) e.posicao(3 + i / 10, 3); assert.equal(s.enviadas.length, 2); // no máximo 4 por segundo
await new Promise(r => setTimeout(r, 260)); e.posicao(9, 3); assert.equal(s.enviadas.at(-1).x, 9);
s.chega({t: 'anda', k: 'b', x: 5, y: 6}); assert.equal(e.colegas.get('b').x, 5);
s.chega({t: 'gesto', k: 'b', g: 'festa'}); assert.deepEqual(gestos, ['bfesta']);
e.pausar(); assert.equal(s.enviadas.at(-1).w, 0); const n = s.enviadas.length; e.posicao(1, 1); assert.equal(s.enviadas.length, n);
// aberto em outro aparelho: não briga pela vaga, só volta quando o aluno entra no mapa de novo
s.close(4000); await tique(); e.conferir(); await tique(); assert.equal(soquetes.length, 1); assert.equal(e.colegas.size, 0);
e.entrar(1, 1, 1, {}); await tique(); assert.equal(soquetes.length, 2);
// saiu da turma: desconecta
soquetes[1].abrir(); atual = {...conta, turma: null}; e.conferir(); assert.equal(soquetes[1].readyState, 3); atual = conta;
// servidor antigo, sem a sala: desiste em silêncio
status = 404; const p = pedidos; const v = novo(); v.entrar(1, 1, 1, {}); await tique(); v.conferir(); await tique(); assert.equal(pedidos, p + 1);
e.sair(); v.sair();
console.log('Encontro ok: sozinho, com colegas, outro aparelho, fora da turma e servidor antigo.');
