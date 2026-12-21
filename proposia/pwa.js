// Proposia como aplicativo (PWA): registra o service worker, oferece instalação e avisa de versão nova.
const $ = id => document.getElementById(id);
const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      const avisar = sw => {
        $('aviso-atualizar').hidden = false;
        $('btn-atualizar').onclick = () => { $('aviso-atualizar').hidden = true; sw.postMessage('atualizar'); };
      };
      if (reg.waiting && navigator.serviceWorker.controller) avisar(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const novo = reg.installing;
        novo && novo.addEventListener('statechange', () => {
          if (novo.state === 'installed' && navigator.serviceWorker.controller) avisar(novo);
        });
      });
      // só recarrega quando o aluno pediu para atualizar (na primeira instalação não há o que recarregar)
      let recarregou = !navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!recarregou) { recarregou = true; location.reload(); } });
    } catch (e) { /* sem service worker o jogo continua funcionando online */ }
  });
}

// instalação: Chrome/Edge/Android mostram o botão; no iPhone damos a dica do menu Compartilhar
let pedido = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); pedido = e;
  $('instalar-box').hidden = false; $('btn-instalar').hidden = false;
});
$('btn-instalar').addEventListener('click', async () => {
  if (!pedido) return;
  pedido.prompt(); await pedido.userChoice; pedido = null;
  $('instalar-box').hidden = true;
});
window.addEventListener('appinstalled', () => { $('instalar-box').hidden = true; });
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (ios && !instalado) { $('instalar-box').hidden = false; $('dica-ios').hidden = false; }
