// Estrutura do banco. O servidor aplica sozinho o que faltar na primeira visita depois de cada deploy.
// REGRA: nunca altere uma etapa já publicada; para mudar o banco, acrescente outra no fim da lista.
export const ETAPAS = [
  [
    `CREATE TABLE professores (
      id TEXT PRIMARY KEY, nome TEXT NOT NULL, codigo_hash TEXT NOT NULL UNIQUE, criado_em INTEGER NOT NULL)`,
    `CREATE TABLE turmas (
      id TEXT PRIMARY KEY, professor_id TEXT NOT NULL, nome TEXT NOT NULL, codigo TEXT NOT NULL UNIQUE, criado_em INTEGER NOT NULL)`,
    `CREATE INDEX turmas_professor ON turmas (professor_id)`,
    `CREATE TABLE alunos (
      id TEXT PRIMARY KEY, codigo_hash TEXT NOT NULL UNIQUE, turma_id TEXT, estado TEXT NOT NULL, resumo TEXT NOT NULL,
      versao INTEGER NOT NULL, envio TEXT, criado_em INTEGER NOT NULL, atualizado_em INTEGER NOT NULL)`,
    `CREATE INDEX alunos_turma ON alunos (turma_id)`,
  ],
];

let pronto = null; // uma vez por instância do servidor

export function prepararBanco(db) {
  pronto ??= aplicar(db).catch(e => { pronto = null; throw e; });
  return pronto;
}

async function versaoAtual(db) {
  const r = await db.prepare('SELECT MAX(etapa) AS v FROM esquema').first();
  return r.v ?? 0;
}

async function aplicar(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS esquema (etapa INTEGER PRIMARY KEY)').run();
  for (let v = await versaoAtual(db); v < ETAPAS.length; v++) {
    try {
      // o batch é uma transação: ou a etapa entra inteira, ou não entra nada
      await db.batch([db.prepare('INSERT INTO esquema (etapa) VALUES (?)').bind(v + 1), ...ETAPAS[v].map(s => db.prepare(s))]);
    } catch (e) {
      if (await versaoAtual(db) <= v) throw e; // se outra instância aplicou a etapa ao mesmo tempo, está tudo certo
    }
  }
}
