// Códigos de acesso. Fazem o papel de usuário e senha, por isso são sorteados e só o resumo (hash) vai para o banco.
const LETRAS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // sem 0, 1, I, L e O, que se confundem no caderno

function sortear(n) {
  let s = '';
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 248 && s.length < n) s += LETRAS[b % 31];
  return s;
}
const grupos = s => s.match(/.{1,4}/g).join('-');

export const novoCodigoAluno = () => grupos(sortear(12));
export const novoCodigoProfessor = () => 'PROF-' + grupos(sortear(16));
export const novoCodigoTurma = () => 'T-' + sortear(6);

export const limpar = c => String(c ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');

export async function resumir(codigo) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(limpar(codigo)));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
