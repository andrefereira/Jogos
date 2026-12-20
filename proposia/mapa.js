// Cenário onde o aluno anda: desenha o mundo num <canvas>, move o personagem e avisa quando ele chega a uma porta.
import {montar, rota, T, W, H} from './js/mapas.js';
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
  // 6) morros e árvores, de cima para baixo (os de baixo ficam na frente)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = m.g[y][x], cx = x * Q + Q / 2, cy = y * Q + Q / 2;
    if (k === T.MORRO) {
      const v = m.variacao[y][x];
      g.fillStyle = 'rgba(0,60,30,.25)'; g.beginPath(); g.ellipse(cx, cy + Q * .35, Q * .8, Q * .3, 0, 0, 7); g.fill();
      g.fillStyle = v < .5 ? '#2f7a48' : '#3d8a52'; g.beginPath(); g.ellipse(cx, cy, Q * .82, Q * .7, 0, Math.PI, 0); g.lineTo(cx + Q * .82, cy + Q * .3); g.lineTo(cx - Q * .82, cy + Q * .3); g.fill();
      g.fillStyle = 'rgba(255,255,220,.22)'; g.beginPath(); g.ellipse(cx - Q * .25, cy - Q * .2, Q * .3, Q * .25, -.5, 0, 7); g.fill();
    }
    if (k === T.PEDRA) {
      g.fillStyle = '#8c8577'; g.beginPath(); g.ellipse(cx, cy + 4, Q * .45, Q * .35, 0, 0, 7); g.fill();
      g.fillStyle = '#b9b1a1'; g.beginPath(); g.ellipse(cx - 4, cy, Q * .25, Q * .18, 0, 0, 7); g.fill();
    }
    if (k === T.ARVORE) arvore(g, cx, cy, vizinhoDe(m, x, y, T.VALE) || m.g[y][x] === T.VALE, m.variacao[y][x], m.w);
  }
  // 7) moldura de folhas, como no mapa da apostila
  g.strokeStyle = '#00643c'; g.lineWidth = 6; g.strokeRect(3, 3, W * Q - 6, H * Q - 6);
  return c;
}
function vizinhoDe(m, x, y, k) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W && m.g[yy][xx] === k) return true; } return false; }
function arvore(g, cx, cy, triste, v, w) {
  g.fillStyle = 'rgba(0,40,20,.25)'; g.beginPath(); g.ellipse(cx, cy + Q * .38, Q * .42, Q * .14, 0, 0, 7); g.fill();
  g.fillStyle = '#6b4a2a'; g.fillRect(cx - 3, cy + 2, 6, Q * .36);
  if (triste) {
    g.strokeStyle = '#4a4440'; g.lineWidth = 3; g.beginPath();
    g.moveTo(cx, cy + 6); g.lineTo(cx, cy - Q * .45); g.moveTo(cx, cy - 4); g.lineTo(cx - 10, cy - 14); g.moveTo(cx, cy - 10); g.lineTo(cx + 11, cy - 20); g.stroke();
    return;
  }
  const verde = w === 2 && v < .4 ? ['#c99a2e', '#e0b84a'] : v < .5 ? ['#2f7a48', '#4f9a5c'] : ['#3b8a4a', '#62a866'];
  g.fillStyle = verde[0]; g.beginPath(); g.arc(cx, cy - 6, Q * .38, 0, 7); g.fill();
  g.fillStyle = verde[1]; g.beginPath(); g.arc(cx - 5, cy - 11, Q * .22, 0, 7); g.fill();
}

// ---------- prédios ----------
function telhado(g, x, y, w, h, cor) { g.fillStyle = cor; g.beginPath(); g.moveTo(x - 6, y + h); g.lineTo(x + w / 2, y); g.lineTo(x + w + 6, y + h); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.stroke(); }
function porta(g, cx, by, cor = '#7a4f28') { g.fillStyle = cor; g.beginPath(); g.moveTo(cx - 8, by); g.lineTo(cx - 8, by - 18); g.arc(cx, by - 18, 8, Math.PI, 0); g.lineTo(cx + 8, by); g.fill(); }
function janela(g, x, y) { g.fillStyle = '#cfe6f5'; g.fillRect(x, y, 11, 11); g.strokeStyle = '#7a4f28'; g.lineWidth = 2; g.strokeRect(x, y, 11, 11); g.beginPath(); g.moveTo(x + 5.5, y); g.lineTo(x + 5.5, y + 11); g.stroke(); }
function sombra(g, x, y, w) { g.fillStyle = 'rgba(0,30,10,.22)'; g.beginPath(); g.ellipse(x + w / 2, y, w / 2 + 6, 8, 0, 0, 7); g.fill(); }
function emoji(g, txt, x, y, tam) { g.font = `${tam}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#00468c'; g.fillText(txt, x, y); }

function desenharObjeto(g, o, tempo, info) {
  const x = o.x * Q, y = o.y * Q, w = o.w * Q, h = o.h * Q, cx = x + w / 2, by = y + h;
  const fechado = info && info.trancado;
  g.save();
  if (fechado) g.globalAlpha = 0.82;
  switch (o.estilo) {
    case 'casa': case 'escola': {
      sombra(g, x, by, w);
      const wall = o.estilo === 'escola' ? '#f5efe0' : (o.cor || '#f5e6c8');
      g.fillStyle = wall; g.fillRect(x + 2, y + h * .35, w - 4, h * .65);
      g.strokeStyle = 'rgba(80,50,20,.45)'; g.lineWidth = 2; g.strokeRect(x + 2, y + h * .35, w - 4, h * .65);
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
      g.fillStyle = '#b5824a'; g.fillRect(x + 4, y + 10, w - 8, h - 10); g.fillStyle = '#8a5a2b'; g.fillRect(x, y + 2, w, 12);
      g.fillStyle = '#f5efe0'; g.fillRect(x + 10, y + 22, w - 20, 18);
      g.fillStyle = '#00643c'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('IMIGRAÇÃO', cx, y + 9);
      g.fillStyle = '#961e1e'; g.fillRect(x + w, by - 14, 30, 5); g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) g.fillRect(x + w + 4 + i * 10, by - 14, 5, 5);
      break;
    }
    case 'espelho': {
      if (o.grande) {
        sombra(g, x, by, w);
        g.fillStyle = '#e8dcc0'; g.fillRect(x + 2, y + h * .3, w - 4, h * .7); telhado(g, x, y - h * .2, w, h * .5, '#00468c'); porta(g, cx, by);
        espelhoDesenho(g, x + 14, y + h * .4, 16, h * .5, tempo); espelhoDesenho(g, x + w - 30, y + h * .4, 16, h * .5, tempo);
      } else {
        sombra(g, x - Q * .2, by, w + Q * .4);
        espelhoDesenho(g, cx - 14, y - 16, 28, h + 4, tempo);
      }
      break;
    }
    case 'barraca': {
      sombra(g, x, by, w);
      g.fillStyle = '#c49a5c'; g.fillRect(x + 6, y + h * .5, w - 12, h * .5);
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
      g.fillStyle = '#f5efe0'; g.fillRect(x + 4, y + h * .3, w - 8, h * .7);
      g.fillStyle = '#e0d4b4'; for (let i = 0; i < 5; i++) g.fillRect(x + 10 + i * (w - 28) / 4, y + h * .32, 7, h * .66);
      telhado(g, x, y - h * .15, w, h * .45, '#00468c');
      porta(g, cx, by, '#00468c');
      emoji(g, '🪞', cx, y + h * .12, 16);
      break;
    }
    case 'palacio': {
      sombra(g, x, by, w);
      g.fillStyle = '#f2e7cf'; g.fillRect(x + 8, y + h * .25, w - 16, h * .75);
      for (const tx of [x, x + w - 22]) { g.fillStyle = '#e8dcc0'; g.fillRect(tx, y + h * .05, 22, h * .95); g.fillStyle = '#00468c'; g.beginPath(); g.moveTo(tx - 3, y + h * .05); g.lineTo(tx + 11, y - h * .25); g.lineTo(tx + 25, y + h * .05); g.fill(); g.fillStyle = '#b48200'; g.fillRect(tx + 10, y - h * .25 - 14, 2, 14); g.fillStyle = '#f5d33b'; g.fillRect(tx + 12, y - h * .25 - 14, 12, 8); }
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
      sombra(g, x, by, w);
      g.fillStyle = '#e8dcc0'; g.fillRect(x + 6, y - h * .2, w - 12, h * 1.2);
      g.strokeStyle = 'rgba(80,50,20,.35)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + 6, y + i * h / 5); g.lineTo(x + w - 6, y + i * h / 5); g.stroke(); }
      g.fillStyle = '#00643c'; g.beginPath(); g.moveTo(x, y - h * .2); g.lineTo(cx, y - h * .7); g.lineTo(x + w, y - h * .2); g.fill();
      porta(g, cx, by); janela(g, cx - 5, y + h * .1);
      break;
    }
    case 'rua': {
      const n = 3, cw = w / n;
      for (let i = 0; i < n; i++) {
        const hx = x + i * cw; sombra(g, hx, by, cw - 4);
        g.fillStyle = ['#f5e6c8', '#e6eef6', '#f3dcc8'][i]; g.fillRect(hx + 4, y + h * .35, cw - 8, h * .65);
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
      g.fillStyle = '#b5824a'; g.fillRect(x + 2, y + h * .2, w - 4, h * .8);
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
  const p = {x: 0, y: 0, dir: 1, andando: false, passo: 0}; // posição em quadradinhos (centro dos pés)
  let rotaAtual = null, alvo = null, teclas = new Set(), rodando = false, ultimo = 0, tempo = 0, cam = {x: 0, y: 0};
  let npcs = [], balao = null, perto = null, marcador = null, salvoEm = 0;
  const companheiroRastro = [];

  function carregar(w, pos) {
    mundo = w; mapa = montar(w); terreno = desenharTerreno(mapa);
    const [sx, sy] = pos && mapa.livre(Math.floor(pos.x), Math.floor(pos.y)) ? [pos.x, pos.y] : [mapa.chegada[0] + .5, mapa.chegada[1] + .5];
    p.x = sx; p.y = sy; rotaAtual = null; alvo = null; balao = null; companheiroRastro.length = 0;
    criarGente(); centrar(true); perto = null; cb.perto && cb.perto(null); atualizarPerto();
  }
  function criarGente() {
    npcs = [];
    const r = makRng();
    for (const [k, x, y] of mapa.gente) npcs.push({tipo: 'pessoa', img: 's_' + k + '.png', nome: k, x: x + .5, y: y + .5, casa: [x + .5, y + .5], fala: null, t: r() * 5});
    const fatos = FATOS.slice();
    const add = (feliz, area) => {
      const pool = fatos.filter(f => f[1] === feliz); const f = pool[Math.floor(r() * pool.length)];
      let x, y, n = 0;
      do { x = area[0] + Math.floor((r() * 2 - 1) * area[2]); y = area[1] + Math.floor((r() * 2 - 1) * area[3]); n++; } while (!mapa.livre(x, y) && n < 50);
      if (mapa.livre(x, y)) npcs.push({tipo: 'criatura', feliz, img: feliz ? 's_criatura_feliz.png' : 's_criatura_triste.png', frase: f[0], x: x + .5, y: y + .5, casa: [x + .5, y + .5], t: r() * 5});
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
  }
  function irPara(tx, ty, objeto) {
    const de = [Math.floor(p.x), Math.floor(p.y)];
    const r = rota(mapa, de, [tx, ty]);
    if (!r) return false;
    rotaAtual = r.slice(1).map(([x, y]) => [x + .5, y + .5]); alvo = objeto || null; return true;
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
      else { const v = Math.min(1, 4.2 * dt / d); p.x += ex * v; p.y += ey * v; if (Math.abs(ex) > .05) p.dir = ex > 0 ? 1 : -1; }
      p.andando = true;
    } else p.andando = false;
    if (p.andando) { p.passo += dt * 10; companheiroRastro.push([p.x, p.y]); if (companheiroRastro.length > 22) companheiroRastro.shift(); }
    // gente passeando perto de casa
    for (const n of npcs) {
      n.t -= dt;
      if (n.t <= 0) { n.t = 2 + Math.random() * 4; const a = Math.random() * 7; n.vx = Math.cos(a) * .6; n.vy = Math.sin(a) * .6; if (Math.random() < .4) { n.vx = 0; n.vy = 0; } }
      if (n.vx || n.vy) {
        const nx = n.x + n.vx * dt, ny = n.y + n.vy * dt;
        if (livreEm(nx, ny) && Math.hypot(nx - n.casa[0], ny - n.casa[1]) < 2.5 && Math.hypot(nx - p.x, ny - p.y) > .6) { n.x = nx; n.y = ny; if (n.vx) n.dir = n.vx > 0 ? 1 : -1; } else { n.vx = 0; n.vy = 0; }
      }
    }
    if (balao && (balao.ate < tempo)) balao = null;
    atualizarPerto();
    centrar(false);
    if (p.andando && tempo - salvoEm > 1.5) { salvoEm = tempo; cb.mudouPosicao && cb.mudouPosicao({w: mundo, x: p.x, y: p.y}); }
  }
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
    for (const n of npcs) itens.push({y: n.y, f: () => boneco(n.img, n.x, n.y, n.tipo === 'criatura' ? .95 : 1.55, n.dir || 1, (n.vx || n.vy) ? tempo * 8 : 0)});
    itens.push({y: p.y, f: () => desenharJogador()});
    itens.sort((a, b) => a.y - b.y).forEach(i => i.f());
    // marcador da missão do dia
    if (marcador) { const o = marcador; const cx = (o.x + o.w / 2) * Q, ty = o.y * Q - 64 + Math.sin(tempo * 4) * 5; ctx.fillStyle = '#ffd700'; ctx.strokeStyle = '#961e1e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 10, ty); ctx.lineTo(cx + 10, ty); ctx.lineTo(cx, ty + 14); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    // rota tracejada
    if (rotaAtual && rotaAtual.length) {
      ctx.strokeStyle = 'rgba(255,215,0,.8)'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(p.x * Q, p.y * Q);
      for (const [x, y] of rotaAtual) ctx.lineTo(x * Q, y * Q); ctx.stroke(); ctx.setLineDash([]);
    }
    // nomes dos lugares (por cima de tudo)
    for (const o of mapa.objs) { const info = cb.info(o); etiqueta(ctx, info.nome, (o.x + o.w / 2) * Q, o.y * Q - (o.estilo === 'placa' ? 40 : o.estilo === 'portal' ? 30 : 22) - (['palacio', 'salao', 'torre', 'galpao'].includes(o.estilo) ? 26 : 0), {...info, destaque: marcador === o}); }
    // balão de fala
    if (balao) falar(balao.texto, balao.n.x * Q, balao.n.y * Q - (balao.n.tipo === 'criatura' ? 42 : 66));
  }
  function boneco(nome, x, y, alt, dir, anda) {
    const im = imagem(nome); if (!pronta(im)) return;
    const h = alt * Q, w = im.width / im.height * h, bob = anda ? Math.abs(Math.sin(anda)) * 3 : 0;
    ctx.fillStyle = 'rgba(0,30,10,.25)'; ctx.beginPath(); ctx.ellipse(x * Q, y * Q + 2, w * .35, 5, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x * Q, y * Q - bob); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h + 4, w, h); ctx.restore();
  }
  function desenharJogador() {
    const v = cb.visual();
    if (v.amigo && companheiroRastro.length) { const [ax, ay] = companheiroRastro[0]; emoji(ctx, v.amigo, ax * Q - p.dir * 4, ay * Q - 8 + Math.sin(tempo * 6) * 2, 20); }
    if (v.cor) { ctx.strokeStyle = v.cor; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x * Q, p.y * Q + 2, 15, 6, 0, 0, 7); ctx.stroke(); }
    boneco('s_' + (v.avatar || 'menino') + '.png', p.x, p.y, 1.5, p.dir, p.andando ? p.passo : 0);
    if (v.chapeu) emoji(ctx, v.chapeu, p.x * Q + p.dir * 2, p.y * Q - Q * 1.5 + 2 - (p.andando ? Math.abs(Math.sin(p.passo)) * 3 : 0), 22);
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
  });
  window.addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; teclas.delete(k); });
  window.addEventListener('blur', () => teclas.clear());
  window.addEventListener('resize', () => { if (rodando) { medir(); centrar(true); } });
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect();
    const wx = (e.clientX - r.left) / escala + cam.x, wy = (e.clientY - r.top) / escala + cam.y;
    const tx = Math.floor(wx / Q), ty = Math.floor(wy / Q);
    // tocou numa pessoa ou criatura?
    for (const n of npcs) if (Math.abs(n.x * Q - wx) < 18 && wy < n.y * Q + 6 && wy > n.y * Q - (n.tipo === 'criatura' ? .95 : 1.55) * Q) { conversar(n); return; }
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
    let texto;
    if (n.tipo === 'criatura') texto = n.feliz ? `🙂 Eu sou verdadeira: “${n.frase}”` : `🙁 Eu sou falsa: “${n.frase}”`;
    else texto = cb.fala ? cb.fala(n.nome) : 'Olá!';
    balao = {n, texto, ate: tempo + 5};
  }
  return {
    carregar, iniciar, parar, irAoObjeto,
    segurar(k, sim) { if (sim) teclas.add(k); else teclas.delete(k); },
    get mundo() { return mundo; }, get mapa() { return mapa; }, get pos() { return {w: mundo, x: p.x, y: p.y}; },
    marcar(o) { marcador = o; }, conversar, medir: () => { medir(); centrar(true); },
  };
}
