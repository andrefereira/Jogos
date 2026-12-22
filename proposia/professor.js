// Painel do professor: turmas, códigos e progresso dos alunos. Precisa de internet.
import {RULE} from './js/engine.js';
import {SKILLS, WORLDS, worldSkills} from './js/skills.js';
import {SERVIDOR} from './js/nuvem_config.js';
import {chamar} from './js/nuvem.js';

const CHAVE = 'proposia_professor_v1';
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
let codigo = localStorage.getItem(CHAVE), turma = null, aberto = null; // aberto: id do aluno com detalhes na tela

const pedir = (metodo, caminho, corpo) => chamar(metodo, caminho, {codigo, corpo});
function mostrar(id) { document.querySelectorAll('.tela').forEach(t => t.classList.toggle('ativa', t.id === id)); window.scrollTo(0, 0); }
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 3500); }
async function tentar(botao, acao) {
  if (botao) botao.disabled = true;
  try { await acao(); } catch (e) { if (e.status === 401) sair(); toast(e.message); } finally { if (botao) botao.disabled = false; }
}
// o primeiro toque pede confirmação no próprio botão; o segundo faz
function confirmarNoBotao(b, pergunta, acao) {
  const texto = b.textContent; let h = null;
  b.addEventListener('click', () => {
    if (!h) { b.textContent = pergunta; h = setTimeout(() => { b.textContent = texto; h = null; }, 6000); return; }
    clearTimeout(h); h = null; b.textContent = texto; tentar(b, acao);
  });
}
async function copiar(t) { try { await navigator.clipboard.writeText(t); toast('Código copiado.'); } catch (e) { toast('Não consegui copiar. Anote o código.'); } }
const aoEnviar = (form, acao) => $(form).addEventListener('submit', e => { e.preventDefault(); tentar(e.submitter, acao); });

// ---------- entrar ----------
function sair() { codigo = null; localStorage.removeItem(CHAVE); mostrar('tela-entrar'); }
function telaGuardar() { $('codigo-novo').textContent = codigo; mostrar('tela-guardar'); }
aoEnviar('form-entrar', async () => { codigo = $('codigo').value.trim().toUpperCase(); if (!codigo) return; await telaTurmas(); localStorage.setItem(CHAVE, codigo); $('codigo').value = ''; });
aoEnviar('form-criar', async () => {
  codigo = null; codigo = (await pedir('POST', '/professores', {nome: $('nome').value})).codigo;
  localStorage.setItem(CHAVE, codigo); $('nome').value = ''; telaGuardar();
});
$('btn-copiar').addEventListener('click', () => copiar(codigo));
$('btn-guardei').addEventListener('click', () => tentar($('btn-guardei'), telaTurmas));

// ---------- turmas ----------
async function telaTurmas() {
  const p = await pedir('GET', '/professor');
  $('prof-nome').textContent = p.nome;
  const box = $('turmas'); box.replaceChildren();
  if (!p.turmas.length) box.append(el('p', 'nota', 'Você ainda não tem turmas. Crie a primeira abaixo.'));
  for (const t of p.turmas) {
    const b = el('button', 'item'); b.append(el('b', null, t.nome), el('span', null, t.codigo), el('span', null, t.alunos === 1 ? '1 aluno' : t.alunos + ' alunos'));
    b.addEventListener('click', () => tentar(b, () => telaTurma(t.id))); box.append(b);
  }
  mostrar('tela-turmas');
}
aoEnviar('form-turma', async () => { const t = await pedir('POST', '/professor/turmas', {nome: $('turma-nome').value}); $('turma-nome').value = ''; await telaTurma(t.id); });
$('btn-ver-codigo').addEventListener('click', telaGuardar);
confirmarNoBotao($('btn-sair'), 'Guardou o código? Toque de novo para sair', async () => sair());
confirmarNoBotao($('btn-apagar-conta'), 'Apaga a conta e as turmas. Toque de novo', async () => { await pedir('DELETE', '/professor'); sair(); toast('Conta apagada. Os alunos continuam com o progresso deles.'); });

// ---------- uma turma ----------
const dominio = (a, s) => a.dominio[s.id] || 0;
const dominadas = a => SKILLS.filter(s => dominio(a, s) >= RULE.dominada).length;
function quando(t) {
  const dias = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
  return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : dias < 30 ? `há ${dias} dias` : new Date(t).toLocaleDateString('pt-BR');
}
function barra(rotulo, m, fim) {
  const row = el('div', 'perfil-hab'), br = el('div', 'barra'), i = el('i'); i.style.width = m + '%'; br.append(i);
  row.append(el('span', null, rotulo), br, el('span', null, fim ?? m + '%')); return row;
}
async function telaTurma(id) {
  turma = await pedir('GET', '/professor/turmas/' + id);
  turma.alunos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  $('turma-titulo').textContent = turma.nome; $('turma-codigo').textContent = turma.codigo;
  $('alunos-titulo').textContent = turma.alunos.length === 1 ? '1 aluno' : turma.alunos.length + ' alunos';
  resumo(); listar(); mostrar('tela-turma');
}
function resumo() {
  const box = $('resumo-turma'); box.replaceChildren(el('b', null, 'Onde a turma precisa de ajuda'));
  const linhas = SKILLS.map(s => {
    const quem = turma.alunos.filter(a => dominio(a, s) > 0);
    return {s, n: quem.length, media: quem.length ? Math.round(quem.reduce((t, a) => t + dominio(a, s), 0) / quem.length) : 0};
  }).filter(l => l.n && l.media < RULE.dominada).sort((a, b) => a.media - b.media).slice(0, 5);
  if (!linhas.length) { box.append(el('p', 'nota', turma.alunos.length ? 'Nenhuma habilidade em andamento abaixo de ' + RULE.dominada + '%.' : 'Aparece quando os alunos começarem a jogar.')); return; }
  box.append(el('p', 'nota', 'Habilidades com a menor média entre os alunos que já começaram cada uma.'));
  for (const l of linhas) box.append(barra(`${l.s.id}. ${l.s.nome} (${l.n === 1 ? '1 aluno' : l.n + ' alunos'})`, l.media));
}
function listar() {
  const box = $('alunos'); box.replaceChildren();
  if (!turma.alunos.length) box.append(el('p', 'nota', 'Ninguém entrou ainda. Passe o código da turma para os alunos.'));
  for (const a of turma.alunos) {
    const b = el('button', 'item'); b.setAttribute('aria-expanded', aberto === a.id);
    b.append(el('b', null, a.nome), el('span', null, `★ ${dominadas(a)} de ${SKILLS.length}`), el('span', null, `⭐ ${a.xp} XP`),
      el('span', null, a.missoes === 1 ? '1 missão' : a.missoes + ' missões'), el('span', null, 'Jogou ' + quando(a.atualizado_em)));
    b.addEventListener('click', () => { aberto = aberto === a.id ? null : a.id; listar(); });
    box.append(b); if (aberto === a.id) box.append(detalhe(a));
  }
}
function detalhe(a) {
  const d = el('div', 'detalhe'), caminho = `/professor/turmas/${turma.id}/alunos/${a.id}`;
  let algum = false;
  for (const w of WORLDS) {
    const ss = worldSkills(w.id).filter(s => dominio(a, s) > 0); if (!ss.length) continue;
    algum = true; d.append(el('b', null, w.nome)); for (const s of ss) d.append(barra(`${s.id}. ${s.nome}`, dominio(a, s)));
  }
  if (!algum) d.append(el('p', 'nota', 'Ainda não começou nenhuma habilidade.'));
  const novo = el('button', 'btn claro pequeno', 'Perdeu o código: gerar outro'), tirar = el('button', 'btn claro pequeno', 'Tirar da turma');
  confirmarNoBotao(novo, 'O código antigo deixa de valer. Toque de novo', async () => {
    const r = await pedir('POST', caminho + '/codigo');
    linha.replaceWith(el('p', null, `Código novo de ${a.nome}. Anote agora, porque ele não aparece de novo:`), el('div', 'codigo', r.codigo));
  });
  confirmarNoBotao(tirar, 'Toque de novo para tirar', async () => { await pedir('DELETE', caminho); aberto = null; await telaTurma(turma.id); });
  const linha = el('div', 'linha'); linha.append(novo, tirar); d.append(linha); return d;
}
$('btn-voltar').addEventListener('click', () => tentar($('btn-voltar'), telaTurmas));
$('btn-atualizar').addEventListener('click', () => tentar($('btn-atualizar'), () => telaTurma(turma.id)));
confirmarNoBotao($('btn-apagar-turma'), 'Os alunos ficam sem turma, com o progresso salvo. Toque de novo', async () => { await pedir('DELETE', '/professor/turmas/' + turma.id); await telaTurmas(); });

$('desligado').hidden = !!SERVIDOR; $('formularios').hidden = !SERVIDOR;
if (SERVIDOR && codigo) tentar(null, telaTurmas);
