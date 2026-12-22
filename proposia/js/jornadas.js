// Jornadas guardadas neste aparelho: cada aluno tem a sua, em uma chave própria, e pode haver várias.
const PREFIXO = 'proposia_jornada:', NUVEM = 'proposia_nuvem:', ULTIMA = 'proposia_ultima';
const ANTIGA = 'proposia_v1', NUVEM_ANTIGA = 'proposia_nuvem_v1'; // de quando só cabia uma jornada

export const chaveNuvem = id => NUVEM + id;
const valida = s => !!(s && s.v === 1 && s.student && s.student.id);

// Com o armazenamento do navegador bloqueado, o jogo funciona até a página ser fechada.
export function armazemDoNavegador() {
  try { localStorage.getItem(ULTIMA); return localStorage; } catch (e) {
    const m = new Map();
    return {getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }};
  }
}

export function criarJornadas(armazem) {
  const abrir = chave => { try { return JSON.parse(armazem.getItem(chave)); } catch (e) { return null; } };
  const ler = id => { const s = abrir(PREFIXO + id); return valida(s) ? s : null; };
  function gravar(estado) {
    try { armazem.setItem(PREFIXO + estado.student.id, JSON.stringify(estado)); armazem.setItem(ULTIMA, estado.student.id); return true; }
    catch (e) { return false; } // armazenamento cheio
  }
  // Traz a jornada única das versões antigas. Só apaga a chave antiga depois de gravar a nova.
  function migrar() {
    const s = abrir(ANTIGA); if (!valida(s)) return;
    const nova = ler(s.student.id);
    if (!nova || s.xp > nova.xp) {
      const conta = abrir(NUVEM_ANTIGA);
      if (!gravar(s)) return;
      if (conta && conta.base && conta.base.student.id === s.student.id) {
        try { armazem.setItem(NUVEM + s.student.id, JSON.stringify(conta)); } catch (e) { return; }
      }
    }
    armazem.removeItem(ANTIGA); armazem.removeItem(NUVEM_ANTIGA);
  }
  migrar();
  return {
    ler, gravar,
    // a última usada vem primeiro; as outras, em ordem alfabética
    listar() {
      const ultima = armazem.getItem(ULTIMA), l = [];
      for (let i = 0; i < armazem.length; i++) { const k = armazem.key(i); if (k.startsWith(PREFIXO)) { const s = ler(k.slice(PREFIXO.length)); if (s) l.push(s); } }
      return l.sort((a, b) => (b.student.id === ultima) - (a.student.id === ultima) || a.student.name.localeCompare(b.student.name, 'pt-BR'));
    },
    naNuvem: id => !!armazem.getItem(NUVEM + id),
    apagar(id) { armazem.removeItem(PREFIXO + id); armazem.removeItem(NUVEM + id); },
  };
}
