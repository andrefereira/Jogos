// Cenário onde o aluno anda: desenha o mundo num <canvas>, move o personagem e avisa quando ele chega a uma porta.
import {montar, rota, lugarDoGuia, T, W, H} from './js/mapas.js';
import {FATOS} from './js/bank.js';
import {makeRng} from './js/rng.js';

const Q = 40; // tamanho de um quadradinho no desenho
const IMG = {};
export function imagem(nome) {
  if (!IMG[nome]) { const i = new Image(); i.src = 'img/' + nome; IMG[nome] = i; }
  return IMG[nome];
}
const pronta = i => i && i.complete && i.naturalWidth > 0;

// ---------- cores (paleta da apostila: verde #00643C, azul #00468C, ocre #B48200, creme #F5F5F0, vermelho #961E1E) ----------
const COR = {
  [T.GRAMA]: '#8fbf6b', [T.VALE]: '#7d8b93', [T.DOURADO]: '#e6c46c', [T.FLORES]: '#a7cf74', [T.AREIA]: '#f0dcaa',
  [T.AGUA]: '#6aa6d4', [T.CAMINHO]: '#f3e8cc', [T.PONTE]: '#a8743f', [T.MORRO]: '#5d9a5c', [T.ARVORE]: '#8fbf6b',
  [T.TERRA]: '#d6b47c', [T.PEDRA]: '#a39b8c', [T.PRACA]: '#eadcbc',
};
const MACIO = [T.DOURADO, T.VALE, T.FLORES, T.AREIA, T.TERRA, T.GRAMA, T.AGUA, T.PRACA];

function desenharTerreno(m) {
  const c = document.createElement('canvas'); c.width = W * Q; c.height = H * Q;
  const g = c.getContext('2d'); const r = makeRng('terreno' + m.w);
  const t = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? -1 : m.g[y][x];
  // 1) fundo de cada quadradinho
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let k = m.g[y][x]; if (k === T.ARVORE || k === T.MORRO || k === T.CAMINHO || k === T.PONTE) k = m.w === 4 ? T.TERRA : T.GRAMA;
    if (m.g[y][x] === T.MORRO) k = T.GRAMA;
    if (m.g[y][x] === T.ARVORE && vizinhoDe(m, x, y, T.VALE)) k = T.VALE;
    if (m.g[y][x] === T.PONTE) k = T.AGUA;
    g.fillStyle = COR[k]; g.fillRect(x * Q, y * Q, Q, Q);
  }
  // 2) manchas arredondadas para as bordas ficarem orgânicas
  for (const k of MACIO) {
    g.fillStyle = COR[k];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = m.g[y][x] === T.PONTE ? T.AGUA : m.g[y][x];
      if (v !== k) continue;
      g.beginPath(); g.arc(x * Q + Q / 2, y * Q + Q / 2, Q * 0.74, 0, 7); g.fill();
    }
  }
  // 3) textura: tufos de grama, flores, ondas, pedrinhas
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = m.g[y][x], px = x * Q, py = y * Q;
    for (let i = 0; i < 3; i++) {
      const ax = px + r() * Q, ay = py + r() * Q;
      if (k === T.GRAMA || k === T.ARVORE) { g.strokeStyle = r() < .5 ? 'rgba(0,100,60,.22)' : 'rgba(255,255,220,.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + 2, ay - 5); g.moveTo(ax + 3, ay); g.lineTo(ax + 5, ay - 4); g.stroke(); }
      if (k === T.DOURADO) { g.fillStyle = 'rgba(180,130,0,.25)'; g.fillRect(ax, ay, 2, 5); }
      if (k === T.VALE) { g.fillStyle = 'rgba(40,50,70,.18)'; g.beginPath(); g.arc(ax, ay, 3, 0, 7); g.fill(); }
      if (k === T.FLORES) { g.fillStyle = ['#ffffff', '#961e1e', '#f5d33b', '#f6a5b5'][Math.floor(r() * 4)]; g.beginPath(); g.arc(ax, ay, 2.6, 0, 7); g.fill(); }
      if (k === T.AREIA && r() < .3) { g.fillStyle = 'rgba(180,130,0,.25)'; g.beginPath(); g.arc(ax, ay, 1.5, 0, 7); g.fill(); }
      if (k === T.TERRA) { g.fillStyle = 'rgba(120,80,30,.18)'; g.beginPath(); g.arc(ax, ay, 2, 0, 7); g.fill(); }
      if (k === T.AGUA && i === 0) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.beginPath(); g.arc(ax, ay, 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    }
  }
  // 3b) relevo suave: colina dourada iluminada e vale mais fundo
  relevo(g, m, T.DOURADO, [[0, 'rgba(255,250,215,.55)'], [.55, 'rgba(255,250,215,0)'], [1, 'rgba(120,80,0,.32)']]);
  relevo(g, m, T.VALE, [[0, 'rgba(20,30,50,.30)'], [.7, 'rgba(20,30,50,.08)'], [1, 'rgba(255,255,255,.06)']]);
  relevo(g, m, T.FLORES, [[0, 'rgba(255,255,230,.25)'], [1, 'rgba(0,60,20,.18)']]);
  // 3c) água: mais escura longe da margem, barranco de terra e espuma na margem de cima
  // profundidade: um mapinha de 1 pixel por quadradinho, ampliado com suavização (sem bolinhas aparecendo)
  const dist = distanciaDaMargem(m);
  const pr = document.createElement('canvas'); pr.width = W; pr.height = H;
  const pg = pr.getContext('2d'), pd = pg.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = dist[y][x], i = (y * W + x) * 4;
    pd.data[i] = 0; pd.data[i + 1] = 60; pd.data[i + 2] = 130; pd.data[i + 3] = d < 2 ? 0 : Math.min(.34, (d - 1) * .1) * 255;
  }
  pg.putImageData(pd, 0, 0);
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(pr, 0, 0, W, H, 0, 0, W * Q, H * Q); g.restore();
  const agua = (x, y) => t(x, y) === T.AGUA || t(x, y) === T.PONTE;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!agua(x, y) || agua(x, y - 1) || y === 0 || t(x, y - 1) === T.AREIA) continue;
    const px = x * Q, py = y * Q, b = Q * .2;
    // a margem faz sombra na água: a água fica mais baixa que o chão
    const gr = g.createLinearGradient(0, py, 0, py + Q * .5); gr.addColorStop(0, 'rgba(10,40,70,0)'); gr.addColorStop(.25, 'rgba(10,40,70,.3)'); gr.addColorStop(1, 'rgba(10,40,70,0)');
    g.fillStyle = gr; g.fillRect(px, py, Q, Q * .5);
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.beginPath();
    g.moveTo(px, py + b + 6); g.quadraticCurveTo(px + Q / 4, py + b + 3, px + Q / 2, py + b + 6); g.quadraticCurveTo(px + Q * .75, py + b + 9, px + Q, py + b + 6); g.stroke();
  }
  // 4) estradas: faixas arredondadas que ligam os quadradinhos de caminho
  const ehCaminho = (x, y) => [T.CAMINHO, T.PONTE, T.PRACA].includes(t(x, y));
  for (const [cor, larg] of [['#d8c59a', 0.78], ['#f3e8cc', 0.62]]) {
    g.strokeStyle = cor; g.fillStyle = cor; g.lineWidth = Q * larg; g.lineCap = 'round';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (t(x, y) !== T.CAMINHO) continue;
      const cx = x * Q + Q / 2, cy = y * Q + Q / 2;
      g.beginPath(); g.arc(cx, cy, Q * larg / 2, 0, 7); g.fill();
      for (const [dx, dy] of [[1, 0], [0, 1]]) if (ehCaminho(x + dx, y + dy) && t(x + dx, y + dy) !== T.PONTE) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * Q, cy + dy * Q); g.stroke(); }
    }
  }
  // praça: piso de pedras
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t(x, y) === T.PRACA) {
    g.strokeStyle = 'rgba(150,120,70,.35)'; g.lineWidth = 1;
    g.strokeRect(x * Q + 2, y * Q + 2, Q / 2 - 2, Q / 2 - 2); g.strokeRect(x * Q + Q / 2, y * Q + Q / 2, Q / 2 - 2, Q / 2 - 2);
  }
  // 5) pontes de madeira
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t(x, y) === T.PONTE) {
    const vert = t(x, y - 1) === T.PONTE || t(x, y + 1) === T.PONTE || ehCaminho(x, y - 1) || ehCaminho(x, y + 1);
    const px = x * Q, py = y * Q;
    g.fillStyle = '#8a5a2b';
    if (vert) { g.fillRect(px + 4, py, Q - 8, Q); g.fillStyle = '#b5824a'; for (let i = 0; i < 4; i++) g.fillRect(px + 6, py + i * 10 + 1, Q - 12, 7); g.fillStyle = '#00643c'; g.fillRect(px + 2, py, 4, Q); g.fillRect(px + Q - 6, py, 4, Q); }
    else { g.fillRect(px, py + 4, Q, Q - 8); g.fillStyle = '#b5824a'; for (let i = 0; i < 4; i++) g.fillRect(px + i * 10 + 1, py + 6, 7, Q - 12); g.fillStyle = '#00643c'; g.fillRect(px, py + 2, Q, 4); g.fillRect(px, py + Q - 6, Q, 4); }
  }
  // 6) morros com altura: sombra para a direita, barranco na frente e topo elevado
  const ALT = Q * .55;
  const ehMorro = (x, y) => t(x, y) === T.MORRO;
  g.fillStyle = 'rgba(10,40,20,.28)';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ehMorro(x, y) && !ehMorro(x + 1, y)) {
    const px = x * Q + Q, py = y * Q;
    g.beginPath(); g.moveTo(px, py - ALT + 4); g.lineTo(px + ALT * .7, py + 2); g.lineTo(px + ALT * .7, py + Q + 6); g.lineTo(px, py + Q); g.fill();
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!ehMorro(x, y)) continue;
    const px = x * Q, py = y * Q, v = m.variacao[y][x];
    if (!ehMorro(x, y + 1)) { // barranco virado para quem olha
      const gr = g.createLinearGradient(0, py + Q - ALT, 0, py + Q);
      gr.addColorStop(0, '#5b7a3e'); gr.addColorStop(.25, '#7a6238'); gr.addColorStop(1, '#4a3a22');
      g.fillStyle = gr; g.fillRect(px - 1, py + Q - ALT, Q + 2, ALT);
      g.strokeStyle = 'rgba(40,25,10,.35)'; g.lineWidth = 1.5;
      for (let i = 0; i < 2; i++) { const yy = py + Q - ALT * (.25 + i * .35) + v * 4; g.beginPath(); g.moveTo(px + 4 + v * 8, yy); g.lineTo(px + Q * .6 + v * 6, yy + 2); g.stroke(); }
    }
    g.fillStyle = '#4f9a5a'; g.fillRect(px - 1, py - ALT, Q + 2, Q);
    if (!ehMorro(x, y - 1)) { g.fillStyle = 'rgba(255,255,220,.25)'; g.fillRect(px - 1, py - ALT, Q + 2, 4); }
    if (!ehMorro(x - 1, y)) { g.fillStyle = 'rgba(255,255,220,.18)'; g.fillRect(px - 1, py - ALT, 4, Q); }
    if (!ehMorro(x + 1, y)) { g.fillStyle = 'rgba(0,40,20,.25)'; g.fillRect(px + Q - 4, py - ALT, 5, Q); }
  }
  // mata fechada em cima dos morros (copas sobrepostas, sem padrão de grade)
  const rr = makeRng('morro' + m.w);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ehMorro(x, y)) {
    for (let i = 0; i < 2; i++) {
      const cx = x * Q + rr() * Q, cy = y * Q - ALT + rr() * Q * .9 + 4;
      copa(g, cx, cy, Q * (.32 + rr() * .2), rr() < .5 ? ['#2a6e40', '#63b06a'] : ['#33784a', '#7cc27a']);
    }
  }
  // pedras com volume
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t(x, y) === T.PEDRA) {
    const cx = x * Q + Q / 2, cy = y * Q + Q / 2;
    g.fillStyle = 'rgba(20,20,10,.25)'; g.beginPath(); g.ellipse(cx + 6, cy + 10, Q * .45, Q * .2, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, Q * .5); gr.addColorStop(0, '#d6cfbf'); gr.addColorStop(1, '#7d7669');
    g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy + 2, Q * .45, Q * .38, 0, 0, 7); g.fill();
  }
  // 7) moldura de folhas, como no mapa da apostila
  g.strokeStyle = '#00643c'; g.lineWidth = 6; g.strokeRect(3, 3, W * Q - 6, H * Q - 6);
  return c;
}
function vizinhoDe(m, x, y, k) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W && m.g[yy][xx] === k) return true; } return false; }
function copa(g, cx, cy, r, [escura, clara]) {
  const gr = g.createRadialGradient(cx - r * .4, cy - r * .5, r * .1, cx, cy, r * 1.05);
  gr.addColorStop(0, clara); gr.addColorStop(1, escura);
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
}
export function arvore(g, cx, cy, triste, v, w) {
  // sombra projetada para baixo e para a direita (o sol vem do alto, à esquerda)
  g.fillStyle = 'rgba(10,40,20,.28)'; g.beginPath(); g.ellipse(cx + 9, cy + Q * .38, Q * .48, Q * .16, .15, 0, 7); g.fill();
  const tronco = g.createLinearGradient(cx - 4, 0, cx + 4, 0); tronco.addColorStop(0, '#8a6038'); tronco.addColorStop(1, '#4e341c');
  g.fillStyle = tronco; g.fillRect(cx - 4, cy - 2, 8, Q * .42);
  if (triste) {
    g.strokeStyle = '#4a4440'; g.lineWidth = 3; g.beginPath();
    g.moveTo(cx, cy + 6); g.lineTo(cx, cy - Q * .55); g.moveTo(cx, cy - 6); g.lineTo(cx - 11, cy - 18); g.moveTo(cx, cy - 14); g.lineTo(cx + 12, cy - 26); g.stroke();
    return;
  }
  const cores = w === 2 && v < .4 ? ['#a8791e', '#f0cc66'] : v < .5 ? ['#245f38', '#6fbf72'] : ['#2f7040', '#86c97a'];
  copa(g, cx + 3, cy - 10, Q * .36, cores);
  copa(g, cx - 7, cy - 16, Q * .3, cores);
  copa(g, cx + 5, cy - 24, Q * .24, cores);
}
function relevo(g, m, tipo, paradas) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m.g[y][x] === tipo) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (x1 < 0) return;
  g.save(); g.beginPath();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m.g[y][x] === tipo) { g.moveTo(x * Q + Q / 2 + Q * .74, y * Q + Q / 2); g.arc(x * Q + Q / 2, y * Q + Q / 2, Q * .74, 0, 7); }
  g.clip();
  const cx = (x0 + x1 + 1) / 2 * Q, cy = (y0 + y1 + 1) / 2 * Q, r = Math.max(x1 - x0, y1 - y0) * Q * .6 + Q;
  const gr = g.createRadialGradient(cx - r * .3, cy - r * .35, 0, cx, cy, r);
  for (const [p, c] of paradas) gr.addColorStop(p, c);
  g.fillStyle = gr; g.fillRect((x0 - 1) * Q, (y0 - 1) * Q, (x1 - x0 + 3) * Q, (y1 - y0 + 3) * Q);
  g.restore();
}
function distanciaDaMargem(m) {
  const d = Array.from({length: H}, () => Array(W).fill(0)); const q = [];
  const agua = (x, y) => m.g[y][x] === T.AGUA || m.g[y][x] === T.PONTE;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (agua(x, y)) {
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < W && yy < H && !agua(xx, yy); })) { d[y][x] = 1; q.push([x, y]); }
  }
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && agua(xx, yy) && !d[yy][xx]) { d[yy][xx] = d[y][x] + 1; q.push([xx, yy]); } }
  }
  return d;
}
function escurecer(hex, f) {
  const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * (1 - f)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
const FUNDO = 10; // profundidade dos prédios (desenhada para cima e para a direita)

// ---------- prédios ----------
function telhado(g, x, y, w, h, cor) {
  const D = FUNDO;
  // lado de trás (sombreado), visto um pouco de lado
  g.fillStyle = escurecer(cor, .35); g.beginPath();
  g.moveTo(x + w / 2, y); g.lineTo(x + w / 2 + D, y - D * .8); g.lineTo(x + w + 6 + D, y + h - D * .8); g.lineTo(x + w + 6, y + h); g.closePath(); g.fill();
  // frente (iluminada à esquerda, mais escura à direita)
  const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, cor); gr.addColorStop(1, escurecer(cor, .15));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - 6, y + h); g.lineTo(x + w / 2, y); g.lineTo(x + w + 6, y + h); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y + h - 3); g.lineTo(x + w / 2, y + 3); g.stroke();
}
// parede da frente + parede do lado direito (dá a ideia de caixa em 3D)
function caixa(g, x, topo, w, base, cor) {
  const D = FUNDO;
  g.fillStyle = escurecer(cor, .3); g.beginPath();
  g.moveTo(x + w, topo); g.lineTo(x + w + D, topo - D * .8); g.lineTo(x + w + D, base - D * .8); g.lineTo(x + w, base); g.closePath(); g.fill();
  const gr = g.createLinearGradient(0, topo, 0, base); gr.addColorStop(0, cor); gr.addColorStop(1, escurecer(cor, .12));
  g.fillStyle = gr; g.fillRect(x, topo, w, base - topo);
  g.strokeStyle = 'rgba(80,50,20,.45)'; g.lineWidth = 2; g.strokeRect(x, topo, w, base - topo);
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, base - 5, w, 5);
}
function porta(g, cx, by, cor = '#7a4f28') { g.fillStyle = cor; g.beginPath(); g.moveTo(cx - 8, by); g.lineTo(cx - 8, by - 18); g.arc(cx, by - 18, 8, Math.PI, 0); g.lineTo(cx + 8, by); g.fill(); }
function janela(g, x, y) { g.fillStyle = '#cfe6f5'; g.fillRect(x, y, 11, 11); g.strokeStyle = '#7a4f28'; g.lineWidth = 2; g.strokeRect(x, y, 11, 11); g.beginPath(); g.moveTo(x + 5.5, y); g.lineTo(x + 5.5, y + 11); g.stroke(); }
function sombra(g, x, y, w, alt = Q) { // sombra projetada para baixo e para a direita
  const S = 10 + alt * .18;
  g.fillStyle = 'rgba(10,35,15,.2)'; g.beginPath();
  g.moveTo(x + 2, y); g.lineTo(x + w, y - alt * .6); g.lineTo(x + w + S, y - alt * .6 + S * .45); g.lineTo(x + w + S, y + S * .45); g.lineTo(x + 2 + S * .6, y + S * .45); g.closePath(); g.fill();
  g.fillStyle = 'rgba(10,35,15,.18)'; g.beginPath(); g.ellipse(x + w / 2, y, w / 2 + 4, 5, 0, 0, 7); g.fill();
}
function emoji(g, txt, x, y, tam) { g.font = `${tam}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#00468c'; g.fillText(txt, x, y); }

function desenharObjeto(g, o, tempo, info) {
  const x = o.x * Q, y = o.y * Q, w = o.w * Q, h = o.h * Q, cx = x + w / 2, by = y + h;
  const fechado = info && info.trancado;
  g.save();
  if (fechado) g.globalAlpha = 0.82;
  switch (o.estilo) {
    case 'casa': case 'escola': {
      sombra(g, x, by, w, h * 1.1);
      const wall = o.estilo === 'escola' ? '#f5efe0' : (o.cor || '#f5e6c8');
      caixa(g, x + 2, y + h * .35, w - 4, by, wall);
      telhado(g, x, y - h * .25, w, h * .6, o.estilo === 'escola' ? '#961e1e' : (o.telhado || '#961e1e'));
      porta(g, cx, by);
      if (w >= 3 * Q - 1) { janela(g, x + 10, y + h * .5); janela(g, x + w - 21, y + h * .5); }
      if (o.estilo === 'escola') {
        g.fillStyle = '#961e1e'; g.fillRect(cx - 7, y - h * .55, 14, 22); g.fillStyle = '#f5d33b'; g.beginPath(); g.arc(cx, y - h * .45, 5, 0, 7); g.fill();
        g.fillStyle = '#00643c'; g.fillRect(x + 8, y + h * .36, w - 16, 14); g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ESCOLA', cx, y + h * .36 + 7);
      } else if (o.icone) emoji(g, o.icone, cx, y + h * .12, 18);
      break;
    }
    case 'cabine': {
      sombra(g, x, by, w);
      caixa(g, x + 4, y + 10, w - 8, by, '#b5824a'); caixa(g, x, y + 2, w, y + 14, '#8a5a2b');
      g.fillStyle = '#f5efe0'; g.fillRect(x + 10, y + 22, w - 20, 18);
      g.fillStyle = '#00643c'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('IMIGRAÇÃO', cx, y + 9);
      g.fillStyle = '#961e1e'; g.fillRect(x + w, by - 14, 30, 5); g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) g.fillRect(x + w + 4 + i * 10, by - 14, 5, 5);
      break;
    }
    case 'espelho': {
      if (o.grande) {
        sombra(g, x, by, w);
        caixa(g, x + 2, y + h * .3, w - 4, by, '#e8dcc0'); telhado(g, x, y - h * .2, w, h * .5, '#00468c'); porta(g, cx, by);
        espelhoDesenho(g, x + 14, y + h * .4, 16, h * .5, tempo); espelhoDesenho(g, x + w - 30, y + h * .4, 16, h * .5, tempo);
      } else {
        sombra(g, x - Q * .2, by, w + Q * .4);
        espelhoDesenho(g, cx - 14, y - 16, 28, h + 4, tempo);
      }
      break;
    }
    case 'barraca': {
      sombra(g, x, by, w);
      caixa(g, x + 6, y + h * .5, w - 12, by, '#c49a5c');
      g.fillStyle = '#8a5a2b'; g.fillRect(x + 6, y + 4, 4, h * .5); g.fillRect(x + w - 10, y + 4, 4, h * .5);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f5efe0' : '#961e1e'; g.fillRect(x + i * w / 6, y, w / 6 + .5, 14); }
      g.fillStyle = '#961e1e'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + i * w / 6 + w / 12, y + 14, w / 12, 0, Math.PI); g.fill(); }
      emoji(g, o.icone || '🛍️', cx, y + h * .7, 18);
      break;
    }
    case 'salao': {
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (const [dx, dy, r] of [[-10, 8, 20], [w + 10, 10, 18], [w / 2, -26, 24], [w * .2, -14, 16], [w * .8, -12, 18]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
      sombra(g, x, by, w);
      caixa(g, x + 4, y + h * .3, w - 8, by, '#f5efe0');
      g.fillStyle = '#e0d4b4'; for (let i = 0; i < 5; i++) g.fillRect(x + 10 + i * (w - 28) / 4, y + h * .32, 7, h * .66);
      telhado(g, x, y - h * .15, w, h * .45, '#00468c');
      porta(g, cx, by, '#00468c');
      emoji(g, '🪞', cx, y + h * .12, 16);
      break;
    }
    case 'palacio': {
      sombra(g, x, by, w, h * 1.3);
      caixa(g, x + 8, y + h * .25, w - 16, by, '#f2e7cf');
      for (const tx of [x, x + w - 22]) { caixa(g, tx, y + h * .05, 22, by, '#e8dcc0'); g.fillStyle = '#00468c'; g.beginPath(); g.moveTo(tx - 3, y + h * .05); g.lineTo(tx + 11, y - h * .25); g.lineTo(tx + 25, y + h * .05); g.fill(); g.fillStyle = '#b48200'; g.fillRect(tx + 10, y - h * .25 - 14, 2, 14); g.fillStyle = '#f5d33b'; g.fillRect(tx + 12, y - h * .25 - 14, 12, 8); }
      telhado(g, x + 14, y - h * .1, w - 28, h * .38, '#00468c');
      porta(g, cx, by, '#b48200'); janela(g, x + 30, y + h * .45); janela(g, x + w - 41, y + h * .45);
      break;
    }
    case 'placa': {
      g.fillStyle = 'rgba(0,30,10,.25)'; g.beginPath(); g.ellipse(cx, by - 4, 14, 5, 0, 0, 7); g.fill();
      g.fillStyle = '#7a4f28'; g.fillRect(cx - 3, y - 4, 6, h + 2);
      const im = imagem('i_' + o.icone + '.png');
      g.fillStyle = '#f5efe0'; g.strokeStyle = '#7a4f28'; g.lineWidth = 3; g.fillRect(cx - 30, y - 36, 60, 40); g.strokeRect(cx - 30, y - 36, 60, 40);
      if (pronta(im)) { const s = Math.min(54 / im.width, 34 / im.height); g.drawImage(im, cx - im.width * s / 2, y - 16 - im.height * s / 2, im.width * s, im.height * s); }
      break;
    }
    case 'fonte': {
      g.fillStyle = 'rgba(0,30,10,.2)'; g.beginPath(); g.ellipse(cx, by - 6, w / 2 + 8, 12, 0, 0, 7); g.fill();
      g.fillStyle = '#cfc4ab'; g.beginPath(); g.ellipse(cx, by - 14, w / 2 + 4, 16, 0, 0, 7); g.fill();
      g.fillStyle = '#6aa6d4'; g.beginPath(); g.ellipse(cx, by - 16, w / 2 - 4, 11, 0, 0, 7); g.fill();
      g.fillStyle = '#cfc4ab'; g.fillRect(cx - 4, by - 40, 8, 26);
      const s = Math.sin(tempo * 4) * 2; g.fillStyle = 'rgba(200,230,255,.9)';
      g.beginPath(); g.arc(cx - 8, by - 40 + s, 3, 0, 7); g.arc(cx + 8, by - 38 - s, 3, 0, 7); g.arc(cx, by - 46 + s, 4, 0, 7); g.fill();
      break;
    }
    case 'torre': {
      sombra(g, x, by, w, h * 1.3);
      caixa(g, x + 6, y - h * .2, w - 12, by, '#e8dcc0');
      g.strokeStyle = 'rgba(80,50,20,.35)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + 6, y + i * h / 5); g.lineTo(x + w - 6, y + i * h / 5); g.stroke(); }
      g.fillStyle = '#00643c'; g.beginPath(); g.moveTo(x, y - h * .2); g.lineTo(cx, y - h * .7); g.lineTo(x + w, y - h * .2); g.fill();
      porta(g, cx, by); janela(g, cx - 5, y + h * .1);
      break;
    }
    case 'rua': {
      const n = 3, cw = w / n;
      for (let i = 0; i < n; i++) {
        const hx = x + i * cw; sombra(g, hx, by, cw - 4);
        caixa(g, hx + 4, y + h * .35, cw - 8, by, ['#f5e6c8', '#e6eef6', '#f3dcc8'][i]);
        telhado(g, hx + 4, y - h * .05, cw - 8, h * .42, ['#961e1e', '#00468c', '#00643c'][i]);
        janela(g, hx + cw / 2 - 5, y + h * .5);
        g.fillStyle = '#7a4f28'; g.font = 'bold 11px serif'; g.textAlign = 'center'; g.fillText(['(', ' ', ')'][i], hx + cw / 2, y + h * .2);
      }
      porta(g, cx, by);
      break;
    }
    case 'moinho': {
      sombra(g, x, by, w);
      g.fillStyle = '#f2e7cf'; g.beginPath(); g.moveTo(x + 14, by); g.lineTo(x + w * .35, y); g.lineTo(x + w * .65, y); g.lineTo(x + w - 14, by); g.fill();
      porta(g, cx, by);
      g.save(); g.translate(cx, y + 6); g.rotate(tempo * .8); g.fillStyle = '#b48200';
      for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillRect(-4, 0, 8, h * .8); }
      g.restore(); g.fillStyle = '#7a4f28'; g.beginPath(); g.arc(cx, y + 6, 5, 0, 7); g.fill();
      break;
    }
    case 'galpao': {
      sombra(g, x, by, w);
      caixa(g, x + 2, y + h * .2, w - 4, by, '#b5824a');
      g.strokeStyle = 'rgba(80,50,20,.5)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x + i * w / 6, y + h * .2); g.lineTo(x + i * w / 6, by); g.stroke(); }
      g.fillStyle = '#7a4f28'; g.fillRect(x - 4, y + h * .1, w + 8, 12);
      g.fillStyle = '#5a3a1a'; g.fillRect(cx - 16, by - 30, 32, 30);
      g.strokeStyle = '#f5d33b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w - 10, y + h * .1); g.lineTo(x + w - 10, y - h * .6); g.lineTo(x + w * .3, y - h * .6); g.stroke();
      g.beginPath(); g.moveTo(x + w * .35, y - h * .6); g.lineTo(x + w * .35, y - h * .2 + Math.sin(tempo) * 4); g.stroke();
      break;
    }
    case 'portal': {
      const aberto = !fechado;
      g.fillStyle = 'rgba(0,30,10,.25)'; g.beginPath(); g.ellipse(cx, by - 4, 22, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#9b9488'; g.fillRect(cx - 24, by - 58, 8, 56); g.fillRect(cx + 16, by - 58, 8, 56);
      g.beginPath(); g.arc(cx, by - 56, 24, Math.PI, 0); g.lineWidth = 8; g.strokeStyle = '#9b9488'; g.stroke();
      if (aberto) {
        for (let i = 0; i < 4; i++) {
          g.strokeStyle = ['#00643c', '#00468c', '#b48200', '#7effd4'][i]; g.lineWidth = 3;
          g.beginPath(); g.ellipse(cx, by - 32, 15 - i * 3, 24 - i * 4, 0, tempo * 2 + i, tempo * 2 + i + 4.5); g.stroke();
        }
      } else {
        g.fillStyle = 'rgba(80,80,90,.6)'; g.beginPath(); g.ellipse(cx, by - 32, 15, 24, 0, 0, 7); g.fill();
        emoji(g, '🔒', cx, by - 32, 16);
      }
      break;
    }
  }
  g.restore();
}
function espelhoDesenho(g, x, y, w, h, tempo) {
  g.fillStyle = '#b48200'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#dff1fb'); gr.addColorStop(.5 + Math.sin(tempo) * .2, '#ffffff'); gr.addColorStop(1, '#9cc6e0');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = '#7a4f28'; g.fillRect(x + w / 2 - 2, y + h + 3, 4, 8); g.fillRect(x, y + h + 9, w, 3);
}

function etiqueta(g, texto, cx, y, info) {
  g.font = 'bold 12px "Segoe UI",sans-serif'; const tw = g.measureText(texto).width;
  const pad = 7, w = tw + pad * 2 + (info.icone ? 16 : 0), h = 20, x = cx - w / 2;
  g.fillStyle = info.destaque ? 'rgba(255,215,0,.95)' : info.trancado ? 'rgba(220,215,205,.9)' : 'rgba(245,245,240,.94)';
  g.strokeStyle = info.destaque ? '#961e1e' : '#00643c'; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(x, y - h, w, h, 8); g.fill(); g.stroke();
  g.fillStyle = info.trancado ? '#6b6b6b' : '#1a3a2a'; g.textAlign = 'left'; g.textBaseline = 'middle';
  let tx = x + pad;
  if (info.icone) { g.font = '12px sans-serif'; g.fillText(info.icone, tx, y - h / 2 + 1); tx += 16; g.font = 'bold 12px "Segoe UI",sans-serif'; }
  g.fillText(texto, tx, y - h / 2 + 1);
  if (info.dominio != null && !info.trancado) {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 6, y + 2, w - 12, 4);
    g.fillStyle = info.dominio >= 80 ? '#b48200' : '#00643c'; g.fillRect(x + 6, y + 2, (w - 12) * info.dominio / 100, 4);
  }
}

// ---------- o mapa em si ----------
export function criarMapa(canvas, cb) {
  const ctx = canvas.getContext('2d');
  let mapa = null, terreno = null, mundo = 1;
  const p = {x: 0, y: 0, dir: 1, andando: false, passo: 0, pulo: 0, olhar: 'frente'}; // posição em quadradinhos (centro dos pés)
  const eu = {sinal: null, aceno: 0};
  let rotaAtual = null, alvo = null, teclas = new Set(), rodando = false, ultimo = 0, tempo = 0, cam = {x: 0, y: 0};
  let npcs = [], balao = null, perto = null, marcador = null, salvoEm = 0;
  const companheiroRastro = [];

  const outros = new Map(); // colegas online neste mundo: k -> boneco na tela
  let arvores = [], nuvens = [], vinheta = null, dtQuadro = 0;
  function carregar(w, pos) {
    mundo = w; mapa = montar(w); terreno = desenharTerreno(mapa);
    for (const a of ['menino', 'menina']) for (const pose of ['', '_lado', '_costas']) imagem('s_' + a + pose + '.png'); // já carrega as poses do avatar
    arvores = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mapa.g[y][x] === T.ARVORE)
      arvores.push({x, y, tipo: vizinhoDe(mapa, x, y, T.VALE) ? 't' : (w === 2 && mapa.variacao[y][x] < .4) ? 'o' : mapa.variacao[y][x] < .5 ? 'a' : 'b'});
    nuvens = Array.from({length: 7}, (_, i) => ({x: (i * 0.37 % 1) * W * Q, y: ((i * 0.61) % 1) * H * Q, r: 50 + (i * 37) % 40, v: 8 + (i * 5) % 9}));
    const [sx, sy] = pos && mapa.livre(Math.floor(pos.x), Math.floor(pos.y)) ? [pos.x, pos.y] : chegar();
    p.x = sx; p.y = sy; outros.clear(); eu.sinal = null; rotaAtual = null; alvo = null; balao = null; companheiroRastro.length = 0;
    criarGente(); centrar(true); perto = null; cb.perto && cb.perto(null); atualizarPerto();
  }
  // quem começa agora aparece perto da chegada, e não no mesmo ponto: uma turma inteira pode começar junto
  function chegar() {
    const [cx, cy] = mapa.chegada, l = [];
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 2; x <= cx + 2; x++) if (mapa.livre(x, y) && rota(mapa, [cx, cy], [x, y])) l.push([x + .5, y + .5]);
    return l[Math.floor(Math.random() * l.length)] || [cx + .5, cy + .5];
  }
  function criarGente() {
    npcs = [];
    const r = makRng();
    // um guia na frente de cada lugar, que explica o conceito treinado lá dentro
    const ocupado = new Set();
    for (const o of mapa.objs) {
      if (o.tipo !== 'lugar' || !cb.guia) continue;
      const gd = cb.guia(o); if (!gd) continue;
      const c = lugarDoGuia(mapa, o, ocupado); if (!c) continue;
      const px = o.porta[0];
      npcs.push({tipo: 'guia', criatura: gd.criatura, feliz: gd.feliz, img: gd.img, nome: gd.nome, obj: o, x: c[0] + .5, y: c[1] + .5, casa: [c[0] + .5, c[1] + .5],
        dir: c[0] < px ? 1 : -1, t: 9999, fase: r() * 10, pulo: 0, aceno: 0});
    }
    // cada personagem aparece uma vez só: quem já é guia não passeia pelo mapa
    const guias = new Set(npcs.map(n => n.img));
    for (const [k, x, y] of mapa.gente) if (!guias.has('s_' + k + '.png')) npcs.push({tipo: 'pessoa', img: 's_' + k + '.png', nome: k, x: x + .5, y: y + .5, casa: [x + .5, y + .5], fala: null, t: r() * 5, fase: r() * 10, pulo: 0, aceno: 0});
    const fatos = FATOS.slice();
    const add = (feliz, area) => {
      const pool = fatos.filter(f => f[1] === feliz); const f = pool[Math.floor(r() * pool.length)];
      let x, y, n = 0;
      do { x = area[0] + Math.floor((r() * 2 - 1) * area[2]); y = area[1] + Math.floor((r() * 2 - 1) * area[3]); n++; } while (!mapa.livre(x, y) && n < 50);
      if (mapa.livre(x, y)) npcs.push({tipo: 'criatura', feliz, img: feliz ? 's_criatura_feliz.png' : 's_criatura_triste.png', frase: f[0], x: x + .5, y: y + .5, casa: [x + .5, y + .5], t: r() * 5, fase: r() * 10, pulo: 0, aceno: 0});
    };
    if (mapa.criaturas) { for (let i = 0; i < 4; i++) add(true, mapa.criaturas.feliz); for (let i = 0; i < 4; i++) add(false, mapa.criaturas.triste); }
    else for (let i = 0; i < 6; i++) add(i % 2 === 0, [20, 14, 18, 12]);
  }
  function makRng() { return makeRng('gente' + mundo + Date.now()); }

  // ---------- tamanho e câmera ----------
  let escala = 1, vw = 0, vh = 0, dpr = 1;
  function medir() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect(); vw = r.width; vh = r.height;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    const visiveis = vw < 520 ? 10 : vw < 800 ? 14 : 18;
    escala = vw / (visiveis * Q);
  }
  function centrar(ja) {
    const tx = p.x * Q - vw / escala / 2, ty = p.y * Q - vh / escala / 2;
    const mx = W * Q - vw / escala, my = H * Q - vh / escala;
    const nx = Math.max(0, Math.min(mx, tx)), ny = Math.max(0, Math.min(my, ty));
    if (ja) { cam.x = nx; cam.y = ny; } else { cam.x += (nx - cam.x) * .15; cam.y += (ny - cam.y) * .15; }
  }

  // ---------- movimento ----------
  const livreEm = (x, y) => mapa.livre(Math.floor(x), Math.floor(y));
  function mover(dx, dy, dt) {
    const v = 4.2 * dt; let nx = p.x + dx * v, ny = p.y + dy * v; const r = .28;
    const ok = (x, y) => livreEm(x - r, y) && livreEm(x + r, y) && livreEm(x, y - r * .5) && livreEm(x, y + r * .5);
    if (ok(nx, p.y)) p.x = nx; if (ok(p.x, ny)) p.y = ny;
    if (dx) p.dir = dx > 0 ? 1 : -1;
    virar(dx, dy);
  }
  // para onde o avatar olha: de costas subindo, de lado indo para os lados, de frente descendo
  function virar(dx, dy, q = p) {
    if (Math.abs(dx) < .01 && Math.abs(dy) < .01) return;
    q.olhar = Math.abs(dy) > Math.abs(dx) * 1.1 ? (dy < 0 ? 'costas' : 'frente') : 'lado';
  }
  function irPara(tx, ty, objeto) {
    const de = [Math.floor(p.x), Math.floor(p.y)];
    const r = rota(mapa, de, [tx, ty]);
    if (!r) return false;
    rotaAtual = r.slice(1).map(([x, y]) => [x + .5, y + .5]); alvo = objeto || null; return true;
  }
  // para ao lado do colega, e não em cima dele
  function irAteColega(k) {
    const o = outros.get(k); if (!o) return false;
    const cx = Math.floor(o.ax), cy = Math.floor(o.ay);
    const longe = (x, y) => Math.hypot(o.ax - x, o.ay - y), aqui = longe(p.x, p.y);
    if (aqui > .8 && aqui < 1.6) return true;
    const lugares = [];
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 2; x <= cx + 2; x++) if (mapa.livre(x, y) && longe(x + .5, y + .5) > .9) lugares.push([x, y]);
    // de preferência ao lado, na mesma altura, para um não tapar o outro
    const custo = ([x, y]) => Math.hypot(x + .5 - p.x, y + .5 - p.y) + 2 * Math.abs(y - cy) + longe(x + .5, y + .5);
    return lugares.sort((a, b) => custo(a) - custo(b)).some(([x, y]) => irPara(x, y));
  }
  function irAoObjeto(o) { return irPara(o.porta[0], o.porta[1], o); }

  function atualizar(dt) {
    tempo += dt;
    let dx = 0, dy = 0;
    if (teclas.has('ArrowLeft') || teclas.has('a')) dx -= 1; if (teclas.has('ArrowRight') || teclas.has('d')) dx += 1;
    if (teclas.has('ArrowUp') || teclas.has('w')) dy -= 1; if (teclas.has('ArrowDown') || teclas.has('s')) dy += 1;
    if (dx || dy) { rotaAtual = null; alvo = null; const n = Math.hypot(dx, dy); mover(dx / n, dy / n, dt); p.andando = true; }
    else if (rotaAtual && rotaAtual.length) {
      const [tx, ty] = rotaAtual[0]; const ex = tx - p.x, ey = ty - p.y, d = Math.hypot(ex, ey);
      if (d < .08) { rotaAtual.shift(); if (!rotaAtual.length) { rotaAtual = null; if (alvo) { const o = alvo; alvo = null; atualizarPerto(); cb.chegou && cb.chegou(o); } } }
      else { const v = Math.min(1, 4.2 * dt / d); p.x += ex * v; p.y += ey * v; if (Math.abs(ex) > .05) p.dir = ex > 0 ? 1 : -1; virar(ex, ey); }
      p.andando = true;
    } else p.andando = false;
    dtQuadro = dt;
    if (p.pulo > 0) p.pulo = Math.max(0, p.pulo - dt * 2.4);
    if (p.andando) { const antes = Math.floor(p.passo / Math.PI); p.passo += dt * 11; if (Math.floor(p.passo / Math.PI) !== antes && Math.random() < .7) soltarPoeira(p.x, p.y); companheiroRastro.push([p.x, p.y]); if (companheiroRastro.length > 22) companheiroRastro.shift(); }
    // gente passeando perto de casa
    for (const n of npcs) {
      n.t -= dt;
      if (n.pulo > 0) n.pulo = Math.max(0, n.pulo - dt * 2.4);
      if (n.aceno > 0) n.aceno -= dt;
      const parado = !(n.vx || n.vy);
      if (parado && Math.random() < dt * .12) n.pulo = 1;                       // pulinho de vez em quando
      if (parado && Math.random() < dt * .2) n.dir = -(n.dir || 1);             // olha para o outro lado
      const dj = Math.hypot(n.x - p.x, n.y - p.y);
      if (n.tipo === 'pessoa' && dj < 2.2 && !n.viu) { n.viu = true; n.aceno = 1.6; n.dir = p.x > n.x ? 1 : -1; } // acena quando o aluno chega perto
      if (n.tipo === 'guia' && dj < 1.8 && !n.viu) { // o guia chama o aluno para explicar
        n.viu = true; n.dir = p.x > n.x ? 1 : -1; n.pulo = 1;
        if (!n.criatura) n.aceno = 1.6;
        if (cb.saudacao && (!balao || balao.ate < tempo + 1)) balao = {n, texto: cb.saudacao(n.obj), ate: tempo + 4};
      }
      if (dj > 3.5) n.viu = false;
      if (n.tipo === 'guia') continue;
      if (n.t <= 0) { n.t = 2 + Math.random() * 4; const a = Math.random() * 7; n.vx = Math.cos(a) * .6; n.vy = Math.sin(a) * .6; if (Math.random() < .4) { n.vx = 0; n.vy = 0; } }
      if (n.vx || n.vy) {
        const nx = n.x + n.vx * dt, ny = n.y + n.vy * dt;
        if (livreEm(nx, ny) && Math.hypot(nx - n.casa[0], ny - n.casa[1]) < 2.5 && Math.hypot(nx - p.x, ny - p.y) > .6) { n.x = nx; n.y = ny; if (n.vx) n.dir = n.vx > 0 ? 1 : -1; } else { n.vx = 0; n.vy = 0; }
      }
    }
    if (eu.aceno > 0) eu.aceno -= dt;
    moverColegas(dt);
    cb.andou && cb.andou(p.x, p.y);
    if (balao && (balao.ate < tempo)) balao = null;
    atualizarPerto();
    centrar(false);
    if (p.andando && tempo - salvoEm > 1.5) { salvoEm = tempo; cb.mudouPosicao && cb.mudouPosicao({w: mundo, x: p.x, y: p.y}); }
  }
  // As posições dos colegas chegam aos poucos; o boneco anda em linha reta de uma até a outra.
  function moverColegas(dt) {
    const lista = cb.colegas ? cb.colegas() : new Map();
    for (const k of outros.keys()) if (!lista.has(k) || lista.get(k).w !== mundo) outros.delete(k);
    for (const [k, c] of lista) {
      if (c.w !== mundo) continue;
      let o = outros.get(k);
      if (!o) outros.set(k, o = {x: c.x, y: c.y, ax: c.x, ay: c.y, v: 0, dir: 1, olhar: 'frente', passo: 0, pulo: 1, aceno: 0, andando: false, rastro: [], sinal: null});
      o.nome = c.nome; o.visual = c.v;
      if (c.x !== o.ax || c.y !== o.ay) {
        o.ax = c.x; o.ay = c.y; const d = Math.hypot(o.ax - o.x, o.ay - o.y);
        if (d > 5) { o.x = o.ax; o.y = o.ay; o.rastro.length = 0; } else o.v = d / .3; // um pouco mais que o intervalo entre os envios, para não engasgar
      }
      const ex = o.ax - o.x, ey = o.ay - o.y, d = Math.hypot(ex, ey);
      o.andando = d > .01;
      if (o.andando) {
        const f = Math.min(1, o.v * dt / d); o.x += ex * f; o.y += ey * f;
        if (Math.abs(ex) > .05) o.dir = ex > 0 ? 1 : -1; virar(ex, ey, o);
        o.passo += dt * 11; o.rastro.push([o.x, o.y]); if (o.rastro.length > 22) o.rastro.shift();
      }
      if (o.pulo > 0) o.pulo = Math.max(0, o.pulo - dt * 2.4);
      if (o.aceno > 0) o.aceno -= dt;
    }
  }
  const SINAIS = {acenar: '👋', festa: '🎉', legal: '👍'};
  function gesticular(q, g) { q.pulo = q.pulo || (g === 'legal' ? 0 : 1); if (SINAIS[g]) q.sinal = {ic: SINAIS[g], ate: tempo + 2.5}; if (g === 'acenar') q.aceno = 2.5; }
  function pular() { if (p.pulo) return; p.pulo = 1; cb.pulou && cb.pulou(); }
  function atualizarPerto() {
    let melhor = null, md = 1.25;
    for (const o of mapa.objs) { const d = Math.hypot(o.porta[0] + .5 - p.x, o.porta[1] + .5 - p.y); if (d < md) { md = d; melhor = o; } }
    let gente = null; let gd = 1.3;
    for (const n of npcs) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < gd) { gd = d; gente = n; } }
    const novo = melhor || (gente ? {tipo: 'conversa', npc: gente} : null);
    const chave = novo ? (novo.tipo === 'conversa' ? 'n' + npcs.indexOf(novo.npc) : mapa.objs.indexOf(novo)) : null;
    if (chave !== (perto && perto.chave)) { perto = novo ? {obj: novo, chave} : null; cb.perto && cb.perto(novo); }
  }

  // ---------- desenho ----------
  function desenhar() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#00643c'; ctx.fillRect(0, 0, vw, vh);
    ctx.setTransform(dpr * escala, 0, 0, dpr * escala, -cam.x * dpr * escala, -cam.y * dpr * escala);
    ctx.drawImage(terreno, 0, 0);
    // água brilhando
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let y = Math.max(0, Math.floor(cam.y / Q)); y < Math.min(H, (cam.y + vh / escala) / Q + 1); y++)
      for (let x = Math.max(0, Math.floor(cam.x / Q)); x < Math.min(W, (cam.x + vw / escala) / Q + 1); x++)
        if (mapa.g[y][x] === T.AGUA && mapa.variacao[y][x] < .25) { const s = (Math.sin(tempo * 2 + mapa.variacao[y][x] * 40) + 1) / 2; ctx.fillRect(x * Q + 8 + s * 14, y * Q + 18, 8, 2); }
    // coisas em ordem de profundidade
    const itens = [];
    for (const o of mapa.objs) itens.push({y: o.y + o.h, f: () => desenharObjeto(ctx, o, tempo, cb.info(o))});
    for (const n of npcs) {
      const cri = n.tipo === 'criatura' || n.criatura;
      itens.push({y: n.y, f: () => {
        const topo = boneco(n.img, n.x, n.y, cri ? .95 : 1.55, n.dir || 1, {anda: (n.vx || n.vy) ? (tempo + n.fase) * 9 : 0, fase: n.fase, pulo: n.pulo, aceno: n.aceno, criatura: cri, feliz: n.feliz});
        // guia que ainda não explicou: lâmpada piscando sobre a cabeça
        if (n.tipo === 'guia' && topo && cb.guiaNovo && cb.guiaNovo(n.obj) && !(balao && balao.n === n)) {
          const by = topo.y - 12 + Math.sin(tempo * 3 + n.fase) * 3;
          ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = '#b48200'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(n.x * Q, by, 11, 0, 7); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(n.x * Q - 4, by + 9); ctx.lineTo(n.x * Q, by + 16); ctx.lineTo(n.x * Q + 4, by + 9); ctx.fill();
          emoji(ctx, '💡', n.x * Q, by + 1, 14);
        }
      }});
    }
    desenharPoeira(dtQuadro);
    itens.push({y: p.y, f: () => desenharAvatar({...p, rastro: companheiroRastro, aceno: eu.aceno, sinal: eu.sinal}, cb.visual())});
    for (const o of outros.values()) itens.push({y: o.y, f: () => desenharAvatar(o, cb.visualDe(o.visual), o.nome)});
    const x0 = cam.x / Q - 2, x1 = (cam.x + vw / escala) / Q + 2, y0 = cam.y / Q - 1, y1 = (cam.y + vh / escala) / Q + 3;
    for (const a of arvores) if (a.x > x0 && a.x < x1 && a.y > y0 && a.y < y1) itens.push({y: a.y + .8, f: () => desenharArvore(a)});
    itens.sort((a, b) => a.y - b.y).forEach(i => i.f());
    // marcador da missão do dia
    if (marcador) { const o = marcador; const cx = (o.x + o.w / 2) * Q, ty = o.y * Q - 64 + Math.sin(tempo * 4) * 5; ctx.fillStyle = '#ffd700'; ctx.strokeStyle = '#961e1e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 10, ty); ctx.lineTo(cx + 10, ty); ctx.lineTo(cx, ty + 14); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    // rota tracejada
    if (rotaAtual && rotaAtual.length) {
      ctx.strokeStyle = 'rgba(255,215,0,.8)'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(p.x * Q, p.y * Q);
      for (const [x, y] of rotaAtual) ctx.lineTo(x * Q, y * Q); ctx.stroke(); ctx.setLineDash([]);
    }
    // nuvens passando, com a sombra delas no chão
    for (const n of nuvens) {
      const nx = ((n.x + tempo * n.v) % (W * Q + 300)) - 150, ny = n.y;
      const partes = [[0, 0, 1], [n.r * .7, 6, .75], [-n.r * .7, 8, .7], [n.r * .2, -n.r * .3, .6]];
      ctx.fillStyle = 'rgba(0,30,20,.07)'; ctx.beginPath();
      for (const [dx, dy, k] of partes) { ctx.moveTo(nx + dx + 60 + n.r * k, ny + dy + 90); ctx.ellipse(nx + dx + 60, ny + dy + 90, n.r * k, n.r * k * .5, 0, 0, 7); }
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath();
      for (const [dx, dy, k] of partes) { ctx.moveTo(nx + dx + n.r * k, ny + dy); ctx.ellipse(nx + dx, ny + dy, n.r * k, n.r * k * .55, 0, 0, 7); }
      ctx.fill();
    }
    // nomes dos lugares (por cima de tudo)
    for (const o of mapa.objs) { const info = cb.info(o); etiqueta(ctx, info.nome, (o.x + o.w / 2) * Q, o.y * Q - (o.estilo === 'placa' ? 40 : o.estilo === 'portal' ? 30 : 22) - (['palacio', 'salao', 'torre', 'galpao'].includes(o.estilo) ? 26 : 0), {...info, destaque: marcador === o}); }
    // balão de fala
    if (balao) falar(balao.texto, balao.n.x * Q, balao.n.y * Q - (balao.n.tipo === 'criatura' || balao.n.criatura ? 42 : 66));
    // luz: canto de cima mais claro, bordas da tela levemente escuras
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!vinheta || vinheta.w !== vw || vinheta.h !== vh) {
      const gr = ctx.createRadialGradient(vw * .4, vh * .35, Math.min(vw, vh) * .3, vw / 2, vh / 2, Math.max(vw, vh) * .75);
      gr.addColorStop(0, 'rgba(255,250,220,.06)'); gr.addColorStop(1, 'rgba(0,25,15,.2)'); vinheta = {w: vw, h: vh, gr};
    }
    ctx.fillStyle = vinheta.gr; ctx.fillRect(0, 0, vw, vh);
  }
  // árvores ficam na camada com profundidade (o aluno passa por trás delas)
  const spritesArvore = {};
  function spriteArvore(tipo) {
    if (spritesArvore[tipo]) return spritesArvore[tipo];
    const c = document.createElement('canvas'); c.width = Q * 2 * 2; c.height = Q * 2 * 2;
    const g = c.getContext('2d'); g.scale(2, 2);
    arvore(g, Q * .8, Q * 1.25, tipo === 't', tipo === 'a' ? .2 : tipo === 'o' ? .1 : .8, tipo === 'o' ? 2 : 1);
    return spritesArvore[tipo] = c;
  }
  function desenharArvore(a) { ctx.drawImage(spriteArvore(a.tipo), a.x * Q + Q / 2 - Q * .8, a.y * Q + Q / 2 - Q * 1.25, Q * 2, Q * 2); }
  const silhuetas = {};
  function silhueta(nome, im) {
    if (silhuetas[nome]) return silhuetas[nome];
    const c = document.createElement('canvas'); c.width = Math.max(1, im.width / 2 | 0); c.height = Math.max(1, im.height / 2 | 0);
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#062a14'; g.fillRect(0, 0, c.width, c.height);
    return silhuetas[nome] = c;
  }
  // Bonecos animados. Os desenhos são imagens paradas; o movimento vem de cortar a imagem
  // em corpo e pernas: cada perna sobe na sua vez, o corpo balança e respira.
  // e = {anda: fase do passo (0 parado), fase: atraso próprio, pulo: 0..1, criatura, feliz, aceno}
  function boneco(nome, x, y, alt, dir, e = {}) {
    const im = imagem(nome); if (!pronta(im)) return null;
    const iw = im.width, ih = im.height, h = alt * Q, w = iw / ih * h;
    const t = tempo + (e.fase || 0), anda = e.anda || 0;
    // altura do pulo (criatura feliz saltita; qualquer um pode dar um pulinho)
    let ar = 0, amassa = 0;
    if (e.pulo > 0) { const k = 1 - e.pulo; ar = Math.sin(k * Math.PI) * 14; amassa = k < .12 || k > .88 ? .12 : -.06; }
    if (e.criatura && e.feliz) { const k = (t * 1.6) % 1; ar = Math.max(ar, Math.sin(k * Math.PI) * 7); if (k < .1 || k > .92) amassa = .14; }
    const respira = Math.sin(t * 2.2) * .018, triste = e.criatura && !e.feliz;
    const sy = 1 + respira - amassa - (triste ? .04 + Math.sin(t * 1.1) * .03 : 0), sx = 1 - respira * .6 + amassa * .7;
    const balanço = anda ? Math.sin(anda) * .07 : triste ? Math.sin(t * .9) * .05 : Math.sin(t * 1.3) * .015;
    const bob = anda ? Math.abs(Math.cos(anda)) * 3 : 0;
    const px = x * Q, py = y * Q;
    // sombra de contato (fica menor quando o boneco está no ar)
    const enc = 1 - Math.min(.5, ar / 30);
    ctx.fillStyle = `rgba(0,30,10,${.24 * enc})`; ctx.beginPath(); ctx.ellipse(px + 3, py + 2, w * .38 * enc, 5 * enc, 0, 0, 7); ctx.fill();
    // sombra projetada pelo sol
    ctx.save(); ctx.translate(px + 2 + ar * .3, py + 2 + ar * .15); ctx.transform(1, 0, -.7, -.28, 0, 0); ctx.globalAlpha = .2 * enc;
    ctx.drawImage(silhueta(nome, im), -w / 2, -h * sy, w * sx, h * sy); ctx.restore();

    ctx.save();
    ctx.translate(px, py + 4 - ar - bob);
    ctx.rotate(balanço * (dir < 0 ? -1 : 1));
    if (dir < 0) ctx.scale(-1, 1);
    ctx.scale(sx, sy);
    const quadril = e.criatura ? 1 : .64; // onde começam as pernas na imagem
    if (anda && !e.criatura) {
      const hq = ih * quadril, hp = ih - hq, sobra = 2;
      const dh = h * (hp / ih);
      // corpo
      ctx.drawImage(im, 0, 0, iw, hq + sobra, -w / 2, -h, w, h - dh + sobra * h / ih);
      // pernas: a que está no ar fica mais curta e levanta o pé
      for (const [lado, sx0] of [[0, 0], [1, iw / 2]]) {
        const lev = Math.max(0, Math.sin(anda + lado * Math.PI));
        const enc2 = 1 - lev * .28, desl = Math.sin(anda + lado * Math.PI) * (e.passada ? 4.5 : 2.2);
        ctx.drawImage(im, sx0, hq, iw / 2, hp, -w / 2 + lado * w / 2 + desl, -dh, w / 2, dh * enc2);
      }
    } else {
      ctx.drawImage(im, -w / 2, -h, w, h);
    }
    // aceno: uma mãozinha balançando ao lado da cabeça
    if (e.aceno > 0) {
      ctx.translate(w * .42, -h * .6); ctx.rotate(Math.sin(t * 14) * .4);
      ctx.globalAlpha = Math.min(1, e.aceno * 3);
      ctx.font = `${Math.round(h * .3)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
      ctx.fillStyle = '#000'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('👋', 0, 0);
    }
    ctx.restore();
    // topo da cabeça, para o chapéu acompanhar o movimento
    return {x: px + Math.sin(balanço) * h * (dir < 0 ? -1 : 1) * .95, y: py + 4 - ar - bob - h * sy};
  }
  // poeirinha nos passos
  const poeira = [];
  function soltarPoeira(x, y) { poeira.push({x: x * Q + (Math.random() - .5) * 10, y: y * Q + 2, v: 0}); if (poeira.length > 30) poeira.shift(); }
  function desenharPoeira(dt) {
    for (let i = poeira.length - 1; i >= 0; i--) {
      const d = poeira[i]; d.v += dt;
      if (d.v > .6) { poeira.splice(i, 1); continue; }
      const k = d.v / .6;
      ctx.fillStyle = `rgba(235,225,200,${.55 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(d.x - k * 6, d.y - k * 6, 3 + k * 6, 2 + k * 3, 0, 0, 7); ctx.fill();
    }
  }
  // o aluno ou um colega online (com nome); v = {avatar, chapeu, amigo, cor}
  function desenharAvatar(p, v, nome_) {
    if (v.amigo && p.rastro.length) { const [ax, ay] = p.rastro[0]; emoji(ctx, v.amigo, ax * Q - p.dir * 4, ay * Q - 8 - Math.abs(Math.sin(tempo * 7)) * (p.andando ? 6 : 2), 20); }
    if (v.cor) { ctx.strokeStyle = v.cor; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x * Q, p.y * Q + 2, 15, 6, 0, 0, 7); ctx.stroke(); }
    const base = 's_' + (v.avatar || 'menino');
    // usa a pose da direção (se a imagem já carregou); de frente e de costas não espelha
    const pose = p.olhar === 'frente' ? base + '.png' : base + '_' + p.olhar + '.png';
    const nome = pronta(imagem(pose)) ? pose : base + '.png';
    const dir = p.olhar === 'lado' ? p.dir : 1;
    const topo = boneco(nome, p.x, p.y, 1.5, dir, {anda: p.andando ? p.passo : 0, pulo: p.pulo, passada: p.olhar === 'lado', aceno: p.aceno});
    if (v.chapeu && topo) emoji(ctx, v.chapeu, topo.x + (p.olhar === 'lado' ? p.dir * 2 : 0), topo.y - 3, 22);
    if (nome_) {
      ctx.font = 'bold 12px "Segoe UI",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lw = ctx.measureText(nome_).width + 12; ctx.fillStyle = 'rgba(0,70,140,.85)';
      ctx.beginPath(); ctx.roundRect(p.x * Q - lw / 2, p.y * Q + 9, lw, 17, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(nome_, p.x * Q, p.y * Q + 18);
    }
    if (p.sinal && p.sinal.ate > tempo) {
      const sy = p.y * Q - 1.5 * Q - 34 - Math.sin(tempo * 5) * 3;
      ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = '#00643c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x * Q, sy, 16, 0, 7); ctx.fill(); ctx.stroke(); emoji(ctx, p.sinal.ic, p.x * Q, sy + 1, 18);
    }
  }
  function falar(texto, x, y) {
    ctx.font = '13px "Segoe UI",sans-serif';
    const linhas = quebrar(texto, 200); const lh = 17, w = Math.max(...linhas.map(l => ctx.measureText(l).width)) + 20, h = linhas.length * lh + 14;
    const bx = Math.max(cam.x + 6, Math.min(x - w / 2, cam.x + vw / escala - w - 6)), byy = y - h;
    ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = '#00643c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(bx, byy, w, h, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 8); ctx.fill();
    ctx.fillStyle = '#1a3a2a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; linhas.forEach((l, i) => ctx.fillText(l, bx + 10, byy + 7 + i * lh));
  }
  function quebrar(t, max) { const ps = t.split(' '); const out = []; let l = ''; for (const p_ of ps) { const n = l ? l + ' ' + p_ : p_; if (ctx.measureText(n).width > max && l) { out.push(l); l = p_; } else l = n; } if (l) out.push(l); return out; }

  // ---------- laço ----------
  function quadro(ts) {
    if (!rodando) return;
    const dt = Math.min(.05, (ts - (ultimo || ts)) / 1000); ultimo = ts;
    atualizar(dt); desenhar(); requestAnimationFrame(quadro);
  }
  function iniciar() { if (rodando) return; rodando = true; ultimo = 0; medir(); centrar(true); requestAnimationFrame(quadro); }
  function parar() { rodando = false; teclas.clear(); cb.mudouPosicao && cb.mudouPosicao({w: mundo, x: p.x, y: p.y}); }

  // ---------- entrada ----------
  const TECLAS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'];
  window.addEventListener('keydown', e => {
    if (!rodando || e.target.tagName === 'INPUT') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (TECLAS.includes(k)) { teclas.add(k); e.preventDefault(); }
    if ((k === 'Enter' || k === ' ') && perto) { e.preventDefault(); cb.acao && cb.acao(perto.obj); }
    else if (k === ' ') { e.preventDefault(); pular(); } // espaço longe de tudo: pulinho
  });
  window.addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; teclas.delete(k); });
  window.addEventListener('blur', () => teclas.clear());
  window.addEventListener('resize', () => { if (rodando) { medir(); centrar(true); } });
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect();
    const wx = (e.clientX - r.left) / escala + cam.x, wy = (e.clientY - r.top) / escala + cam.y;
    const tx = Math.floor(wx / Q), ty = Math.floor(wy / Q);
    // tocou no próprio boneco: pulinho
    if (Math.abs(p.x * Q - wx) < 16 && wy < p.y * Q + 6 && wy > p.y * Q - 1.5 * Q) { pular(); return; }
    // tocou num colega: vai até ele
    for (const [k, o] of outros) if (Math.abs(o.x * Q - wx) < 18 && wy < o.y * Q + 26 && wy > o.y * Q - 1.5 * Q) { irAteColega(k); return; }
    // tocou numa pessoa ou criatura?
    for (const n of npcs) if (Math.abs(n.x * Q - wx) < 18 && wy < n.y * Q + 6 && wy > n.y * Q - (n.tipo === 'criatura' || n.criatura ? .95 : 1.55) * Q - (n.tipo === 'guia' ? 28 : 0)) { conversar(n); return; }
    // tocou num prédio (ou no nome dele)?
    for (const o of mapa.objs) {
      const x0 = o.x * Q - 10, x1 = (o.x + o.w) * Q + 10, y0 = o.y * Q - 60, y1 = (o.y + o.h + 1) * Q;
      if (wx >= x0 && wx <= x1 && wy >= y0 && wy <= y1) {
        if (perto && perto.obj === o) { cb.acao && cb.acao(o); return; }
        irAoObjeto(o); return;
      }
    }
    if (tx >= 0 && ty >= 0 && tx < W && ty < H && mapa.livre(tx, ty)) irPara(tx, ty);
  });
  function conversar(n) {
    if (n.tipo === 'guia') { n.pulo = 1; balao = null; cb.explicar && cb.explicar(n.obj); return; }
    let texto;
    if (n.tipo === 'criatura') texto = n.feliz ? `🙂 Eu sou verdadeira: “${n.frase}”` : `🙁 Eu sou falsa: “${n.frase}”`;
    else texto = cb.fala ? cb.fala(n.nome) : 'Olá!';
    balao = {n, texto, ate: tempo + 5};
    n.pulo = 1; if (n.tipo === 'pessoa') n.aceno = 1.2;
  }
  return {
    carregar, iniciar, parar, irAoObjeto, irAteColega,
    gesto(g) { eu.pulo = p.pulo; gesticular(eu, g); p.pulo = eu.pulo; },
    gestoDe(k, g) { const o = outros.get(k); if (o) gesticular(o, g); },
    segurar(k, sim) { if (sim) teclas.add(k); else teclas.delete(k); },
    get mundo() { return mundo; }, get mapa() { return mapa; }, get pos() { return {w: mundo, x: p.x, y: p.y}; },
    marcar(o) { marcador = o; }, conversar, medir: () => { medir(); centrar(true); },
  };
}
