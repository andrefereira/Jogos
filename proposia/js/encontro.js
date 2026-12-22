// Encontro online: colegas da mesma turma que estão jogando agora. Sem internet, sem turma ou com um servidor
// antigo, nada aparece e o jogo segue igual. O outro lado é proposia-servidor/src/sala.js.
import {SERVIDOR} from './nuvem_config.js';
import {chamar} from './nuvem.js';

const PASSO = 250;     // manda a posição no máximo 4 vezes por segundo
const SINAL = 30000;   // de quanto em quanto tempo confere se a conexão está viva
const ESPERAS = [3000, 10000, 30000, 60000];
const arred = n => Math.round(n * 100) / 100;

// conta(): {codigo, turma} da nuvem ou null · mudou(): alguém chegou, saiu ou trocou de mundo · gesto(k, qual)
export function criarEncontro({conta, mudou = () => {}, gesto = () => {}, servidor = SERVIDOR, Soquete = globalThis.WebSocket}) {
  const colegas = new Map(); // k -> {k, nome, w, x, y, v}; w = 0 quando está fora do mapa
  let eu = null, ws = null, chave = null, vez = 0, falhas = 0, relogio = null, sinal = null, vivo = true;
  let enviada = null, enviadaEm = 0;

  const mandar = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  const temAlguemAqui = () => [...colegas.values()].some(c => c.w === eu.w);
  function mandarMundo() { enviada = {x: eu.x, y: eu.y}; mandar({t: 'mundo', ...eu}); }

  function soltar() { // fecha tudo sem tentar de novo
    vez++; chave = null; clearTimeout(relogio); clearInterval(sinal);
    const velho = ws; ws = null; if (velho) velho.close();
    if (colegas.size) { colegas.clear(); mudou(); }
  }
  function tentarDepois() {
    const minha = chave; soltar(); chave = minha;
    relogio = setTimeout(() => { chave = null; conectar(); }, ESPERAS[Math.min(falhas++, ESPERAS.length - 1)]);
  }
  async function conectar() {
    const c = conta(), nova = servidor && c && c.turma && c.situacao !== 'invalido' && eu ? c.codigo + c.turma.codigo : null;
    if (nova === chave) return; // já está conectado, conectando ou esperando para tentar de novo
    soltar(); if (!nova) return;
    chave = nova; const minha = ++vez;
    let r;
    try { r = await chamar('POST', '/sala', {codigo: c.codigo, servidor}); } catch (e) {
      // 401, 404 e 409 não mudam se insistir; a próxima entrada no mapa tenta outra vez
      if (vez === minha && (e.status === 0 || e.status === 429 || e.status >= 500)) tentarDepois();
      return;
    }
    if (vez !== minha) return;
    const s = ws = new Soquete(servidor.replace(/^http/, 'ws') + `/sala/${r.sala}?ingresso=${r.ingresso}`);
    s.onopen = () => {
      if (ws !== s) return;
      vivo = true; mandarMundo();
      sinal = setInterval(() => { if (!vivo) { tentarDepois(); return; } vivo = false; s.send('ping'); }, SINAL);
    };
    s.onmessage = e => { if (ws === s) { vivo = true; if (e.data !== 'pong') receber(JSON.parse(e.data)); } };
    s.onclose = e => {
      if (ws !== s) return;
      // 4000: a jornada abriu em outro lugar; 4001: saiu da turma. Insistir faria os dois aparelhos brigarem.
      if (e.code === 4000 || e.code === 4001) { const minhaChave = chave; soltar(); chave = minhaChave; } else tentarDepois();
    };
  }
  function receber(m) {
    if (m.t === 'todos') { falhas = 0; colegas.clear(); for (const c of m.l) colegas.set(c.k, c); mudou(); }
    else if (m.t === 'chegou') {
      const {t, ...c} = m; colegas.set(c.k, c); mudou();
      // sem ninguém por perto os passos não são enviados; agora há alguém para ver onde o aluno está
      if (eu && c.w === eu.w) posicao(eu.x, eu.y, true);
    }
    else if (m.t === 'saiu') { if (colegas.delete(m.k)) mudou(); }
    else if (m.t === 'anda') { const c = colegas.get(m.k); if (c) { c.x = m.x; c.y = m.y; } }
    else if (m.t === 'gesto') { if (colegas.has(m.k)) gesto(m.k, m.g); }
  }
  function posicao(x, y, ja) {
    if (!eu || !eu.w) return;
    eu.x = arred(x); eu.y = arred(y);
    const agora = Date.now();
    if (!enviada || (eu.x === enviada.x && eu.y === enviada.y) || (!ja && agora - enviadaEm < PASSO) || !temAlguemAqui()) return;
    enviadaEm = agora; enviada = {x: eu.x, y: eu.y}; mandar({t: 'anda', ...enviada});
  }
  return {
    colegas, posicao,
    // o aluno entrou no mapa de um mundo; v = {avatar, chapeu, amigo, cor}, com os ids da loja
    entrar(w, x, y, v) {
      eu = {w, x: arred(x), y: arred(y), v};
      if (chave && !ws && !falhas) chave = null; // tinha desistido (4000, 4001 ou recusa): tenta de novo
      if (ws && ws.readyState === 1) mandarMundo();
      conectar();
    },
    // foi para uma missão, a escola, a loja...: continua na lista, mas some do mapa
    pausar() { if (eu && eu.w) { eu.w = 0; mandar({t: 'mundo', ...eu}); } },
    conferir: conectar, // a conta ou a turma pode ter mudado
    sair() { eu = null; soltar(); falhas = 0; },
    gesto(g) { if (eu && eu.w && temAlguemAqui()) mandar({t: 'gesto', g}); },
  };
}
