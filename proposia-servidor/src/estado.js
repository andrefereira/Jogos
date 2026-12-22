// Confere o progresso que chega do jogo e tira dele o resumo que o professor vê.
import {Erro} from './erro.js';

export const TAMANHO_MAXIMO = 64 * 1024;
const HABILIDADES = 34;
const inteiro = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const objeto = o => o !== null && typeof o === 'object' && !Array.isArray(o);

export function conferirEstado(e) {
  const ok = objeto(e) && e.v === 1 && objeto(e.student)
    && typeof e.student.name === 'string' && e.student.name.trim() && e.student.name.length <= 24
    && inteiro(e.xp, 1e9) && inteiro(e.coins, 1e9) && inteiro(e.missions, 1e7)
    && objeto(e.mastery) && Object.entries(e.mastery).every(([id, m]) => /^\d+$/.test(id) && id >= 1 && id <= HABILIDADES && m >= 0 && m <= 100 && typeof m === 'number')
    && objeto(e.recent) && Array.isArray(e.log) && e.log.length <= 200 && Array.isArray(e.bought);
  if (!ok) throw new Erro(400, 'O progresso enviado não é válido.');
  const texto = JSON.stringify(e);
  if (new TextEncoder().encode(texto).length > TAMANHO_MAXIMO) throw new Erro(413, 'O progresso enviado é grande demais.');
  return texto;
}

export const resumoDoEstado = e => JSON.stringify({nome: e.student.name.trim(), xp: e.xp, missoes: e.missions, dominio: e.mastery});
