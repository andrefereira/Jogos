// Progresso na nuvem. O jogo continua gravando no aparelho; aqui as mudanças são enviadas quando há internet.
import {SERVIDOR} from './nuvem_config.js';
import {chaveNuvem} from './jornadas.js';

const ESPERA = 15000; // junta as mudanças e envia no máximo uma vez neste intervalo
const copia = o => JSON.parse(JSON.stringify(o));
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const semPosicao = ({pos, ...resto}) => resto; // só andar pelo mapa não vale um envio

export class ErroNuvem extends Error {
  constructor(status, mensagem, dados = {}) { super(mensagem); this.status = status; this.dados = dados; } // status 0 = sem conexão
}

export async function chamar(metodo, caminho, {codigo, corpo, servidor = SERVIDOR, sobreviver = false} = {}) {
  let r, dados;
  try {
    r = await fetch(servidor + caminho, {
      method: metodo, keepalive: sobreviver, signal: AbortSignal.timeout(12000),
      headers: {...(codigo && {Authorization: 'Bearer ' + codigo}), ...(corpo && {'Content-Type': 'application/json'})},
      body: corpo && JSON.stringify(corpo),
    });
    dados = await r.json();
  } catch (e) { throw new ErroNuvem(0, 'Não consegui falar com o servidor. Confira a internet e tente de novo.'); }
  if (!r.ok) throw new ErroNuvem(r.status, dados.erro, dados);
  return dados;
}

// Junta o que mudou neste aparelho com o que mudou na nuvem desde a última vez em que os dois estavam iguais (base).
export function juntar(base, local, nuvem) {
  const r = copia(nuvem);
  const somar = (b = 0, l = 0, n = 0) => Math.max(0, n + l - b);
  for (const k of ['xp', 'coins', 'missions']) r[k] = somar(base[k], local[k], nuvem[k]);
  for (const id of Object.keys(local.mastery)) r.mastery[id] = Math.min(100, somar(base.mastery[id], local.mastery[id], nuvem.mastery[id]));
  for (const k of ['bought', 'lidas', 'explicadas']) if (local[k] || nuvem[k]) r[k] = [...new Set([...(nuvem[k] || []), ...(local[k] || [])])];
  for (const [k, v] of Object.entries(local.recent)) if (!igual(v, base.recent[k])) r.recent[k] = v;
  const vistos = new Set(nuvem.log.map(x => x.t + ':' + x.skill));
  r.log = [...nuvem.log, ...local.log.filter(x => !vistos.has(x.t + ':' + x.skill))].sort((a, b) => a.t - b.t).slice(-200);
  for (const k of ['equipped', 'avatar', 'settings', 'pos', 'fog', 'errors']) if (local[k] !== undefined && !igual(local[k], base[k])) r[k] = local[k];
  return copia(r);
}

// Cuida de uma jornada por vez, escolhida com usar(). ler(): estado aberto no jogo ou null · trocar(estado): põe outro estado no jogo · mudou(): atualiza a tela
export function criarNuvem({ler, trocar, mudou = () => {}, servidor = SERVIDOR, armazem, espera = ESPERA}) {
  let id = null, c = null, andando = null, relogio = null, semConexao = false;
  const guardar = () => { try { c ? armazem.setItem(chaveNuvem(id), JSON.stringify(c)) : armazem.removeItem(chaveNuvem(id)); } catch (e) {} };
  function usar(novo) {
    clearTimeout(relogio); relogio = null; id = novo; c = null; semConexao = false;
    try { c = JSON.parse(armazem.getItem(chaveNuvem(id))); } catch (e) {}
  }
  const pedir = (metodo, caminho, op) => chamar(metodo, caminho, {servidor, codigo: c && c.codigo, ...op});
  const sujo = () => { const st = ler(); return !!(c && st && (c.pendente || !igual(semPosicao(st), semPosicao(c.base)))); };

  function receber(r) { // progresso que veio da nuvem
    trocar(juntar(c.base, ler(), r.estado));
    c.base = r.estado; c.versao = r.versao; c.turma = r.turma; c.pendente = null; guardar();
  }

  async function passos(conta, {puxar, sobreviver}) {
    for (let i = 0; i < 6; i++) {
      if (c !== conta || !ler()) return;
      if (!sujo()) {
        if (!puxar) return;
        const r = await pedir('GET', '/progresso');
        if (c !== conta || !ler()) return;
        puxar = false;
        if (r.versao !== c.versao) receber(r); else { c.turma = r.turma; guardar(); }
        continue;
      }
      // Um envio sem resposta é repetido igual, porque pode ter chegado: assim nada é somado duas vezes.
      if (!c.pendente) { c.pendente = {envio: crypto.randomUUID(), estado: copia(ler())}; guardar(); }
      const p = c.pendente;
      try {
        const r = await pedir('PUT', '/progresso', {corpo: {estado: p.estado, versao: c.versao, envio: p.envio}, sobreviver});
        if (c !== conta) return;
        c.base = p.estado; c.versao = r.versao; c.turma = r.turma; c.pendente = null; guardar();
      } catch (e) {
        if (e.status !== 409 || c !== conta || !ler()) throw e;
        if (e.dados.envio === p.envio) { c.base = p.estado; c.versao = e.dados.versao; c.pendente = null; guardar(); }
        else receber(e.dados);
      }
    }
  }

  function sincronizar(op = {}) {
    if (!c || c.invalido) return Promise.resolve();
    clearTimeout(relogio); relogio = null;
    if (andando && andando.conta === c) return andando.fim;
    const conta = c, esta = {conta};
    andando = esta; esta.fim = passos(conta, op).then(() => { semConexao = false; }, e => {
      if (c !== conta) return;
      if (e.status === 401) { c.invalido = true; guardar(); }
      semConexao = e.status === 0;
      if (e.status !== 0 && e.status !== 401) console.error(e);
    }).finally(() => { if (andando === esta) andando = null; mudou(); });
    return esta.fim;
  }

  return {
    ativa: !!servidor,
    usar,
    sincronizar,
    agendar() { if (c && !c.invalido && !relogio) relogio = setTimeout(sincronizar, espera); },
    info() {
      if (!c) return null;
      return {codigo: c.codigo, turma: c.turma, situacao: c.invalido ? 'invalido' : semConexao ? 'offline' : sujo() ? 'pendente' : 'salvo'};
    },
    // cria a conta com o progresso atual
    async criar(estado, turma) {
      const e = copia(estado), r = await pedir('POST', '/alunos', {codigo: null, corpo: {estado: e, turma: turma || null}});
      usar(e.student.id);
      c = {codigo: r.codigo, versao: r.versao, turma: r.turma, base: e, pendente: null}; semConexao = false; guardar();
      return r.codigo;
    },
    buscar: codigo => pedir('GET', '/progresso', {codigo}),
    // entra com um código já conferido por buscar(); local é a mesma jornada guardada neste aparelho, se houver
    entrar(codigo, r, local) {
      usar(r.estado.student.id);
      const base = c && (c.pendente && c.pendente.envio === r.envio ? c.pendente.estado : c.base);
      c = {codigo: codigo.trim().toUpperCase(), versao: r.versao, turma: r.turma, base: base || r.estado, pendente: null};
      if (local && base) { trocar(local); receber(r); return; }
      // sem saber a partir de onde os dois se separaram, fica o que avançou mais
      trocar(copia(local && local.xp > r.estado.xp ? local : r.estado)); guardar();
    },
    async trocarTurma(turma) { const r = await pedir('PUT', '/progresso/turma', {corpo: {turma}}); c.turma = r.turma; guardar(); },
    async apagarConta() { await pedir('DELETE', '/progresso'); c = null; guardar(); },
    // esquece a conta neste aparelho; o que está na nuvem continua lá
    sair() { clearTimeout(relogio); relogio = null; c = null; guardar(); },
  };
}
