// Música clássica de fundo enquanto o aluno anda pelo mapa. Gravações de domínio público ou de licença livre
// (Wikimedia Commons); os créditos estão em CREDITOS e na tela "Como jogar".
export const FAIXAS = {
  satie:   {arq: 'satie-gymnopedie-1.mp3', titulo: 'Satie · Gymnopédie nº 1', credito: 'Robin Alciatore, domínio público (Wikimedia Commons)'},
  vivaldi: {arq: 'vivaldi-primavera-1.mp3', titulo: 'Vivaldi · A Primavera, 1º movimento', credito: 'John Harrison (violino), licença CC BY-SA 4.0 (Wikimedia Commons, “01 - Vivaldi Spring mvt 1 Allegro - John Harrison violin.ogg”)'},
};
// a primeira faixa de cada lista é a "música do mundo"; depois ela segue tocando as outras
// Para pôr mais músicas: baixe uma gravação livre, converta para mp3 em musica/, acrescente em FAIXAS e nas listas.
const LISTA = {1: ['vivaldi', 'satie'], 2: ['satie', 'vivaldi'], 3: ['satie', 'vivaldi'], 4: ['vivaldi', 'satie']};
const VOLUME = 0.35;

export function criarMusica(aoMudar) {
  const audio = new Audio(); audio.preload = 'none';
  let ligado = true, mundo = 1, pos = 0, tocando = false, fade = null, disponiveis = null;
  const lista = () => (LISTA[mundo] || LISTA[1]).filter(k => !disponiveis || disponiveis.has(k));
  function rampa(alvo, ms, depois) {
    clearInterval(fade); const passo = (alvo - audio.volume) / (ms / 50);
    fade = setInterval(() => {
      const v = audio.volume + passo;
      if ((passo >= 0 && v >= alvo) || (passo < 0 && v <= alvo)) { audio.volume = Math.max(0, Math.min(1, alvo)); clearInterval(fade); depois && depois(); }
      else audio.volume = Math.max(0, Math.min(1, v));
    }, 50);
  }
  function carregarFaixa() {
    const l = lista(); if (!l.length) return false;
    const k = l[pos % l.length]; const f = FAIXAS[k];
    if (!audio.src.endsWith(f.arq)) { audio.src = 'musica/' + f.arq; }
    aoMudar && aoMudar(ligado ? f : null);
    return true;
  }
  function tocar() {
    if (!ligado || !carregarFaixa()) return;
    tocando = true; audio.volume = 0;
    const p = audio.play(); if (p && p.catch) p.catch(() => { tocando = false; });
    rampa(VOLUME, 1200);
  }
  function pausar() { tocando = false; rampa(0, 500, () => audio.pause()); }
  audio.addEventListener('ended', () => { pos++; audio.removeAttribute('src'); if (tocando) tocar(); });
  audio.addEventListener('error', () => { // faixa faltando: tira da lista e segue
    const k = lista()[pos % Math.max(1, lista().length)]; disponiveis = disponiveis || new Set(Object.keys(FAIXAS)); disponiveis.delete(k);
    audio.removeAttribute('src'); if (tocando && lista().length) tocar();
  });
  return {
    entrarNoMundo(w) { if (w !== mundo) { mundo = w; pos = 0; if (tocando) { rampa(0, 600, () => { audio.removeAttribute('src'); tocar(); }); } } },
    tocar, pausar,
    get ligado() { return ligado; },
    ligar(sim) { ligado = sim; if (sim) tocar(); else { pausar(); aoMudar && aoMudar(null); } },
    proxima() { pos++; audio.removeAttribute('src'); if (ligado) tocar(); },
  };
}
