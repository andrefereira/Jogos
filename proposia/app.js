// Interface do jogo Proposia. Usa o motor em js/ (engine, skills, content) sem alterá-lo.
import * as E from './js/engine.js';
import {SKILLS, WORLDS, MOEDA, skillById, worldSkills} from './js/skills.js';
import {ESCOLA} from './js/escola.js';
import {EXPLICA, GUIA_PERSONAGEM} from './js/explicacoes.js';
import {criarMapa} from './mapa.js';
import {criarMusica, FAIXAS} from './musica.js';
import {criarNuvem} from './js/nuvem.js';
import {criarEncontro} from './js/encontro.js';
import {armazemDoNavegador, criarJornadas} from './js/jornadas.js';

const armazem = armazemDoNavegador(), jornadas = criarJornadas(armazem);
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

const ICONE_MUNDO = {1: '🏛️', 2: '⛰️', 3: '🌊', 4: '🏗️'};
const AVATAR_BASE = '🧒';

// Catálogo da loja: cada mundo tem a sua loja, que abre junto com o portal do mundo.
const ITENS = [
  {id: 'bone',      mundo: 1, slot: 'chapeu', ic: '🧢', nome: 'Boné de explorador', preco: 20},
  {id: 'cartola',   mundo: 1, slot: 'chapeu', ic: '🎩', nome: 'Cartola do Governador', preco: 50},
  {id: 'cor-menta', mundo: 1, slot: 'cor', cor: '#7effd4', nome: 'Moldura menta', preco: 15},
  {id: 'gato',      mundo: 1, slot: 'amigo', ic: '🐱', nome: 'Gato curioso', preco: 40},
  {id: 'capelo',    mundo: 2, slot: 'chapeu', ic: '🎓', nome: 'Capelo do Construtor', preco: 70},
  {id: 'cor-verde', mundo: 2, slot: 'cor', cor: '#4ade80', nome: 'Moldura das colinas', preco: 25},
  {id: 'coruja',    mundo: 2, slot: 'amigo', ic: '🦉', nome: 'Coruja sábia', preco: 80},
  {id: 'lacinho',   mundo: 2, slot: 'chapeu', ic: '🎀', nome: 'Laço da feira', preco: 35},
  {id: 'cor-azul',  mundo: 3, slot: 'cor', cor: '#60a5fa', nome: 'Moldura do rio', preco: 30},
  {id: 'peixe',     mundo: 3, slot: 'amigo', ic: '🐟', nome: 'Peixinho do rio', preco: 60},
  {id: 'tartaruga', mundo: 3, slot: 'amigo', ic: '🐢', nome: 'Tartaruga da margem', preco: 90},
  {id: 'chapeu-praia', mundo: 3, slot: 'chapeu', ic: '👒', nome: 'Chapéu da margem', preco: 55},
  {id: 'capacete',  mundo: 4, slot: 'chapeu', ic: '⛑️', nome: 'Capacete de engenheiro', preco: 80},
  {id: 'cor-ouro',  mundo: 4, slot: 'cor', cor: '#ffd700', nome: 'Moldura de ouro', preco: 120},
  {id: 'coroa',     mundo: 4, slot: 'chapeu', ic: '👑', nome: 'Coroa de Proposia', preco: 200},
  {id: 'dragao',    mundo: 4, slot: 'amigo', ic: '🐉', nome: 'Dragão das provas', preco: 160},
];
const NOME_SLOT = {chapeu: 'Chapéus', amigo: 'Companheiros', cor: 'Molduras'};

let st = null;          // estado do aluno
let mundoAtual = 1;     // aba aberta no mapa
let missao = null;      // missão em andamento
let qi = 0;             // índice da questão atual
let resposta = null;    // resposta escolhida (índice ou texto)
let usouDica = false;
let antes = null;       // domínio antes da missão (para o resultado)

// ---------- salvar / carregar ----------
function salvar() { jornadas.gravar(st); nuvem.agendar(); }

// ---------- nuvem ----------
const nuvem = criarNuvem({
  armazem, ler: () => st,
  trocar: novo => { st = novo; jornadas.gravar(st); },
  mudou: () => { if (!st) return; encontro.conferir(); atualizarHud(); if ($('tela-perfil').classList.contains('ativa')) cartaoNuvem(); },
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { nuvem.sincronizar({sobreviver: true}); encontro.sair(); }
  else { nuvem.sincronizar({puxar: true}); if ($('tela-mapa').classList.contains('ativa')) aparecer(); }
});
window.addEventListener('online', () => nuvem.sincronizar({puxar: true}));

// ---------- colegas online ----------
const encontro = criarEncontro({conta: () => nuvem.info(), mudou: () => barraColegas(), gesto: (k, g) => { if (mapa) mapa.gestoDe(k, g); }});
function aparecer() {
  const {w, x, y} = mapa.pos, eq = st.equipped || {};
  encontro.entrar(w, x, y, {avatar: st.avatar || 'menino', chapeu: eq.chapeu || null, amigo: eq.amigo || null, cor: eq.cor || null});
  barraColegas();
}
function barraColegas() {
  const l = [...encontro.colegas.values()], aqui = c => mapa && c.w === mapa.mundo;
  $('colegas').hidden = !l.length; $('gestos').hidden = !l.some(aqui);
  l.sort((a, b) => aqui(b) - aqui(a) || a.nome.localeCompare(b.nome, 'pt-BR'));
  $('colegas-lista').replaceChildren(...l.map(c => {
    const b = el('button', 'colega' + (aqui(c) ? ' aqui' : '')), onde = aqui(c) ? 'ir até' : c.w ? WORLDS[c.w - 1].nome : 'fora do mapa';
    b.append(el('b', null, c.nome), el('small', null, onde));
    b.addEventListener('click', () => {
      if (!aqui(c)) toast(c.w ? `${c.nome} está em ${WORLDS[c.w - 1].nome}. Vá pelo portal!` : `${c.nome} está fora do mapa agora.`);
      else if (!mapa.irAteColega(c.k)) toast('Não achei um caminho até ' + c.nome + '.');
    });
    return b;
  }));
}
document.querySelectorAll('#gestos button').forEach(b => b.addEventListener('click', () => { mapa.gesto(b.dataset.g); encontro.gesto(b.dataset.g); }));

async function ocupado(botao, acao) {
  botao.disabled = true;
  try { return await acao(); } finally { botao.disabled = false; }
}
let depoisDoCodigo = null;
function telaCodigo(codigo, depois) { $('codigo-novo').textContent = codigo; depoisDoCodigo = depois; mostrar('tela-codigo'); }
$('btn-codigo-ok').addEventListener('click', () => depoisDoCodigo());
$('btn-copiar-codigo').addEventListener('click', () => copiar($('codigo-novo').textContent));
async function copiar(t) {
  try { await navigator.clipboard.writeText(t); toast('Código copiado.'); } catch (e) { toast('Não consegui copiar. Anote o código no caderno.'); }
}

// ---------- telas ----------
function mostrar(id) {
  document.querySelectorAll('.tela').forEach(t => t.classList.toggle('ativa', t.id === id));
  document.body.classList.toggle('modo-mapa', id === 'tela-mapa');
  window.scrollTo(0, 0);
}
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600);
}
function corFundo(w) { for (let i = 1; i <= 4; i++) document.body.classList.toggle('mundo-' + i, i === w); }

function desenharAvatar(box) {
  const im = document.createElement('img'); im.src = 'img/s_' + (st.avatar || 'menino') + '.png'; im.alt = ''; im.className = 'av-img';
  box.replaceChildren(im);
  const eq = st.equipped || {};
  const it = id => ITENS.find(i => i.id === id);
  if (eq.chapeu && it(eq.chapeu)) box.append(el('span', 'chapeu', it(eq.chapeu).ic));
  if (eq.amigo && it(eq.amigo)) box.append(el('span', 'amigo', it(eq.amigo).ic));
  box.style.setProperty('--cor-av', eq.cor && it(eq.cor) ? it(eq.cor).cor : '');
}
function atualizarHud() {
  $('hud-nome').textContent = st.student.name;
  $('hud-turma').textContent = st.student.turma || '';
  $('hud-xp').textContent = st.xp;
  $('hud-moedas').textContent = st.coins;
  desenharAvatar($('hud-avatar'));
}

// ---------- início ----------
function telaInicio() {
  corFundo(1); st = null; encontro.sair();
  $('nome').value = $('turma').value = $('codigo-turma').value = $('codigo-aluno').value = '';
  listarJornadas();
  $('nuvem-turma').hidden = $('codigo-box').hidden = $('link-professor').hidden = !nuvem.ativa;
  mostrar('tela-inicio');
}
$('btn-comecar').addEventListener('click', () => ocupado($('btn-comecar'), async () => {
  const nome = $('nome').value.trim();
  if (!nome) { $('nome').focus(); toast('Escreva o seu nome para começar.'); return; }
  const turma = $('turma').value.trim(), codigoTurma = $('codigo-turma').value.trim();
  const novo = E.newState({id: nome.toLowerCase() + '-' + Date.now().toString(36), name: nome, turma});
  novo.avatar = avatarEscolhido;
  let codigo = null;
  if (nuvem.ativa && codigoTurma) {
    try { codigo = await nuvem.criar(novo, codigoTurma); } catch (e) {
      if (e.status !== 0) { toast(e.message); return; }
      toast('Sem internet: a jornada começa só neste aparelho. Entre na turma depois, em Meu progresso.');
    }
  }
  st = novo; if (!codigo) nuvem.usar(st.student.id);
  mundoAtual = 1;
  if (!jornadas.gravar(st)) toast('Este aparelho está sem espaço para guardar a jornada.');
  if (codigo) telaCodigo(codigo, telaMapa); else telaMapa();
}));
$('codigo-turma').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-comecar').click(); });

// entrar com o código em outro aparelho
$('btn-codigo').addEventListener('click', () => ocupado($('btn-codigo'), async () => {
  const codigo = $('codigo-aluno').value.trim();
  if (!codigo) { $('codigo-aluno').focus(); return; }
  let r; try { r = await nuvem.buscar(codigo); } catch (e) { toast(e.message); return; }
  nuvem.entrar(codigo, r, jornadas.ler(r.estado.student.id)); continuar();
}));
$('codigo-aluno').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-codigo').click(); });
let avatarEscolhido = 'menina';
document.querySelectorAll('.av-op').forEach(b => b.addEventListener('click', () => {
  avatarEscolhido = b.dataset.av; document.querySelectorAll('.av-op').forEach(x => x.classList.toggle('ativo', x === b));
}));
$('nome').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-comecar').click(); });
function continuar() { mundoAtual = st.pos && st.pos.w ? st.pos.w : mundoMaisAlto(); telaMapa(); nuvem.sincronizar({puxar: true}); }
function listarJornadas() {
  const l = jornadas.listar(), box = $('jornadas'); $('jornadas-box').hidden = !l.length;
  $('jornadas-titulo').textContent = l.length === 1 ? 'Continuar a jornada' : 'Quem vai jogar?';
  $('novo-titulo').hidden = !l.length;
  box.replaceChildren(...l.map(s => {
    const b = el('button', 'jornada'), im = el('img'), tx = el('span', 'jornada-tx');
    im.src = 'img/s_' + (s.avatar || 'menino') + '.png'; im.alt = '';
    tx.append(el('b', null, s.student.name), el('small', null, [s.student.turma, `⭐ ${s.xp} XP`, nuvem.ativa && jornadas.naNuvem(s.student.id) && '☁️ na nuvem'].filter(Boolean).join(' · ')));
    b.append(im, tx, el('span', 'jornada-ir', '▶'));
    b.addEventListener('click', () => { st = jornadas.ler(s.student.id); if (!st) { listarJornadas(); return; } nuvem.usar(st.student.id); continuar(); });
    return b;
  }));
}

function mundoMaisAlto() { let w = 1; for (const m of WORLDS) if (E.portalOpen(st, m.id)) w = m.id; return w; }

// ---------- mapa (cenário para andar) ----------
const GUIA_IMG = {'Senhor x': 'senhorx', 'Mestre Inferêncio': 'inferencio', 'General E': 'generale', 'Senhor OU': 'senhorou',
  'Engenheiro Aparência': 'aparencia', 'Governador de Proposia': 'governador', 'Mestra de Dança': 'mestradanca', 'Criatura-proposição': 'criatura_feliz'};
const ROSTO = {senhorx: 1, inferencio: 1, generale: 1, senhorou: 1, aparencia: 1, governador: 1};
const imgGuia = nome => { const k = GUIA_IMG[nome]; if (!k) return null; return ROSTO[k] ? 'img/r_' + k + '.jpg' : 'img/s_' + k + '.png'; };
const FALAS = {
  senhorx: ['Aqui só entram proposições: frases que são verdadeiras ou falsas!', 'Perguntas e ordens não passam pela Imigração.'],
  governador: ['Bem-vindo a Proposia! Os lugares trancados abrem quando você treina os anteriores.', 'Na Praça Central tudo começa: verdadeiro ou falso?'],
  generale: ['No meu quartel, “p e q” só é verdadeira quando as duas são verdadeiras!'],
  senhorou: ['Com o OU, basta uma ser verdadeira. Quer um sorvete?', 'Na minha loja tem coisas bonitas para o seu personagem.'],
  mestradanca: ['No ↔, os dois dançam juntos: ou os dois são V, ou os dois são F.'],
  inferencio: ['Uma ponte firme leva de premissas verdadeiras a uma conclusão verdadeira.', 'Visite a escola para conhecer minhas ferramentas!'],
  aparencia: ['Minhas pontes são lindas... mas nem todas ficam de pé!', 'Cuidado com a ponte que afirma o consequente.'],
};
let mapa = null;
const musica = criarMusica(f => { $('tocando').hidden = !f; if (f) $('tocando-nome').textContent = f.titulo; });
function botaoSom() { $('btn-som').textContent = musica.ligado ? '🔊' : '🔇'; }
$('btn-som').addEventListener('click', () => {
  if (mapa) musica.entrarNoMundo(mapa.mundo);
  musica.ligar(!musica.ligado); st.settings = st.settings || {}; st.settings.sound = musica.ligado; salvar(); botaoSom();
});
$('btn-proxima-musica').addEventListener('click', () => musica.proxima());
for (const f of Object.values(FAIXAS)) { const li = document.createElement('li'); li.textContent = f.titulo + ' — ' + f.credito; $('lista-creditos').append(li); }
const ICONE_LUGAR = {2: '🛂', 4: '🪞', 7: '🍦', 9: '💃', 1: '⛲', 11: '🏰', 15: '🙂', 16: '🙁', 17: '🌼', 34: '🏰'};
function infoObjeto(o) {
  if (o.tipo === 'lugar') {
    const s = skillById(o.skill), m = E.mastery(st, s.id), lib = E.unlocked(st, s.id);
    return {nome: s.lugar, trancado: !lib, dominio: lib ? m : null, icone: !lib ? '🔒' : E.level(m) === 'dominada' ? '★' : null};
  }
  const w = WORLDS[mapa.mundo - 1];
  if (o.tipo === 'escola') return {nome: 'Escola · ' + w.escola.guia, icone: '🏫'};
  if (o.tipo === 'loja') return {nome: w.loja.nome, icone: '🛍️'};
  if (o.tipo === 'portal') { const d = WORLDS[o.para - 1]; return {nome: '→ ' + d.nome, trancado: !E.portalOpen(st, o.para), icone: '🌀'}; }
  return {nome: ''};
}
// v = {avatar, chapeu, amigo, cor}: ids da loja. Só o que está no catálogo aparece, também quando vem de um colega.
function visualDe(v) {
  const it = (slot, campo) => { const i = ITENS.find(x => x.id === v[slot] && x.slot === slot); return i ? i[campo] : null; };
  return {avatar: v.avatar === 'menina' ? 'menina' : 'menino', chapeu: it('chapeu', 'ic'), amigo: it('amigo', 'ic'), cor: it('cor', 'cor')};
}
const visual = () => visualDe({...st.equipped, avatar: st.avatar});
function acaoObjeto(o) {
  if (o.tipo === 'conversa') { mapa.conversar(o.npc); return; }
  if (o.tipo === 'lugar') { if (E.unlocked(st, o.skill)) { sairDoMapa(); iniciarMissao(o.skill); } else toast('Este lugar ainda está trancado.'); }
  else if (o.tipo === 'escola') { sairDoMapa(); telaEscola(mapa.mundo); }
  else if (o.tipo === 'loja') { sairDoMapa(); telaLoja(); }
  else if (o.tipo === 'portal') {
    if (!E.portalOpen(st, o.para)) { toast('Portal fechado. Chegue a ' + E.RULE.portal + '% de domínio médio no mundo anterior.'); return; }
    const de = mapa.mundo; mundoAtual = o.para;
    mapa.carregar(o.para, null);
    const volta = mapa.mapa.objs.find(x => x.tipo === 'portal' && x.para === de);
    if (volta) mapa.carregar(o.para, {x: volta.porta[0] + .5, y: volta.porta[1] + .5});
    st.pos = mapa.pos; salvar(); aparecer(); cabecalhoMundo(); musica.entrarNoMundo(o.para); toast('🌀 Bem-vindo a ' + WORLDS[o.para - 1].nome + '!');
  }
}
function painelPerto(o) {
  const box = $('painel-perto'); box.replaceChildren();
  if (!o) { box.append(el('div', 'dica-andar', '🚶 Ande até a porta de um lugar para entrar. Toque nas pessoas para conversar.')); return; }
  const bts = el('div', 'bts');
  const botao = (txt, cls, fn) => { const b = el('button', 'btn pequeno ' + cls, txt); b.addEventListener('click', fn); bts.append(b); return b; };
  const rosto = src => { const i = el('img', 'rosto'); i.src = src; i.alt = ''; return i; };
  const tx = el('div', 'tx');
  if (o.tipo === 'conversa') {
    const n = o.npc;
    box.append(rosto('img/' + n.img));
    if (n.tipo === 'guia') {
      const s = skillById(n.obj.skill);
      tx.append(el('b', null, n.nome), el('div', 'falta', 'Explica: ' + s.nome));
      box.append(tx, bts); botao('💡 Explicação', 'ouro', () => abrirExplicacao(s.id)); return;
    }
    tx.append(el('b', null, n.tipo === 'criatura' ? 'Criatura-proposição' : nomeGente(n.nome)), el('div', 'falta', n.tipo === 'criatura' ? 'Toque para ouvir o que ela afirma.' : 'Toque para conversar.'));
    box.append(tx, bts); botao('💬 Conversar', 'ouro', () => mapa.conversar(n)); return;
  }
  if (o.tipo === 'lugar') {
    const s = skillById(o.skill), m = E.mastery(st, s.id), lib = E.unlocked(st, s.id), src = imgGuia(s.quem);
    if (src) box.append(rosto(src)); else box.append(el('div', 'ic', ICONE_LUGAR[s.id] || '🏠'));
    tx.append(el('small', null, `Lição ${s.licao} · ${s.lugar}`), el('b', null, s.nome));
    if (lib) { const br = el('div', 'barra'); const i = el('i'); i.style.width = m + '%'; br.append(i); tx.append(br, el('div', 'falta', `Domínio: ${m}% · com ${s.quem}`)); }
    else tx.append(el('div', 'falta', '🔒 Precisa de ' + E.RULE.desbloqueio + '% em: ' + E.missing(st, s.id).map(x => x.nome).join(', ')));
    box.append(tx, bts);
    if (lib) botao('⚔️ Entrar', 'ouro', () => acaoObjeto(o));
    botao('💡 Explicação', 'claro', () => abrirExplicacao(s.id));
    return;
  }
  const w = WORLDS[mapa.mundo - 1];
  if (o.tipo === 'escola') {
    const src = w.id === 1 ? 'img/r_senhorx.jpg' : w.id >= 3 ? 'img/r_inferencio.jpg' : null;
    if (src) box.append(rosto(src)); else box.append(el('div', 'ic', '👷'));
    tx.append(el('small', null, w.escola.nome), el('b', null, 'Escola de ' + w.nome), el('div', 'falta', 'Aprenda os conceitos de cada lição antes das missões.'));
    box.append(tx, bts); botao('🏫 Entrar', 'ouro', () => acaoObjeto(o)); return;
  }
  if (o.tipo === 'loja') {
    box.append(el('div', 'ic', '🛍️')); tx.append(el('small', null, 'Loja'), el('b', null, w.loja.nome), el('div', 'falta', 'Atendimento: ' + w.loja.dono));
    box.append(tx, bts); botao('🛍️ Entrar', 'ouro', () => acaoObjeto(o)); return;
  }
  if (o.tipo === 'portal') {
    const d = WORLDS[o.para - 1], ab = E.portalOpen(st, o.para);
    box.append(el('div', 'ic', ab ? '🌀' : '🔒'));
    tx.append(el('small', null, 'Portal'), el('b', null, 'Para ' + d.nome), el('div', 'falta', ab ? d.tema : `Abre com ${E.RULE.portal}% de domínio médio em ${WORLDS[o.para - 2] ? WORLDS[o.para - 2].nome : 'o mundo anterior'}.`));
    box.append(tx, bts); if (ab) botao('🌀 Atravessar', 'ouro', () => acaoObjeto(o));
  }
}
// ---------- guia na porta de cada lugar ----------
function guiaDoLugar(o) {
  const s = skillById(o.skill), k = GUIA_IMG[s.quem];
  if (GUIA_PERSONAGEM[s.id] && k) return {img: 's_' + k + '.png', nome: s.quem};
  const feliz = s.id !== 16; // no Vale dos Sempre Tristes quem explica é um pergaminho triste
  return {img: feliz ? 's_criatura_feliz.png' : 's_criatura_triste.png', nome: 'Pergaminho-proposição', criatura: true, feliz};
}
function abrirExplicacao(id) {
  const s = skillById(id), x = EXPLICA[id]; if (!x) return;
  const g = guiaDoLugar({skill: id}) || {img: 's_governador.png', nome: s.quem};
  if (!(st.explicadas || []).includes(id)) { st.explicadas = [...(st.explicadas || []), id]; salvar(); }
  if (mapa) mapa.parar();
  fecharExplicacao(false);
  const fundo = el('div', 'explica-fundo'); fundo.id = 'explica';
  const box = el('div', 'explica'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', s.nome);
  const topo = el('div', 'explica-topo');
  const im = el('img', 'explica-guia'); im.src = 'img/' + g.img; im.alt = '';
  const cab = el('div'); cab.append(el('small', null, `Lição ${s.licao} · ${s.lugar}`), el('h3', null, s.nome), el('div', 'explica-fala', '💬 ' + x.fala));
  topo.append(im, cab);
  const regra = el('div', 'explica-regra'); regra.append(el('b', null, '📌 O que guardar')); const rt = el('div'); rt.innerHTML = x.regra; regra.append(rt);
  const ex = el('div', 'explica-ex'); ex.append(el('b', null, '✏️ Exemplo')); const ul = el('ul');
  for (const l of x.ex) { const li = el('li'); li.innerHTML = l; ul.append(li); } ex.append(ul);
  box.append(topo, regra, ex);
  if (x.cuidado) { const c = el('div', 'explica-cuidado'); c.innerHTML = '⚠️ ' + x.cuidado; box.append(c); }
  const bts = el('div', 'explica-bts');
  const b = (t, cls, fn) => { const k = el('button', 'btn ' + cls, t); k.addEventListener('click', fn); bts.append(k); return k; };
  const lib = E.unlocked(st, id);
  if (lib) b('⚔️ Treinar agora', 'ouro', () => { fecharExplicacao(false); sairDoMapa(); iniciarMissao(id); });
  b('📖 Aula completa', 'claro', () => { fecharExplicacao(false); sairDoMapa(); telaEscola(s.mundo, id); });
  b('Fechar', 'claro', () => fecharExplicacao(true));
  if (!lib) box.append(el('p', 'explica-tranca', '🔒 Este lugar abre com ' + E.RULE.desbloqueio + '% em: ' + E.missing(st, id).map(m => m.nome).join(', ') + '.'));
  box.append(bts); fundo.append(box);
  fundo.addEventListener('click', e => { if (e.target === fundo) fecharExplicacao(true); });
  $('tela-mapa').append(fundo);
  bts.querySelector('button').focus();
}
function fecharExplicacao(voltar) {
  const f = $('explica'); if (!f) return; f.remove();
  if (voltar && mapa && $('tela-mapa').classList.contains('ativa')) mapa.iniciar();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('explica')) fecharExplicacao(true); });
function nomeGente(k) { return Object.keys(GUIA_IMG).find(n => GUIA_IMG[n] === k) || 'Morador'; }
function criarMapaSeNecessario() {
  if (mapa) return;
  mapa = criarMapa($('mapa'), {
    info: infoObjeto, visual, visualDe, colegas: () => encontro.colegas, andou: encontro.posicao, pulou: () => encontro.gesto('pular'), acao: acaoObjeto, perto: painelPerto,
    chegou: o => painelPerto(o),
    mudouPosicao: pos => { st.pos = pos; salvar(); },
    fala: k => { const f = FALAS[k] || ['Olá!']; return f[Math.floor(Math.random() * f.length)]; },
    guia: guiaDoLugar,
    guiaNovo: o => !(st.explicadas || []).includes(o.skill),
    saudacao: o => { const s = skillById(o.skill); return `Aqui você treina “${s.nome}”. Toque em mim que eu explico!`; },
    explicar: o => abrirExplicacao(o.skill),
  });
  document.querySelectorAll('#dpad button').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); mapa.segurar(k, true); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => mapa.segurar(k, false));
  });
}
function cabecalhoMundo() {
  const w = WORLDS[mapa.mundo - 1];
  $('mundo-nome').textContent = ICONE_MUNDO[w.id] + ' ' + w.nome;
  $('mundo-sub').textContent = `${w.tema} · domínio médio ${Math.round(E.worldAvg(st, w.id))}%`;
  corFundo(w.id);
  faixaMissaoDia();
}
function faixaMissaoDia() {
  const d = E.dailyMission(st), box = $('missao-dia'); box.replaceChildren();
  if (!d) { box.append(el('div', 'tx', '🏆 Você dominou todas as habilidades! Continue treinando quando quiser.')); mapa.marcar(null); return; }
  const tx = el('div', 'tx'); tx.append(el('small', null, '🎯 Missão do dia'), el('span', null, `${d.nome} · ${d.lugar} (${WORLDS[d.mundo - 1].nome})`));
  const b = el('button', 'btn ouro pequeno', 'Mostrar o caminho');
  b.addEventListener('click', () => {
    if (d.mundo === mapa.mundo) { const o = mapa.mapa.objs.find(x => x.skill === d.id); mapa.marcar(o); mapa.irAoObjeto(o); }
    else {
      const p = mapa.mapa.objs.filter(x => x.tipo === 'portal' && E.portalOpen(st, x.para)).sort((a, b2) => Math.abs(a.para - d.mundo) - Math.abs(b2.para - d.mundo))[0];
      if (p) { mapa.marcar(p); mapa.irAoObjeto(p); toast('Esse lugar fica em ' + WORLDS[d.mundo - 1].nome + '. Vá pelo portal!'); }
    }
  });
  box.append(tx, b);
  const o = mapa.mapa.objs.find(x => x.skill === d.id); mapa.marcar(o || null);
}
function telaMapa() {
  atualizarHud(); criarMapaSeNecessario();
  document.body.classList.add('modo-mapa');
  mostrar('tela-mapa');
  const pos = st.pos && st.pos.w ? st.pos : null;
  const w = pos ? pos.w : mundoAtual;
  mapa.carregar(w, pos);
  mundoAtual = w;
  cabecalhoMundo(); mapa.iniciar(); aparecer();
  const somLigado = !(st.settings && st.settings.sound === false);
  musica.entrarNoMundo(w);
  if (musica.ligado !== somLigado) musica.ligar(somLigado); else if (somLigado) musica.tocar();
  botaoSom();
}
function sairDoMapa() { musica.pausar(); encontro.pausar(); if (mapa) { mapa.parar(); st.pos = mapa.pos; salvar(); } document.body.classList.remove('modo-mapa'); }
$('btn-perfil').addEventListener('click', () => { sairDoMapa(); telaPerfil(); });
$('btn-ajuda').addEventListener('click', () => { sairDoMapa(); mostrar('tela-ajuda'); });
$('btn-sair-ajuda').addEventListener('click', () => telaMapa());

// ---------- escola ----------
const CENA_LICAO = {1: 'c_mapa', 2: 'c_imigracao', 3: 'c_portao', 4: 'c_espelho', 7: 'c_praia', 12: 'c_espelho2', 15: 'c_colina', 16: 'c_colina', 17: 'c_colina', 18: 'c_rio', 19: 'c_pontes', 20: 'c_rio', 24: 'c_aparencia'};
const CENA_MUNDO = {1: 'c_mapa', 2: 'c_colina', 3: 'c_rio', 4: 'c_pontes'};
const ICONE_LICAO = {4: 'neg', 6: 'e', 7: 'ou', 8: 'se', 9: 'sse', 22: 'mp', 23: 'mt', 25: 'sh', 26: 'sd', 27: 'simp', 28: 'conj', 29: 'adic', 30: 'dc', 19: 'ponte', 31: 'ponte'};
let escolaMundo = 1, aulaAtual = null;
function telaEscola(w, abrir) {
  escolaMundo = w; const W_ = WORLDS[w - 1]; corFundo(w);
  $('escola-nome').textContent = W_.escola.nome;
  const r = $('escola-rosto'); r.replaceChildren();
  const src = w === 1 ? 'img/r_senhorx.jpg' : w >= 3 ? 'img/r_inferencio.jpg' : null;
  if (src) { const i = el('img'); i.src = src; i.alt = ''; r.append(i); } else r.textContent = '👷';
  $('escola-fala').textContent = `Olá, ${st.student.name}! Eu sou o ${W_.escola.guia}. Aqui você aprende o que precisa para cada lugar de ${W_.nome}. Escolha uma aula:`;
  $('escola-cena').src = 'img/' + CENA_MUNDO[w] + '.jpg';
  const lista = $('escola-licoes'); lista.replaceChildren();
  for (const s of worldSkills(w)) {
    const b = el('button', 'aula-item');
    if (ICONE_LICAO[s.id]) { const i = el('img'); i.src = 'img/i_' + ICONE_LICAO[s.id] + '.png'; i.alt = ''; b.append(i); } else b.append(el('div', 'n', s.licao));
    const tx = el('div', 'tx'); tx.append(el('small', null, `Lição ${s.licao} · ${s.lugar}`), el('b', null, s.nome)); b.append(tx);
    if ((st.lidas || []).includes(s.id)) b.append(el('span', 'ok', '✓ lida'));
    b.addEventListener('click', () => abrirAula(s.id));
    lista.append(b);
  }
  $('escola-lista').hidden = false; $('escola-aula').hidden = true;
  mostrar('tela-escola');
  if (abrir) abrirAula(abrir);
}
function abrirAula(id) {
  const s = skillById(id); aulaAtual = id;
  $('aula-num').textContent = `Lição ${s.licao} · ${s.lugar}`;
  $('aula-titulo').textContent = s.nome;
  const cena = $('aula-cena');
  if (CENA_LICAO[id]) { cena.src = 'img/' + CENA_LICAO[id] + '.jpg'; cena.hidden = false; } else cena.hidden = true;
  $('aula-texto').innerHTML = ESCOLA[id] || '<p>Aula em preparação.</p>'; // texto da própria apostila
  $('btn-aula-jogo').href = '../licao' + id + '.html';
  const lib = E.unlocked(st, id);
  $('btn-aula-missao').hidden = !lib;
  $('escola-lista').hidden = true; $('escola-aula').hidden = false;
  window.scrollTo(0, 0);
  st.lidas = st.lidas || [];
  if (!st.lidas.includes(id)) { st.lidas.push(id); st.coins += 5; E.addXP(st, 5); salvar(); toast('📖 Primeira leitura: +5 ' + MOEDA.plural); }
}
$('btn-aula-voltar').addEventListener('click', () => telaEscola(escolaMundo));
$('btn-aula-missao').addEventListener('click', () => { if (aulaAtual && E.unlocked(st, aulaAtual)) iniciarMissao(aulaAtual); });
$('btn-sair-escola').addEventListener('click', () => { if (!$('escola-aula').hidden) telaEscola(escolaMundo); else telaMapa(); });

// ---------- missão ----------
function iniciarMissao(skillId) {
  if (!E.unlocked(st, skillId)) return;
  missao = E.buildMission(st, skillId);
  antes = {...st.mastery};
  qi = 0;
  const s = skillById(skillId);
  corFundo(s.mundo);
  $('m-lugar').textContent = s.lugar + ' · com ' + s.quem;
  $('m-hab').textContent = s.nome;
  $('sair-confirma').hidden = true;
  mostrarQuestao();
  mostrar('tela-missao');
}
function pontos() {
  const box = $('pontos'); box.replaceChildren();
  missao.questions.forEach((_, i) => {
    const a = missao.answers[i];
    box.append(el('i', a ? (a.correct ? 'certo' : 'errado') : (i === qi ? 'atual' : '')));
  });
}
function mostrarQuestao() {
  const it = missao.questions[qi], q = it.q;
  resposta = null; usouDica = false;
  pontos();
  $('m-moedas').textContent = st.coins;
  const tag = $('m-tag');
  if (it.review) { tag.hidden = false; tag.textContent = '🔁 Revisão: ' + skillById(it.skill).nome; }
  else if (missao.guided) { tag.hidden = false; tag.textContent = '🧭 Modo guiado: a dica já aparece e não custa nada'; }
  else tag.hidden = true;
  $('q-texto').textContent = q.text;
  const dica = $('q-dica');
  dica.textContent = '💡 ' + (q.hint || 'Leia com calma e pense em cada parte.');
  dica.hidden = !(missao.guided && !it.review);
  $('btn-dica').hidden = !dica.hidden ? true : false;
  $('btn-dica').disabled = false;
  $('q-feedback').hidden = true;
  $('btn-confirmar').hidden = false; $('btn-confirmar').disabled = true;
  $('btn-proxima').hidden = true;
  const area = $('q-resposta'); area.replaceChildren();
  if (q.kind === 'choice') {
    const ops = el('div', 'opcoes');
    q.options.forEach((o, i) => {
      const b = el('button', 'opcao', o);
      b.addEventListener('click', () => {
        resposta = i;
        ops.querySelectorAll('.opcao').forEach((x, j) => x.classList.toggle('marcada', j === i));
        $('btn-confirmar').disabled = false;
      });
      ops.append(b);
    });
    area.append(ops);
  } else if (q.kind === 'seq') {
    const n = E.normSeq(q.answer).length;
    resposta = '';
    const casas = el('div', 'seq-casas');
    const desenhar = () => {
      casas.replaceChildren();
      for (let i = 0; i < n; i++) {
        const c = resposta[i];
        casas.append(el('span', c ? 'cheia ' + c.toLowerCase() : '', c || ''));
      }
      $('btn-confirmar').disabled = resposta.length !== n;
    };
    const bt = el('div', 'seq-botoes');
    const add = c => { if (resposta.length < n) { resposta += c; desenhar(); } };
    const bV = el('button', 'btn claro', 'V'), bF = el('button', 'btn claro', 'F'), bA = el('button', 'btn claro', '⌫');
    bV.addEventListener('click', () => add('V')); bF.addEventListener('click', () => add('F'));
    bA.addEventListener('click', () => { resposta = resposta.slice(0, -1); desenhar(); });
    bA.setAttribute('aria-label', 'Apagar');
    bt.append(bV, bF, bA);
    area.append(casas, bt);
    desenhar();
  } else {
    const inp = el('input', 'num-input'); inp.inputMode = 'decimal'; inp.placeholder = 'Sua resposta';
    inp.addEventListener('input', () => { resposta = inp.value; $('btn-confirmar').disabled = !inp.value.trim(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) confirmar(); });
    area.append(inp);
  }
}
// teclado: V e F nas sequências
document.addEventListener('keydown', e => {
  if (!$('tela-missao').classList.contains('ativa') || !missao) return;
  const q = missao.questions[qi].q;
  if (q.kind === 'seq' && !$('btn-confirmar').hidden) {
    const k = e.key.toUpperCase();
    const bs = $('q-resposta').querySelectorAll('.seq-botoes .btn');
    if (k === 'V') bs[0].click(); else if (k === 'F') bs[1].click(); else if (e.key === 'Backspace') bs[2].click();
  }
});
$('btn-dica').addEventListener('click', () => {
  $('q-dica').hidden = false; usouDica = true; $('btn-dica').hidden = true;
});
$('btn-confirmar').addEventListener('click', () => confirmar());
function confirmar() {
  if (resposta === null || $('btn-confirmar').hidden) return;
  const it = missao.questions[qi], q = it.q;
  const certo = E.checkAnswer(q, resposta);
  E.applyAnswer(st, it.skill, {correct: certo, helped: usouDica});
  missao.answers.push({correct: certo, helped: usouDica});
  salvar();
  // trava as respostas
  $('q-resposta').querySelectorAll('button, input').forEach(b => { b.disabled = true; });
  if (q.kind === 'choice') {
    $('q-resposta').querySelectorAll('.opcao').forEach((b, j) => {
      if (j === q.answer) b.classList.add('certa'); else if (j === resposta) b.classList.add('errada');
    });
  }
  const fb = $('q-feedback'); fb.replaceChildren(); fb.hidden = false;
  fb.className = 'feedback ' + (certo ? 'certo' : 'errado');
  const ganho = E.gainFor(certo, usouDica);
  fb.append(el('b', null, certo ? `✔ Certo! +${ganho} ${ganho === 1 ? MOEDA.nome : MOEDA.plural}` : '✘ Não foi dessa vez.'));
  if (!certo && q.kind !== 'choice') fb.append(el('div', null, 'Resposta certa: ' + q.answer));
  if (q.steps && q.steps.length) {
    fb.append(el('div', null, 'Como resolver:'));
    const ol = el('ol'); q.steps.forEach(s => ol.append(el('li', null, s))); fb.append(ol);
  }
  $('btn-dica').hidden = true;
  $('btn-confirmar').hidden = true;
  const ult = qi === missao.questions.length - 1;
  $('btn-proxima').textContent = ult ? 'Ver resultado ▶' : 'Próxima ▶';
  $('btn-proxima').hidden = false;
  $('m-moedas').textContent = st.coins;
  pontos();
  if (st.errors.streak === 2) toast('Dois erros seguidos. Que tal ler as dicas com calma?');
}
$('btn-proxima').addEventListener('click', () => {
  if (qi < missao.questions.length - 1) { qi++; mostrarQuestao(); window.scrollTo(0, 0); }
  else terminarMissao();
});
$('btn-sair-missao').addEventListener('click', () => { $('sair-confirma').hidden = false; });
$('btn-sair-nao').addEventListener('click', () => { $('sair-confirma').hidden = true; });
$('btn-sair-sim').addEventListener('click', () => { missao = null; telaMapa(); });

// ---------- resultado ----------
function terminarMissao() {
  const desbloqAntes = new Set(SKILLS.filter(s => E.unlocked({...st, mastery: antes}, s.id)).map(s => s.id));
  const portaisAntes = WORLDS.filter(w => E.portalOpen({...st, mastery: antes}, w.id)).map(w => w.id);
  const r = E.finishMission(st, missao);
  salvar();
  const s = skillById(missao.skill);
  const pct = r.right / r.total;
  $('r-emoji').textContent = r.perfect ? '🏆' : pct >= 0.8 ? '🎉' : pct >= 0.6 ? '👍' : '💪';
  $('r-titulo').textContent = r.perfect ? 'Missão perfeita!' : pct >= 0.6 ? 'Missão cumprida!' : 'Continue tentando!';
  $('r-placar').textContent = `${r.right} de ${r.total} certas` + (r.bonus ? ` · bônus de +${r.bonus} ${MOEDA.plural}` : '');
  const lista = $('r-lista'); lista.replaceChildren();
  const tocadas = [...new Set(missao.questions.map(q => q.skill))];
  for (const id of tocadas) {
    const a = antes[id] || 0, d = E.mastery(st, id);
    const row = el('div', 'item');
    row.append(el('span', null, skillById(id).nome), el('b', null, `${a}% → ${d}%`));
    lista.append(row);
  }
  const row = el('div', 'item'); row.append(el('span', null, 'Suas ' + MOEDA.plural), el('b', null, String(st.coins))); lista.append(row);
  const est = $('r-estudo');
  if (r.study) {
    est.hidden = false; est.replaceChildren();
    est.append(el('div', null, `📖 Houve ${r.study}. Vale a pena rever a Lição ${s.licao} antes de jogar de novo. `));
    const a = el('a', null, 'Abrir a Lição ' + s.licao + ' →'); a.href = '../licao' + s.id + '.html'; a.target = '_blank'; a.rel = 'noopener';
    const b = el('button', 'btn claro pequeno', '🏫 Ver a aula na escola'); b.addEventListener('click', () => telaEscola(s.mundo, s.id));
    est.append(a, el('br'), b);
  } else est.hidden = true;
  const novos = $('r-novos'); novos.replaceChildren();
  const nh = SKILLS.filter(x => E.unlocked(st, x.id) && !desbloqAntes.has(x.id));
  const np = WORLDS.filter(w => E.portalOpen(st, w.id) && !portaisAntes.includes(w.id));
  for (const w of np) novos.append(el('div', null, `🌀 Portal aberto: agora você pode ir para ${w.nome}!`));
  for (const x of nh) novos.append(el('div', null, `🔓 Novo lugar: ${x.lugar} (${x.nome})`));
  novos.hidden = !novos.childElementCount;
  mostrar('tela-resultado');
}
$('btn-repetir').addEventListener('click', () => { if (missao) iniciarMissao(missao.skill); });
$('btn-voltar-mapa').addEventListener('click', () => { missao = null; telaMapa(); });

// ---------- loja ----------
function telaLoja() {
  const w = WORLDS[(mapa ? mapa.mundo : mundoAtual) - 1];
  const abertoW = E.portalOpen(st, w.id);
  $('loja-nome').textContent = abertoW ? w.loja.nome : 'Loja';
  $('loja-dono').textContent = abertoW ? `Atendimento: ${w.loja.dono}. Cada mundo tem a sua loja, que abre junto com o portal.` : 'Esta loja abre junto com o portal do mundo.';
  $('l-moedas').textContent = st.coins;
  desenharAvatar($('loja-avatar'));
  const box = $('loja-itens'); box.replaceChildren();
  for (const slot of ['chapeu', 'amigo', 'cor']) {
    const itens = ITENS.filter(i => i.slot === slot && E.portalOpen(st, i.mundo));
    if (!itens.length) continue;
    box.append(el('div', 'secao-loja', NOME_SLOT[slot]));
    for (const it of itens) {
      const tem = st.bought.includes(it.id), usando = st.equipped[slot] === it.id;
      const c = el('div', 'item-loja' + (usando ? ' usando' : ''));
      const ic = el('div', 'ic');
      if (it.cor) { const s = el('span', 'cor'); s.style.borderColor = it.cor; ic.append(s); } else ic.textContent = it.ic;
      c.append(ic, el('b', null, it.nome), el('small', null, WORLDS[it.mundo - 1].loja.nome));
      let b;
      if (!tem) {
        b = el('button', 'btn ouro pequeno', `Comprar · ${it.preco} V`);
        b.disabled = st.coins < it.preco;
        b.addEventListener('click', () => {
          if (E.spend(st, it.preco)) { st.bought.push(it.id); st.equipped[slot] = it.id; salvar(); toast('Comprado: ' + it.nome); telaLoja(); }
        });
      } else if (usando) {
        b = el('button', 'btn claro pequeno', 'Tirar');
        b.addEventListener('click', () => { delete st.equipped[slot]; salvar(); telaLoja(); });
      } else {
        b = el('button', 'btn claro pequeno', 'Usar');
        b.addEventListener('click', () => { st.equipped[slot] = it.id; salvar(); telaLoja(); });
      }
      c.append(b); box.append(c);
    }
  }
  mostrar('tela-loja');
}
$('btn-sair-loja').addEventListener('click', () => telaMapa());

// ---------- perfil ----------
const SITUACAO = {
  salvo: '✅ Tudo guardado na nuvem.', pendente: '⏳ Enviando as últimas mudanças...',
  offline: '📴 Sem conexão com o servidor. O progresso está guardado neste aparelho e será enviado quando a internet voltar.',
};
function cartaoNuvem() {
  const box = $('perfil-nuvem'), i = nuvem.info(); box.hidden = !nuvem.ativa; if (box.hidden) return;
  if (box.contains(document.activeElement) && document.activeElement.value) return; // não apaga o que está sendo digitado
  box.replaceChildren(el('b', null, '☁️ Jornada na nuvem'));
  const botao = (cls, txt, acao) => {
    const b = el('button', 'btn ' + cls, txt);
    b.addEventListener('click', () => ocupado(b, async () => { try { await acao(b); } catch (e) { toast(e.message); } }));
    return b;
  };
  const campo = (rotulo, exemplo, id) => {
    const l = el('label', null, rotulo), c = el('input'); l.htmlFor = c.id = id; c.maxLength = 20; c.autocomplete = 'off'; c.placeholder = exemplo; box.append(l, c); return c;
  };
  if (!i) {
    box.append(el('p', 'nota', 'Hoje o seu progresso está só neste aparelho. Na nuvem, você continua de qualquer lugar com um código. Seu nome e seu progresso ficam guardados na internet e, se você entrar em uma turma, o professor consegue ver e os colegas encontram você no mapa. Se você é criança, combine antes com um responsável.'));
    const t = campo('Código da turma (opcional)', 'Ex.: T-7K3M9P', 'perfil-turma');
    box.append(botao('ouro', '☁️ Guardar na nuvem', async () => telaCodigo(await nuvem.criar(st, t.value.trim()), telaPerfil)));
    return;
  }
  if (i.situacao === 'invalido') {
    box.append(el('p', null, 'O código deste aparelho não vale mais. O jogo continua salvo aqui. Se o professor passou um código novo, digite abaixo.'));
    const c = campo('Código novo', 'Ex.: 7K3M-92QX-HB4T', 'perfil-codigo');
    box.append(botao('ouro', '🔑 Usar o código novo', async () => {
      const r = await nuvem.buscar(c.value);
      if (r.estado.student.id !== st.student.id) { toast('Este código é da jornada de outro aluno.'); return; }
      nuvem.entrar(c.value, r, st); nuvem.sincronizar(); c.value = ''; telaPerfil();
    }), botao('claro', 'Jogar só neste aparelho', () => { nuvem.sair(); telaPerfil(); }));
    return;
  }
  box.append(el('p', 'nota', SITUACAO[i.situacao]), el('p', null, 'Seu código (não mostre para outras pessoas):'), el('div', 'codigo', i.codigo));
  box.append(botao('claro pequeno', 'Copiar', () => copiar(i.codigo)));
  if (i.turma) {
    box.append(el('p', null, `Turma: ${i.turma.nome}`), botao('claro pequeno', 'Sair da turma', async () => { await nuvem.trocarTurma(null); telaPerfil(); }));
  } else {
    const t = campo('Entrar em uma turma', 'Ex.: T-7K3M9P', 'perfil-turma');
    box.append(botao('claro', 'Entrar na turma', async () => { if (!t.value.trim()) return; await nuvem.trocarTurma(t.value.trim()); t.value = ''; toast('Você entrou na turma ' + nuvem.info().turma.nome + '.'); telaPerfil(); }));
  }
  let certeza = false;
  box.append(botao('claro pequeno', 'Apagar da nuvem', async b => {
    if (!certeza) { certeza = true; b.textContent = 'Toque de novo para apagar da nuvem'; return; }
    await nuvem.apagarConta(); toast('Apagado da nuvem. A jornada continua neste aparelho.'); telaPerfil();
  }));
}
function telaPerfil() {
  const dom = SKILLS.filter(s => E.level(E.mastery(st, s.id)) === 'dominada').length;
  const res = $('perfil-resumo'); res.replaceChildren();
  res.append(el('b', null, st.student.name + (st.student.turma ? ' · ' + st.student.turma : '')));
  res.append(el('div', null, `⭐ ${st.xp} XP · ${st.coins} ${MOEDA.plural} · ${st.missions} missões concluídas`));
  res.append(el('div', null, `★ ${dom} de ${SKILLS.length} habilidades dominadas (${E.RULE.dominada}% ou mais)`));
  const box = $('perfil-mundos'); box.replaceChildren();
  for (const w of WORLDS) {
    const c = el('div', 'cartao perfil-mundo');
    c.append(el('h3', null, `${ICONE_MUNDO[w.id]} ${w.nome} · ${Math.round(E.worldAvg(st, w.id))}%`));
    for (const s of worldSkills(w.id)) {
      const m = E.mastery(st, s.id);
      const row = el('div', 'perfil-hab');
      const br = el('div', 'barra'); const i = el('i'); i.style.width = m + '%'; br.append(i);
      row.append(el('span', null, `${s.id}. ${s.nome}`), br, el('span', null, m + '%'));
      c.append(row);
    }
    box.append(c);
  }
  $('apagar-confirma').hidden = true;
  cartaoNuvem();
  mostrar('tela-perfil');
}
$('btn-trocar').addEventListener('click', () => ocupado($('btn-trocar'), async () => {
  // tenta mandar as últimas mudanças; o que não for agora vai quando esta jornada for aberta de novo
  await Promise.race([nuvem.sincronizar(), new Promise(r => setTimeout(r, 4000))]);
  telaInicio();
}));
$('btn-sair-perfil').addEventListener('click', () => telaMapa());
$('btn-apagar').addEventListener('click', () => {
  const i = nuvem.info();
  $('apagar-nuvem').textContent = !i ? '' : i.situacao === 'salvo' ? `Na nuvem ele continua guardado, com o código ${i.codigo}.` : 'As últimas mudanças ainda não foram para a nuvem.';
  $('apagar-confirma').hidden = false;
});
$('btn-apagar-nao').addEventListener('click', () => { $('apagar-confirma').hidden = true; });
$('btn-apagar-sim').addEventListener('click', () => {
  jornadas.apagar(st.student.id); nuvem.usar(null); telaInicio();
});

telaInicio();
