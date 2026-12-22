// Sala de encontro de uma turma: repassa entre os colegas onde cada um está no mapa e os gestos que fazem.
// Nada disso vai para o banco. A sala dorme quando ninguém se mexe (WebSocket Hibernation), por isso cabe no
// plano gratuito: não use setTimeout/setInterval aqui, porque eles impedem a sala de dormir.
import {DurableObject} from 'cloudflare:workers';

export const GESTOS = ['acenar', 'festa', 'legal', 'pular'];
const VALIDADE = 30000;   // tempo para usar um ingresso
const SEM_SINAL = 90000;  // o jogo manda "ping" a cada 30 s; quem some por mais tempo que isto já saiu
const POR_SEGUNDO = 20;   // mensagens aceitas de cada aluno (o jogo manda no máximo 4 posições por segundo)
const INGRESSO = 'ingresso:';

const item = v => typeof v === 'string' && /^[a-z-]{1,20}$/.test(v) ? v : null;
const posicao = m => Number.isFinite(m.x) && Number.isFinite(m.y) && m.x >= 0 && m.x <= 200 && m.y >= 0 && m.y <= 200;

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ritmo = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  // O navegador não manda o cabeçalho Authorization em um WebSocket. Então o aluno se identifica antes, em
  // POST /sala, e recebe um ingresso que vale uma vez só: o código dele nunca aparece no endereço.
  async convidar(id, nome) {
    const agora = Date.now(), velhos = [];
    for (const [k, v] of await this.ctx.storage.list({prefix: INGRESSO})) if (v.ate < agora) velhos.push(k);
    if (velhos.length) await this.ctx.storage.delete(velhos);
    const ingresso = crypto.randomUUID();
    await this.ctx.storage.put(INGRESSO + ingresso, {id, nome, ate: agora + VALIDADE});
    return ingresso;
  }

  async fetch(req) {
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response(null, {status: 426});
    const chave = INGRESSO + new URL(req.url).searchParams.get('ingresso');
    const quem = await this.ctx.storage.get(chave);
    if (quem) await this.ctx.storage.delete(chave);
    if (!quem || quem.ate < Date.now()) return new Response(null, {status: 403});
    // cada aluno aparece uma vez só: a conexão nova substitui a antiga
    for (const ws of this.presentes()) if (ws.deserializeAttachment().id === quem.id || this.sumiu(ws)) this.despedir(ws, 4000, 'outra conexão');
    const [cliente, ws] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws);
    // k identifica a conexão para os colegas; o id da conta não sai do servidor
    ws.serializeAttachment({k: crypto.randomUUID().slice(0, 8), id: quem.id, nome: quem.nome, w: null, entrou: Date.now()});
    return new Response(null, {status: 101, webSocket: cliente});
  }

  webSocketMessage(ws, texto) {
    const a = ws.deserializeAttachment();
    if (!a || a.fora) return;
    if (this.demais(a.k) || typeof texto !== 'string' || texto.length > 500) { this.despedir(ws, 4008, 'mensagens demais'); return; }
    let m; try { m = JSON.parse(texto); } catch { return; }
    if (m === null || typeof m !== 'object') return;
    if (m.t === 'mundo') { // entrou em um mundo (1 a 4) ou saiu do mapa para uma missão, a escola ou a loja (0)
      if (![0, 1, 2, 3, 4].includes(m.w) || !posicao(m)) return;
      const v = m.v ?? {}, lista = m.w || a.w === null; // quem chega a um mundo precisa das posições de agora
      Object.assign(a, {w: m.w, x: m.x, y: m.y, v: {avatar: item(v.avatar), chapeu: item(v.chapeu), amigo: item(v.amigo), cor: item(v.cor)}});
      ws.serializeAttachment(a);
      if (lista) ws.send(JSON.stringify({t: 'todos', l: this.presentes().filter(o => o !== ws).map(o => o.deserializeAttachment()).filter(o => o.w !== null).map(publico)}));
      this.avisar(ws, {t: 'chegou', ...publico(a)});
    } else if (!a.w) { // fora do mapa não há o que mover
    } else if (m.t === 'anda') {
      if (!posicao(m)) return;
      a.x = m.x; a.y = m.y; ws.serializeAttachment(a);
      this.avisar(ws, {t: 'anda', k: a.k, x: a.x, y: a.y}, a.w);
    } else if (m.t === 'gesto' && GESTOS.includes(m.g)) this.avisar(ws, {t: 'gesto', k: a.k, g: m.g}, a.w);
  }
  webSocketClose(ws) { this.despedir(ws, 1000, ''); }
  webSocketError(ws) { this.despedir(ws, 1011, ''); }

  // tira um aluno da sala na hora (saiu da turma, foi tirado pelo professor ou trocou de código); sem id, tira todos
  tirar(id) {
    for (const ws of this.presentes()) if (!id || ws.deserializeAttachment().id === id) this.despedir(ws, 4001, 'fora da turma');
  }

  // ---------- ajudantes ----------
  presentes() { return this.ctx.getWebSockets().filter(ws => { const a = ws.deserializeAttachment(); return a && !a.fora; }); }
  sumiu(ws) { return Date.now() - (this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? ws.deserializeAttachment().entrou) > SEM_SINAL; }
  despedir(ws, codigo, motivo) {
    const a = ws.deserializeAttachment();
    if (a && !a.fora) {
      ws.serializeAttachment({...a, fora: true}); this.ritmo.delete(a.k);
      if (a.w !== null) this.avisar(ws, {t: 'saiu', k: a.k});
    }
    try { ws.close(codigo, motivo); } catch {} // já estava fechada
  }
  // manda para os colegas; com mundo, só para quem está nele
  avisar(de, dados, mundo) {
    const texto = JSON.stringify(dados);
    for (const ws of this.presentes()) {
      const w = ws.deserializeAttachment().w;
      if (ws === de || w === null || (mundo && w !== mundo)) continue;
      try { ws.send(texto); } catch {} // caiu agora; o webSocketClose dela avisa os outros
    }
  }
  demais(k) {
    const s = Math.floor(Date.now() / 1000), r = this.ritmo.get(k);
    if (!r || r.s !== s) { this.ritmo.set(k, {s, n: 1}); return false; }
    return ++r.n > POR_SEGUNDO;
  }
}
const publico = ({k, nome, w, x, y, v}) => ({k, nome, w, x, y, v});
