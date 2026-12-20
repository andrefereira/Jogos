// Interface do jogo Proposia. Usa o motor em js/ (engine, skills, content) sem alterá-lo.
import * as E from './js/engine.js';
import {SKILLS, WORLDS, MOEDA, skillById, worldSkills} from './js/skills.js';

const CHAVE = 'proposia_v1';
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
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch (e) { /* armazenamento cheio ou bloqueado */ } }
function carregar() {
  try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && s.v === 1 && s.student) return s; } catch (e) {}
  return null;
}

// ---------- telas ----------
function mostrar(id) {
  document.querySelectorAll('.tela').forEach(t => t.classList.toggle('ativa', t.id === id));
  window.scrollTo(0, 0);
}
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600);
}
function corFundo(w) { document.body.className = 'mundo-' + w; }

function desenharAvatar(box) {
  box.replaceChildren(document.createTextNode(AVATAR_BASE));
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
  corFundo(1);
  const s = carregar();
  $('continuar-box').hidden = !s;
  if (s) $('nome-salvo').textContent = s.student.name;
  mostrar('tela-inicio');
}
$('btn-comecar').addEventListener('click', () => {
  const nome = $('nome').value.trim();
  if (!nome) { $('nome').focus(); toast('Escreva o seu nome para começar.'); return; }
  const turma = $('turma').value.trim();
  st = E.newState({id: nome.toLowerCase() + '-' + Date.now().toString(36), name: nome, turma});
  salvar(); mundoAtual = 1; telaMapa();
});
$('nome').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-comecar').click(); });
$('btn-continuar').addEventListener('click', () => { st = carregar(); if (st) { mundoAtual = mundoMaisAlto(); telaMapa(); } });

function mundoMaisAlto() { let w = 1; for (const m of WORLDS) if (E.portalOpen(st, m.id)) w = m.id; return w; }

// ---------- mapa ----------
function telaMapa() {
  atualizarHud(); corFundo(mundoAtual);
  // missão do dia
  const d = E.dailyMission(st), box = $('missao-dia');
  box.replaceChildren();
  if (d) {
    const linha = el('div', 'missao-dia');
    linha.append(el('div', 'ic', '🎯'));
    const tx = el('div', 'tx'); tx.append(el('small', null, 'Missão do dia'), el('div', null, d.nome), el('div', 'falta', d.lugar + ' · ' + WORLDS[d.mundo - 1].nome));
    const b = el('button', 'btn ouro pequeno', 'Jogar');
    b.addEventListener('click', () => iniciarMissao(d.id));
    linha.append(tx, b); box.append(linha);
  } else {
    box.append(el('div', null, '🏆 Você dominou todas as habilidades de Proposia! Continue treinando quando quiser.'));
  }
  // abas
  const abas = $('abas-mundos'); abas.replaceChildren();
  for (const w of WORLDS) {
    const aberto = E.portalOpen(st, w.id);
    const b = el('button', 'aba' + (w.id === mundoAtual ? ' ativa' : '') + (aberto ? '' : ' trancada'));
    b.append(el('span', 'ic', aberto ? ICONE_MUNDO[w.id] : '🔒'), el('span', null, w.nome));
    b.addEventListener('click', () => { mundoAtual = w.id; telaMapa(); });
    abas.append(b);
  }
  // informação do mundo
  const w = WORLDS[mundoAtual - 1], aberto = E.portalOpen(st, w.id), info = $('mundo-info');
  info.replaceChildren(el('h2', null, ICONE_MUNDO[w.id] + ' ' + w.nome), el('p', null, w.tema + ' · ' + w.volume));
  const media = Math.round(E.worldAvg(st, w.id));
  const p = el('div', 'portal');
  if (!aberto) {
    const ant = WORLDS[w.id - 2];
    p.textContent = `🔒 O ${w.id === 1 ? 'portal' : ant.portal} abre quando o domínio médio de ${ant.nome} chegar a ${E.RULE.portal}%. Agora está em ${Math.round(E.worldAvg(st, ant.id))}%.`;
  } else {
    p.textContent = `Domínio médio deste mundo: ${media}%` + (w.id < 4 ? ` · ${w.portal} abre com ${E.RULE.portal}%` : '');
  }
  info.append(p);
  // lugares
  const lista = $('lista-lugares'); lista.replaceChildren();
  for (const s of worldSkills(w.id)) {
    const m = E.mastery(st, s.id), lib = E.unlocked(st, s.id), nv = E.level(m);
    const li = el('li');
    const b = el('button', 'lugar' + (nv === 'dominada' ? ' dominada' : ''));
    b.disabled = !lib;
    b.append(el('div', 'num', lib ? (nv === 'dominada' ? '★' : s.id) : '🔒'));
    const c = el('div', 'corpo');
    c.append(el('small', null, s.lugar), el('b', null, s.nome));
    if (lib) { const br = el('div', 'barra'); const i = el('i'); i.style.width = m + '%'; br.append(i); c.append(br); }
    else if (aberto) c.append(el('div', 'falta', 'Precisa de ' + E.RULE.desbloqueio + '% em: ' + E.missing(st, s.id).map(x => x.nome).join(', ')));
    else c.append(el('div', 'falta', 'Abra o portal deste mundo primeiro.'));
    b.append(c);
    if (lib) b.append(el('div', 'pct', m + '%'));
    b.addEventListener('click', () => iniciarMissao(s.id));
    li.append(b); lista.append(li);
  }
  mostrar('tela-mapa');
}
$('btn-loja').addEventListener('click', () => telaLoja());
$('btn-perfil').addEventListener('click', () => telaPerfil());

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
    est.append(a);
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
$('btn-voltar-mapa').addEventListener('click', () => { if (missao) mundoAtual = skillById(missao.skill).mundo; missao = null; telaMapa(); });

// ---------- loja ----------
function telaLoja() {
  const w = WORLDS[mundoAtual - 1];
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
  mostrar('tela-perfil');
}
$('btn-sair-perfil').addEventListener('click', () => telaMapa());
$('btn-apagar').addEventListener('click', () => { $('apagar-confirma').hidden = false; });
$('btn-apagar-nao').addEventListener('click', () => { $('apagar-confirma').hidden = true; });
$('btn-apagar-sim').addEventListener('click', () => {
  localStorage.removeItem(CHAVE); st = null; $('nome').value = ''; $('turma').value = ''; telaInicio();
});

telaInicio();
