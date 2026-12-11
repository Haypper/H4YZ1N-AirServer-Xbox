// ==UserScript==
// @name         H4YZ1N AirServer Xbox — Receptor
// @namespace    H4YZ1N
// @version      2.1.0
// @description  Receptor no Edge do Xbox One S: cada aba aberta conecta no iPhone 14 e recebe comandos. Controla TODAS as abas abertas, não só a atual. Via PeerJS, sem servidor próprio.
// @author       H4YZ1N
// @match        *://*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  'use strict';
  var IPHONE_ID = 'h4yz1n-iphone-14';
  var PEERJS = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  var TAB_ID = 'tab-' + Math.random().toString(36).slice(2, 8);

  function loadPeer(cb) {
    if (window.Peer) return cb();
    var s = document.createElement('script');
    s.src = PEERJS;
    s.onload = cb;
    s.onerror = function () { setStatus('não carregou o PeerJS. Confere a internet do Xbox.'); };
    document.head.appendChild(s);
  }
  function el(tag, text, style) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (style) e.style.cssText = style;
    return e;
  }
  var box = el('div', '', 'position:fixed;left:12px;top:12px;z-index:999999;background:rgba(10,14,10,.92);color:#eafff3;border:1px solid #00ff8c;border-radius:10px;padding:8px 10px;font:12px system-ui;max-width:340px');
  box.innerHTML = '<b style="color:#00ff8c">📡 H4YZ1N AIRSERVER XBOX v2.1</b><br><span id="h4-air-status">ligando… aba: ' + TAB_ID + '</span><br><span style="opacity:.7">' + location.href + '</span><br><button id="h4-reconnect" style="margin-top:6px;background:#00ff8c;color:#000;border:0;border-radius:8px;padding:6px 10px;cursor:pointer">🔄 Reconectar</button>';
  function setStatus(t) { var s = box.querySelector('#h4-air-status'); if (s) s.textContent = t; }
  if (document.body) document.body.appendChild(box);
  box.querySelector('#h4-reconnect').onclick = reconnect;

  function info() { return { tab: TAB_ID, url: location.href, title: document.title }; }
  function run(cmd) {
    try {
      if (!cmd || !cmd.type) return;
      // comando pra outra aba: ignora
      if (cmd.target && cmd.target !== 'all' && cmd.target !== TAB_ID) return;
      if (cmd.type === 'navigate' && cmd.url) location.href = cmd.url;
      if (cmd.type === 'reload') location.reload();
      if (cmd.type === 'back') history.back();
      if (cmd.type === 'forward') history.forward();
      if (cmd.type === 'scroll') window.scrollBy(0, cmd.dy || 300);
      if (cmd.type === 'scrollTop') window.scrollTo(0, 0);
      if (cmd.type === 'click' && cmd.selector) { var t = document.querySelector(cmd.selector); if (t) t.click(); }
      if (cmd.type === 'key' && cmd.key) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: cmd.key, bubbles: true }));
        document.dispatchEvent(new KeyboardEvent('keyup', { key: cmd.key, bubbles: true }));
      }
      if (cmd.type === 'open' && cmd.url) window.open(cmd.url, '_blank');
      if (cmd.type === 'close') window.close();
      setStatus('último comando: ' + cmd.type + ' • ' + new Date().toLocaleTimeString());
    } catch (e) { setStatus('erro no comando: ' + e.message); }
  }

  var conn = null;
  var peerRef = null;
  function reconnect() {
    setStatus('reconectando no iPhone…');
    try { if (conn) conn.close(); } catch (e) {}
    if (peerRef) connect(peerRef);
  }
  function connect(peer) {
    peerRef = peer;
    conn = peer.connect(IPHONE_ID, { reliable: true });
    conn.on('open', function () {
      setStatus('conectado ao iPhone • aba: ' + TAB_ID);
      conn.send({ type: 'hello', tab: TAB_ID, url: location.href, title: document.title });
    });
    conn.on('data', run);
    conn.on('close', function () { setStatus('iPhone desconectou. Tentando de novo em 5s…'); setTimeout(function () { connect(peer); }, 5000); });
    conn.on('error', function () { setStatus('sem iPhone online. Abre o controle no iPhone e tenta de novo.'); setTimeout(function () { connect(peer); }, 5000); });
  }
  loadPeer(function () {
    var peer = new Peer();
    peer.on('open', function () { connect(peer); });
    peer.on('error', function (e) { setStatus('erro PeerJS: ' + (e && e.type ? e.type : e)); });
    window.H4YZ1N_AIRSERVER = { peer: peer, tab: TAB_ID, iphone: IPHONE_ID, run: run, info: info };
  });
})();
