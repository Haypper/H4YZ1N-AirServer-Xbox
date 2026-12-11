// ==UserScript==
// @name         H4YZ1N AirServer Xbox — Receptor
// @namespace    H4YZ1N
// @version      1.0.0
// @description  Receptor no Edge do Xbox One S: recebe comandos do iPhone 14 e controla o Edge do Xbox (navegar, clicar, rolar, voltar, recarregar). Tipo AirServer, via PeerJS, sem servidor próprio.
// @author       H4YZ1N
// @match        *://*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  'use strict';
  var PEER_ID = 'h4yz1n-xbox-ones';
  var PEERJS = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';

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
  var box = el('div', '', 'position:fixed;left:12px;top:12px;z-index:999999;background:rgba(10,14,10,.92);color:#eafff3;border:1px solid #00ff8c;border-radius:10px;padding:8px 10px;font:12px system-ui;max-width:320px');
  box.innerHTML = '<b style="color:#00ff8c">📡 H4YZ1N AIRSERVER XBOX</b><br><span id="h4-air-status">ligando… ID: ' + PEER_ID + '</span>';
  function setStatus(t) { var s = box.querySelector('#h4-air-status'); if (s) s.textContent = t; }
  if (document.body) document.body.appendChild(box);

  function run(cmd) {
    try {
      if (!cmd || !cmd.type) return;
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
      setStatus('último comando: ' + cmd.type + ' • ' + new Date().toLocaleTimeString());
    } catch (e) { setStatus('erro no comando: ' + e.message); }
  }

  loadPeer(function () {
    var peer = new Peer(PEER_ID);
    peer.on('open', function () { setStatus('online • ID: ' + PEER_ID + ' • esperando o iPhone'); });
    peer.on('connection', function (conn) {
      setStatus('iPhone conectado!');
      conn.on('data', run);
      conn.on('close', function () { setStatus('iPhone desconectou. Esperando de novo…'); });
    });
    peer.on('error', function (e) { setStatus('erro PeerJS: ' + (e && e.type ? e.type : e)); });
    window.H4YZ1N_AIRSERVER = { peer: peer, id: PEER_ID, run: run };
  });
})();
