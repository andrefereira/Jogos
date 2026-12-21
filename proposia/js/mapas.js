// Cenários dos 4 mundos: terreno em grade, lugares (um por habilidade), escola, loja, portais e personagens.
// Tudo é gerado por código (sem imagem de fundo), com a paleta da apostila.
import {makeRng} from './rng.js';

export const W = 40, H = 28;
// Tipos de terreno
export const T = {GRAMA: 0, VALE: 1, DOURADO: 2, FLORES: 3, AREIA: 4, AGUA: 5, CAMINHO: 6, PONTE: 7, MORRO: 8, ARVORE: 9, TERRA: 10, PEDRA: 11, PRACA: 12};
const ANDA = new Set([T.GRAMA, T.VALE, T.DOURADO, T.FLORES, T.AREIA, T.CAMINHO, T.PONTE, T.TERRA, T.PRACA]);
export const andavel = t => ANDA.has(t);

// estilo dos prédios: casa, cabine, espelho, barraca, salao, palacio, placa, fonte, torre, rua, moinho, galpao
// x,y = canto de cima à esquerda (em quadradinhos); w,h = tamanho; a porta fica embaixo, no meio.
const L = (skill, x, y, w, h, estilo, extra = {}) => ({tipo: 'lugar', skill, x, y, w, h, estilo, ...extra});

export const MAPAS = {
  1: {
    base: T.GRAMA, chegada: [16, 5],
    pintar(m) {
      m.retangulo(33, 0, 35, 27, T.AREIA); m.retangulo(36, 0, 39, 27, T.AGUA);
      m.linha([[0, 18], [8, 17], [15, 16], [22, 17], [29, 16], [36, 15]], T.AGUA, 2);
      m.elipse(5, 3, 6, 3, T.MORRO); m.elipse(26, 9, 3, 2, T.MORRO); m.elipse(31, 4, 2, 3, T.MORRO);
      m.elipse(12, 8, 3, 2, T.FLORES);
      m.elipse(19, 21, 3, 2, T.PRACA);
      // estradas
      m.caminho([[16, 0], [16, 12], [16, 21], [19, 21]]);
      m.caminho([[2, 12], [32, 12], [33, 11]]);
      m.caminho([[19, 21], [27, 22]]); m.caminho([[19, 21], [11, 22]]); m.caminho([[19, 22], [19, 26]]);
      m.caminho([[27, 12], [27, 23]]);
      m.caminho([[22, 12], [24, 6], [27, 6]]);
      m.arvores(70, 1);
    },
    objetos: [
      L(1, 18, 19, 2, 1, 'fonte', {porta: [19, 20]}),
      L(2, 15, 2, 2, 2, 'cabine', {cor: '#b48200'}),
      L(3, 19, 3, 3, 2, 'casa', {cor: '#f5e6c8', telhado: '#00643c'}),
      L(4, 12, 8, 1, 2, 'espelho'),
      L(5, 22, 18, 4, 3, 'casa', {cor: '#efe2c4', telhado: '#00468c', icone: '📚'}),
      L(6, 5, 8, 4, 3, 'casa', {cor: '#dfe6ee', telhado: '#00468c', icone: '∧'}),
      L(7, 32, 9, 2, 2, 'barraca', {icone: '🍦'}),
      L(8, 10, 20, 3, 3, 'casa', {cor: '#f3e4c0', telhado: '#961e1e', icone: '📜'}),
      L(9, 25, 2, 4, 3, 'salao'),
      L(10, 29, 20, 3, 2, 'casa', {cor: '#f5efe0', telhado: '#b48200', icone: '▦'}),
      L(11, 14, 23, 4, 3, 'palacio'),
      {tipo: 'escola', x: 9, y: 13, w: 3, h: 2, estilo: 'escola'},
      {tipo: 'loja', x: 21, y: 24, w: 2, h: 2, estilo: 'barraca', icone: '🛍️'},
      {tipo: 'portal', para: 2, x: 1, y: 11, w: 1, h: 1},
      {tipo: 'portal', para: 4, x: 31, y: 25, w: 1, h: 1, atalho: true},
    ],
    gente: [['senhorx', 17, 5], ['governador', 21, 21], ['generale', 9, 11], ['senhorou', 31, 11], ['mestradanca', 27, 6]],
  },
  2: {
    base: T.GRAMA, chegada: [3, 14],
    pintar(m) {
      m.elipse(20, 9, 9, 5, T.DOURADO);
      m.elipse(8, 20, 8, 6, T.VALE);
      m.elipse(29, 20, 9, 6, T.FLORES);
      m.elipse(2, 2, 5, 3, T.MORRO); m.elipse(38, 2, 4, 3, T.MORRO); m.elipse(20, 27, 4, 1, T.MORRO);
      m.linha([[24, 0], [26, 3], [25, 6]], T.AGUA, 1);
      m.caminho([[2, 14], [38, 14]]);
      m.caminho([[5, 14], [5, 6]]); m.caminho([[13, 14], [13, 5]]); m.caminho([[32, 14], [32, 7]]);
      m.caminho([[20, 14], [20, 9]]); m.caminho([[8, 14], [8, 20]]); m.caminho([[29, 14], [29, 20]]);
      m.caminho([[22, 14], [22, 24]]); m.caminho([[29, 20], [34, 24]]);
      m.arvores(60, 2);
    },
    objetos: [
      L(12, 4, 4, 3, 2, 'espelho', {grande: true}),
      L(13, 11, 3, 5, 2, 'rua'),
      L(14, 30, 4, 4, 3, 'galpao'),
      L(15, 19, 7, 3, 2, 'casa', {cor: '#fff3c4', telhado: '#e0a800', icone: '🙂'}),
      L(16, 7, 18, 3, 2, 'casa', {cor: '#aab4bb', telhado: '#4d5a66', icone: '🙁'}),
      L(17, 28, 18, 3, 2, 'moinho'),
      {tipo: 'escola', x: 21, y: 22, w: 3, h: 2, estilo: 'escola'},
      {tipo: 'loja', x: 33, y: 22, w: 2, h: 2, estilo: 'barraca', icone: '🌻'},
      {tipo: 'portal', para: 1, x: 1, y: 13, w: 1, h: 1},
      {tipo: 'portal', para: 3, x: 38, y: 13, w: 1, h: 1},
    ],
    gente: [['senhorou', 34, 25], ['mestradanca', 18, 12]],
    criaturas: {feliz: [20, 9, 7, 4], triste: [8, 20, 6, 4]},
  },
  3: {
    base: T.GRAMA, chegada: [2, 23],
    pintar(m) {
      m.retangulo(0, 10, 39, 16, T.AGUA);
      m.linha([[0, 9], [12, 9], [26, 10], [39, 9]], T.AGUA, 1);
      m.elipse(20, 13, 3, 2, T.GRAMA);
      m.retangulo(0, 17, 39, 17, T.AREIA); m.retangulo(0, 8, 39, 8, T.AREIA);
      m.elipse(36, 2, 4, 3, T.MORRO); m.elipse(4, 3, 4, 3, T.MORRO);
      m.caminho([[2, 23], [36, 23]]);
      m.caminho([[6, 23], [6, 22]]); m.caminho([[13, 23], [13, 21]]); m.caminho([[27, 23], [27, 22]]);
      m.caminho([[18, 23], [18, 22]]); m.caminho([[23, 23], [23, 22]]);
      m.caminho([[9, 23], [9, 6]]);           // Ponte do Afirmar
      m.caminho([[30, 23], [30, 7]]);         // Ponte do Negar
      m.caminho([[20, 23], [20, 14]]);        // ponte para a ilha
      m.caminho([[9, 6], [36, 6]]); m.caminho([[36, 6], [36, 5]]);
      m.arvores(55, 3);
    },
    objetos: [
      L(18, 5, 20, 3, 2, 'casa', {cor: '#f5e6c8', telhado: '#00643c', icone: '⛵'}),
      L(19, 12, 19, 3, 2, 'torre'),
      L(20, 19, 12, 2, 2, 'casa', {cor: '#f5efe0', telhado: '#b48200', icone: '🏝️'}),
      L(21, 26, 20, 3, 2, 'casa', {cor: '#e6eef6', telhado: '#00468c', icone: '🔤'}),
      L(22, 10, 18, 1, 1, 'placa', {icone: 'mp', porta: [10, 19]}),
      L(23, 31, 18, 1, 1, 'placa', {icone: 'mt', porta: [31, 19]}),
      L(24, 30, 3, 3, 2, 'casa', {cor: '#f0d98a', telhado: '#00468c', icone: '🔍'}),
      {tipo: 'escola', x: 16, y: 20, w: 3, h: 2, estilo: 'escola'},
      {tipo: 'loja', x: 22, y: 20, w: 2, h: 2, estilo: 'barraca', icone: '🎣'},
      {tipo: 'portal', para: 2, x: 1, y: 24, w: 1, h: 1},
      {tipo: 'portal', para: 4, x: 36, y: 4, w: 1, h: 1},
    ],
    gente: [['inferencio', 15, 23], ['aparencia', 33, 6]],
  },
  4: {
    base: T.TERRA, chegada: [37, 25],
    pintar(m) {
      m.elipse(4, 4, 5, 4, T.GRAMA); m.elipse(35, 18, 5, 4, T.GRAMA); m.elipse(8, 25, 6, 3, T.GRAMA);
      m.linha([[0, 14], [39, 14]], T.AGUA, 2);
      m.elipse(36, 2, 3, 2, T.PEDRA); m.elipse(2, 14, 1, 1, T.PEDRA);
      m.caminho([[1, 25], [38, 25]]);
      m.caminho([[20, 25], [20, 8]]);
      for (const x of [6, 13, 27, 33]) m.caminho([[x, 25], [x, 9], [20, 9]]);
      m.caminho([[20, 21], [24, 18], [28, 21]]);
      m.caminho([[6, 25], [6, 23]]); m.caminho([[12, 25], [12, 23]]); m.caminho([[29, 25], [29, 22]]);
      m.caminho([[33, 9], [34, 9]]);
      m.arvores(30, 4);
    },
    objetos: [
      L(25, 7, 16, 1, 1, 'placa', {icone: 'sh', porta: [7, 17]}),
      L(26, 14, 16, 1, 1, 'placa', {icone: 'sd', porta: [14, 17]}),
      L(27, 21, 16, 1, 1, 'placa', {icone: 'simp', porta: [21, 17]}),
      L(28, 28, 16, 1, 1, 'placa', {icone: 'conj', porta: [28, 17]}),
      L(29, 34, 16, 1, 1, 'placa', {icone: 'adic', porta: [34, 17]}),
      L(30, 24, 19, 1, 1, 'placa', {icone: 'dc', porta: [24, 20]}),
      L(31, 4, 20, 4, 3, 'galpao'),
      L(32, 28, 20, 3, 2, 'casa', {cor: '#f5efe0', telhado: '#7a5a2a', icone: '✍️'}),
      L(33, 33, 6, 2, 3, 'torre'),
      L(34, 17, 3, 6, 4, 'palacio'),
      {tipo: 'escola', x: 11, y: 21, w: 3, h: 2, estilo: 'escola'},
      {tipo: 'loja', x: 23, y: 23, w: 3, h: 2, estilo: 'barraca', icone: '🧰'},
      {tipo: 'portal', para: 3, x: 38, y: 24, w: 1, h: 1},
      {tipo: 'portal', para: 1, x: 1, y: 24, w: 1, h: 1},
    ],
    gente: [['inferencio', 18, 10], ['aparencia', 30, 10], ['governador', 22, 8]],
  },
};

// ---------- construção da grade ----------
export function montar(w) {
  const def = MAPAS[w];
  const g = Array.from({length: H}, () => Array(W).fill(def.base));
  const dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const por = (x, y, t) => { if (dentro(x, y)) g[y][x] = t; };
  const marca = (x, y) => { // caminho: vira ponte sobre a água
    if (!dentro(x, y)) return;
    g[y][x] = (g[y][x] === T.AGUA || g[y][x] === T.PONTE) ? T.PONTE : (g[y][x] === T.PRACA ? T.PRACA : T.CAMINHO);
  };
  const reta = (a, b, fn) => { // linha "em L suave" de quadradinho em quadradinho
    let [x, y] = a; const [x1, y1] = b; fn(x, y);
    while (x !== x1 || y !== y1) {
      const dx = Math.sign(x1 - x), dy = Math.sign(y1 - y);
      if (Math.abs(x1 - x) >= Math.abs(y1 - y)) x += dx; else y += dy;
      fn(x, y);
    }
  };
  const rng = makeRng('mapa' + w);
  const m = {
    retangulo(x0, y0, x1, y1, t) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) por(x, y, t); },
    elipse(cx, cy, rx, ry, t) { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) if (((x - cx) / (rx + .5)) ** 2 + ((y - cy) / (ry + .5)) ** 2 <= 1) por(x, y, t); },
    linha(pts, t, larg) { for (let i = 0; i < pts.length - 1; i++) reta(pts[i], pts[i + 1], (x, y) => { for (let k = 0; k < larg; k++) por(x, y + k, t); }); },
    caminho(pts) { for (let i = 0; i < pts.length - 1; i++) reta(pts[i], pts[i + 1], marca); },
    arvores(n, s) { const r = makeRng('arv' + s); for (let i = 0; i < n * 3 && n > 0; i++) { const x = r.int(0, W - 1), y = r.int(0, H - 1); if (g[y][x] === def.base || g[y][x] === T.GRAMA || g[y][x] === T.VALE) { g[y][x] = T.ARVORE; n--; } } },
  };
  def.pintar(m);
  const objs = def.objetos.map(o => ({...o, estilo: o.estilo || o.tipo, porta: o.porta || [o.x + Math.floor(o.w / 2), o.y + o.h]}));
  // terreno embaixo dos prédios e na frente das portas
  for (const o of objs) {
    for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) if (g[y][x] === T.ARVORE || g[y][x] === T.MORRO || g[y][x] === T.AGUA) g[y][x] = def.base === T.TERRA ? T.TERRA : T.GRAMA;
    const [px, py] = o.porta; if (!andavel(g[py][px])) g[py][px] = T.CAMINHO;
  }
  const bloqueado = Array.from({length: H}, () => Array(W).fill(false));
  for (const o of objs) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) bloqueado[y][x] = true;
  const livre = (x, y) => dentro(x, y) && andavel(g[y][x]) && !bloqueado[y][x];
  // liga cada porta à estrada mais próxima, abrindo caminho se preciso
  for (const o of objs) {
    const ini = o.porta; const prev = new Map(); const q = [ini]; prev.set(ini + '', null); let fim = null;
    while (q.length) {
      const c = q.shift(); const [x, y] = c;
      if ((g[y][x] === T.CAMINHO || g[y][x] === T.PONTE || g[y][x] === T.PRACA) && (x !== ini[0] || y !== ini[1])) { fim = c; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = [x + dx, y + dy];
        if (!dentro(...n) || bloqueado[n[1]][n[0]] || prev.has(n + '') || g[n[1]][n[0]] === T.AGUA || g[n[1]][n[0]] === T.PEDRA) continue;
        prev.set(n + '', c); q.push(n);
      }
    }
    for (let c = fim; c; c = prev.get(c + '')) { const [x, y] = c; if (g[y][x] !== T.PONTE && g[y][x] !== T.PRACA) g[y][x] = T.CAMINHO; }
  }
  const variacao = Array.from({length: H}, () => Array.from({length: W}, () => rng()));
  return {w, g, objs, livre, variacao, chegada: def.chegada, gente: def.gente || [], criaturas: def.criaturas || null};
}

// caminho mais curto entre dois quadradinhos (busca em largura)
export function rota(mapa, de, para) {
  const k = p => p[0] + ',' + p[1];
  const prev = new Map([[k(de), null]]); const q = [de];
  while (q.length) {
    const c = q.shift();
    if (c[0] === para[0] && c[1] === para[1]) {
      const r = []; for (let p = c; p; p = prev.get(k(p))) r.unshift(p); return r;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [c[0] + dx, c[1] + dy];
      if (prev.has(k(n)) || !mapa.livre(n[0], n[1])) continue;
      prev.set(k(n), c); q.push(n);
    }
  }
  return null;
}

// Onde fica o guia de um lugar: ao lado da porta, num quadradinho livre que não seja porta de ninguém.
export function lugarDoGuia(m, o, ocupado = new Set()) {
  const portas = new Set(m.objs.map(x => x.porta[0] + ',' + x.porta[1]));
  const [px, py] = o.porta;
  const cands = [[px + 1, py], [px - 1, py], [px + 1, py + 1], [px - 1, py + 1], [px, py + 1], [px + 2, py], [px - 2, py]];
  const c = cands.find(([x, y]) => m.livre(x, y) && !portas.has(x + ',' + y) && !ocupado.has(x + ',' + y));
  if (c) ocupado.add(c[0] + ',' + c[1]);
  return c || null;
}
