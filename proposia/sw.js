// Service worker do Proposia: guarda o jogo no aparelho para funcionar sem internet.
// A lista e a versão abaixo são geradas por ferramentas/gerar_sw.py (não editar à mão).
const VERSAO = '44318bb3a8';
const ARQUIVOS = [
  "./",
  "app.js",
  "index.html",
  "manifest.webmanifest",
  "mapa.js",
  "musica.js",
  "phone.png",
  "professor.html",
  "professor.js",
  "pwa.js",
  "style.css",
  "img/c_aparencia.jpg",
  "img/c_colina.jpg",
  "img/c_espelho.jpg",
  "img/c_espelho2.jpg",
  "img/c_imigracao.jpg",
  "img/c_mapa.jpg",
  "img/c_pontes.jpg",
  "img/c_portao.jpg",
  "img/c_praia.jpg",
  "img/c_rio.jpg",
  "img/i_adic.png",
  "img/i_conj.png",
  "img/i_dc.png",
  "img/i_e.png",
  "img/i_mp.png",
  "img/i_mt.png",
  "img/i_neg.png",
  "img/i_ou.png",
  "img/i_ponte.png",
  "img/i_sd.png",
  "img/i_se.png",
  "img/i_sh.png",
  "img/i_simp.png",
  "img/i_sse.png",
  "img/r_aparencia.jpg",
  "img/r_generale.jpg",
  "img/r_governador.jpg",
  "img/r_inferencio.jpg",
  "img/r_senhorou.jpg",
  "img/r_senhorx.jpg",
  "img/s_aparencia.png",
  "img/s_criatura_feliz.png",
  "img/s_criatura_triste.png",
  "img/s_generale.png",
  "img/s_governador.png",
  "img/s_inferencio.png",
  "img/s_menina.png",
  "img/s_menina_costas.png",
  "img/s_menina_lado.png",
  "img/s_menino.png",
  "img/s_menino_costas.png",
  "img/s_menino_lado.png",
  "img/s_mestradanca.png",
  "img/s_senhorou.png",
  "img/s_senhorx.png",
  "img/app/apple-touch-icon.png",
  "img/app/favicon.png",
  "img/app/icone-192.png",
  "img/app/icone-512.png",
  "img/app/icone-mascara-192.png",
  "img/app/icone-mascara-512.png",
  "js/bank.js",
  "js/content.js",
  "js/encontro.js",
  "js/engine.js",
  "js/escola.js",
  "js/explicacoes.js",
  "js/gen_args.js",
  "js/gen_basic.js",
  "js/gen_conn.js",
  "js/gen_proofs.js",
  "js/gen_rules.js",
  "js/gen_tables.js",
  "js/jornadas.js",
  "js/logic.js",
  "js/mapas.js",
  "js/nuvem.js",
  "js/nuvem_config.js",
  "js/qh.js",
  "js/rng.js",
  "js/rules.js",
  "js/skills.js",
  "musica/satie-gymnopedie-1.mp3",
  "musica/vivaldi-primavera-1.mp3"
];
const CACHE = 'proposia-' + VERSAO;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, {cache: 'reload'})))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomes => Promise.all(nomes.filter(n => n.startsWith('proposia-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// a página pede para trocar pela versão nova quando o aluno toca em "Atualizar"
self.addEventListener('message', e => { if (e.data === 'atualizar') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(responder(req));
});

async function responder(req) {
  const cache = await caches.open(CACHE);
  const url = new URL(req.url);
  url.search = '';
  const guardado = await cache.match(url.href, {ignoreVary: true}) || (req.mode === 'navigate' && await cache.match('./'));
  if (guardado) {
    const faixa = req.headers.get('range');
    return faixa ? pedaco(guardado, faixa) : guardado;
  }
  try {
    const resp = await fetch(req);
    // lições fora do jogo (../licaoN.html) e outros arquivos ficam guardados depois da primeira visita
    if (resp.ok && resp.status === 200 && !req.headers.get('range')) cache.put(url.href, resp.clone());
    return resp;
  } catch (err) {
    return new Response('Sem internet e este arquivo ainda não foi guardado no aparelho.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
  }
}

// o navegador pede músicas em pedaços (Range); servimos o pedaço a partir do arquivo guardado
async function pedaco(resp, faixa) {
  const dados = await resp.arrayBuffer();
  const [, ini, fim] = /bytes=(\d*)-(\d*)/.exec(faixa) || [];
  const a = ini ? Number(ini) : 0, b = fim ? Math.min(Number(fim), dados.byteLength - 1) : dados.byteLength - 1;
  return new Response(dados.slice(a, b + 1), {
    status: 206,
    headers: {
      'Content-Type': resp.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${a}-${b}/${dados.byteLength}`,
      'Content-Length': String(b - a + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
