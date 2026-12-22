// Servidor do Proposia (Cloudflare Workers + banco D1). As rotas estão explicadas no README.
import {Erro} from './erro.js';
import {prepararBanco} from './esquema.js';
import {limpar, novoCodigoAluno, novoCodigoProfessor, novoCodigoTurma, resumir} from './codigos.js';
import {conferirEstado, resumoDoEstado, TAMANHO_MAXIMO} from './estado.js';
export {Sala} from './sala.js';

const MAX_TURMAS = 50, MAX_ALUNOS = 200;

// O acesso é pelo código no cabeçalho Authorization, sem cookies, então qualquer origem pode chamar.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};
const json = (dados, status = 200) => Response.json(dados, {status, headers: {...CORS, 'Cache-Control': 'no-store'}});

const ROTAS = [
  ['GET', '/', async () => json({servidor: 'Proposia', ok: true})],
  ['POST', '/alunos', criarAluno],
  ['GET', '/progresso', lerProgresso],
  ['PUT', '/progresso', gravarProgresso],
  ['DELETE', '/progresso', apagarAluno],
  ['PUT', '/progresso/turma', trocarTurma],
  ['POST', '/sala', pedirIngresso],
  ['GET', '/sala/:turma', entrarNaSala],
  ['POST', '/professores', criarProfessor],
  ['GET', '/professor', lerProfessor],
  ['DELETE', '/professor', apagarProfessor],
  ['POST', '/professor/turmas', criarTurma],
  ['GET', '/professor/turmas/:turma', lerTurma],
  ['DELETE', '/professor/turmas/:turma', apagarTurma],
  ['POST', '/professor/turmas/:turma/alunos/:aluno/codigo', renovarCodigo],
  ['DELETE', '/professor/turmas/:turma/alunos/:aluno', tirarAluno],
].map(([metodo, caminho, acao]) => ({metodo, acao, padrao: new URLPattern({pathname: caminho})}));

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: CORS});
    try {
      const pathname = new URL(req.url).pathname;
      for (const r of ROTAS) {
        const m = r.metodo === req.method && r.padrao.exec({pathname});
        if (!m) continue;
        await prepararBanco(env.DB);
        return await r.acao({req, env, db: env.DB, p: m.pathname.groups});
      }
      throw new Erro(404, 'Endereço não encontrado.');
    } catch (e) {
      if (e instanceof Erro) return json({erro: e.message, ...e.dados}, e.status);
      console.error(e);
      return json({erro: 'O servidor teve um problema. Tente de novo daqui a pouco.'}, 500);
    }
  },
};

// ---------- ajudantes ----------
async function corpo(req) {
  // folga para os outros campos além do progresso; o tamanho exato do progresso é conferido depois
  const max = TAMANHO_MAXIMO + 4096;
  if (Number(req.headers.get('Content-Length')) > max) throw new Erro(413, 'O pedido é grande demais.');
  const texto = await req.text();
  if (texto.length > max) throw new Erro(413, 'O pedido é grande demais.');
  let c;
  try { c = JSON.parse(texto); } catch { throw new Erro(400, 'O pedido não está em um formato válido.'); }
  if (c === null || typeof c !== 'object') throw new Erro(400, 'O pedido não está em um formato válido.');
  return c;
}
function nomeValido(n, max) {
  const nome = typeof n === 'string' ? n.trim() : '';
  if (!nome || nome.length > max) throw new Erro(400, `Escreva um nome com até ${max} letras.`);
  return nome;
}
async function limitarContas({req, env}) {
  const {success} = await env.LIMITE_CONTAS.limit({key: req.headers.get('CF-Connecting-IP') ?? 'local'});
  if (!success) throw new Erro(429, 'Muitas contas criadas agora. Espere um minuto e tente de novo.');
}
async function hashDoPedido(req) {
  const codigo = /^Bearer (.+)$/.exec(req.headers.get('Authorization') ?? '')?.[1];
  if (!codigo) throw new Erro(401, 'Falta o código de acesso.');
  return resumir(codigo);
}
async function alunoDoPedido({req, db}) {
  const a = await db.prepare(
    `SELECT a.*, t.nome AS turma_nome, t.codigo AS turma_codigo FROM alunos a LEFT JOIN turmas t ON t.id = a.turma_id WHERE a.codigo_hash = ?`,
  ).bind(await hashDoPedido(req)).first();
  if (!a) throw new Erro(401, 'Este código não existe. Confira as letras e os números.');
  return a;
}
async function professorDoPedido({req, db}) {
  const p = await db.prepare('SELECT * FROM professores WHERE codigo_hash = ?').bind(await hashDoPedido(req)).first();
  if (!p) throw new Erro(401, 'Este código de professor não existe. Confira as letras e os números.');
  return p;
}
async function turmaDoProfessor(ctx) {
  const prof = await professorDoPedido(ctx);
  const t = await ctx.db.prepare('SELECT * FROM turmas WHERE id = ? AND professor_id = ?').bind(ctx.p.turma, prof.id).first();
  if (!t) throw new Erro(404, 'Turma não encontrada.');
  return t;
}
async function turmaPeloCodigo(db, codigo) {
  const c = limpar(codigo);
  // aceita com ou sem o "T-" da frente
  const t = await db.prepare('SELECT id, nome, codigo FROM turmas WHERE codigo = ?').bind('T-' + (c.length === 7 && c[0] === 'T' ? c.slice(1) : c)).first();
  if (!t) throw new Erro(404, 'Não encontrei essa turma. Confira o código com o professor.', {campo: 'turma'});
  const {n} = await db.prepare('SELECT COUNT(*) AS n FROM alunos WHERE turma_id = ?').bind(t.id).first();
  if (n >= MAX_ALUNOS) throw new Erro(409, 'Esta turma já está cheia.', {campo: 'turma'});
  return t;
}
const salaDaTurma = (env, turma) => env.SALAS.get(env.SALAS.idFromName(turma));
// Quem deixa a turma sai da sala na hora. O banco já mudou: se a sala falhar, o pedido não falha junto.
async function tirarDaSala(env, turma, aluno) {
  if (turma) try { await salaDaTurma(env, turma).tirar(aluno); } catch (e) { console.error(e); }
}
const turmaPublica = t => t && {codigo: t.codigo, nome: t.nome};

// ---------- aluno ----------
async function criarAluno(ctx) {
  await limitarContas(ctx);
  const {db} = ctx, c = await corpo(ctx.req);
  const estado = conferirEstado(c.estado);
  const turma = c.turma ? await turmaPeloCodigo(db, c.turma) : null;
  const codigo = novoCodigoAluno(), agora = Date.now();
  await db.prepare('INSERT INTO alunos (id, codigo_hash, turma_id, estado, resumo, versao, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, 1, ?, ?)')
    .bind(crypto.randomUUID(), await resumir(codigo), turma?.id ?? null, estado, resumoDoEstado(c.estado), agora, agora).run();
  return json({codigo, versao: 1, turma: turmaPublica(turma)}, 201);
}

const progresso = a => ({
  estado: JSON.parse(a.estado), versao: a.versao, envio: a.envio,
  turma: a.turma_codigo ? {codigo: a.turma_codigo, nome: a.turma_nome} : null,
});
async function lerProgresso(ctx) { return json(progresso(await alunoDoPedido(ctx))); }

// Só grava se o aparelho partiu da versão que está aqui. Se outro aparelho gravou antes, devolve 409 com o
// progresso atual e o jogo junta os dois. "envio" identifica a gravação, para o jogo reconhecer uma que chegou
// mas cuja resposta se perdeu no caminho.
async function gravarProgresso(ctx) {
  const {db} = ctx, a = await alunoDoPedido(ctx), c = await corpo(ctx.req);
  const estado = conferirEstado(c.estado);
  if (!Number.isInteger(c.versao) || typeof c.envio !== 'string' || c.envio.length > 64) throw new Erro(400, 'O pedido está incompleto.');
  const r = await db.prepare('UPDATE alunos SET estado = ?, resumo = ?, versao = versao + 1, envio = ?, atualizado_em = ? WHERE id = ? AND versao = ?')
    .bind(estado, resumoDoEstado(c.estado), c.envio, Date.now(), a.id, c.versao).run();
  if (r.meta.changes === 0) throw new Erro(409, 'Há um progresso mais novo na nuvem.', progresso(await alunoDoPedido(ctx)));
  return json({versao: c.versao + 1, turma: progresso(a).turma});
}

async function apagarAluno(ctx) {
  const a = await alunoDoPedido(ctx);
  await ctx.db.prepare('DELETE FROM alunos WHERE id = ?').bind(a.id).run();
  await tirarDaSala(ctx.env, a.turma_id, a.id);
  return json({ok: true});
}

async function trocarTurma(ctx) {
  const a = await alunoDoPedido(ctx), c = await corpo(ctx.req);
  const turma = c.turma ? await turmaPeloCodigo(ctx.db, c.turma) : null;
  await ctx.db.prepare('UPDATE alunos SET turma_id = ? WHERE id = ?').bind(turma?.id ?? null, a.id).run();
  if (a.turma_id !== turma?.id) await tirarDaSala(ctx.env, a.turma_id, a.id);
  return json({turma: turmaPublica(turma)});
}

// Sala de encontro: os colegas da turma se veem no mapa (src/sala.js).
async function pedirIngresso(ctx) {
  const a = await alunoDoPedido(ctx);
  if (!a.turma_codigo) throw new Erro(409, 'Entre em uma turma para encontrar os colegas.');
  const ingresso = await salaDaTurma(ctx.env, a.turma_id).convidar(a.id, JSON.parse(a.resumo).nome);
  return json({sala: a.turma_id, ingresso});
}
function entrarNaSala({req, env, p}) { return salaDaTurma(env, p.turma).fetch(req); }

// ---------- professor ----------
async function criarProfessor(ctx) {
  await limitarContas(ctx);
  const nome = nomeValido((await corpo(ctx.req)).nome, 60), codigo = novoCodigoProfessor();
  await ctx.db.prepare('INSERT INTO professores (id, nome, codigo_hash, criado_em) VALUES (?, ?, ?, ?)')
    .bind(crypto.randomUUID(), nome, await resumir(codigo), Date.now()).run();
  return json({codigo, nome}, 201);
}

async function lerProfessor(ctx) {
  const prof = await professorDoPedido(ctx);
  const {results} = await ctx.db.prepare(
    `SELECT t.id, t.nome, t.codigo, (SELECT COUNT(*) FROM alunos a WHERE a.turma_id = t.id) AS alunos
     FROM turmas t WHERE t.professor_id = ? ORDER BY t.criado_em`).bind(prof.id).all();
  return json({nome: prof.nome, turmas: results});
}

// Apagar a conta do professor ou a turma nunca apaga o progresso dos alunos: eles só ficam sem turma.
async function apagarProfessor(ctx) {
  const prof = await professorDoPedido(ctx), {db} = ctx;
  const {results: turmas} = await db.prepare('SELECT id FROM turmas WHERE professor_id = ?').bind(prof.id).all();
  await db.batch([
    db.prepare('UPDATE alunos SET turma_id = NULL WHERE turma_id IN (SELECT id FROM turmas WHERE professor_id = ?)').bind(prof.id),
    db.prepare('DELETE FROM turmas WHERE professor_id = ?').bind(prof.id),
    db.prepare('DELETE FROM professores WHERE id = ?').bind(prof.id),
  ]);
  await Promise.all(turmas.map(t => tirarDaSala(ctx.env, t.id)));
  return json({ok: true});
}

async function criarTurma(ctx) {
  const {db} = ctx, prof = await professorDoPedido(ctx), nome = nomeValido((await corpo(ctx.req)).nome, 40);
  const {n} = await db.prepare('SELECT COUNT(*) AS n FROM turmas WHERE professor_id = ?').bind(prof.id).first();
  if (n >= MAX_TURMAS) throw new Erro(409, `Cada professor pode ter até ${MAX_TURMAS} turmas.`);
  const t = {id: crypto.randomUUID(), nome, codigo: novoCodigoTurma()};
  await db.prepare('INSERT INTO turmas (id, professor_id, nome, codigo, criado_em) VALUES (?, ?, ?, ?, ?)')
    .bind(t.id, prof.id, t.nome, t.codigo, Date.now()).run();
  return json({...t, alunos: 0}, 201);
}

async function lerTurma(ctx) {
  const t = await turmaDoProfessor(ctx);
  const {results} = await ctx.db.prepare('SELECT id, resumo, atualizado_em FROM alunos WHERE turma_id = ?').bind(t.id).all();
  return json({id: t.id, nome: t.nome, codigo: t.codigo,
    alunos: results.map(a => ({id: a.id, ...JSON.parse(a.resumo), atualizado_em: a.atualizado_em}))});
}

async function apagarTurma(ctx) {
  const t = await turmaDoProfessor(ctx), {db} = ctx;
  await db.batch([
    db.prepare('UPDATE alunos SET turma_id = NULL WHERE turma_id = ?').bind(t.id),
    db.prepare('DELETE FROM turmas WHERE id = ?').bind(t.id),
  ]);
  await tirarDaSala(ctx.env, t.id);
  return json({ok: true});
}

// Para o aluno que perdeu o código: o professor gera outro e o antigo deixa de valer.
async function renovarCodigo(ctx) {
  const t = await turmaDoProfessor(ctx), codigo = novoCodigoAluno();
  const r = await ctx.db.prepare('UPDATE alunos SET codigo_hash = ? WHERE id = ? AND turma_id = ?').bind(await resumir(codigo), ctx.p.aluno, t.id).run();
  if (r.meta.changes === 0) throw new Erro(404, 'Aluno não encontrado nesta turma.');
  await tirarDaSala(ctx.env, t.id, ctx.p.aluno);
  return json({codigo});
}

async function tirarAluno(ctx) {
  const t = await turmaDoProfessor(ctx);
  const r = await ctx.db.prepare('UPDATE alunos SET turma_id = NULL WHERE id = ? AND turma_id = ?').bind(ctx.p.aluno, t.id).run();
  if (r.meta.changes === 0) throw new Erro(404, 'Aluno não encontrado nesta turma.');
  await tirarDaSala(ctx.env, t.id, ctx.p.aluno);
  return json({ok: true});
}
