// ==UserScript==
// @name         H4YZ1N AirServer Screen Xbox
// @namespace    https://github.com/Haypper/H4YZ1N-AirServer-Xbox
// @version      1.5.0
// @description  Receptor de tela no Edge do Xbox: recebe video/foto do iPhone (AirConnect) via PeerJS e mostra em tela cheia.
// @author       H4YZ1N
// @match        *://*/*
// @grant        none
// ==/UserScript==
(function () {
  'use strict';
  if (window.__h4yz1n_screen_loaded) return;
  window.__h4yz1n_screen_loaded = true;
  document.querySelectorAll('[data-h4yz1n-screen]').forEach(function (e) { e.remove(); });

  var RECEIVER_ID = 'h4yz1n-xbox-screen';
  var peer = null, call = null;

  var box = document.createElement('div');
  box.setAttribute('data-h4yz1n-screen', '1');
  box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000;color:#0f8;font-family:monospace;display:flex;flex-direction:column';
  box.innerHTML =
    '<div style="display:flex;gap:8px;align-items:center;padding:10px;background:#0a0a12">' +
    '<b style="flex:1">📺 H4YZ1N AIRSERVER SCREEN — <span id="h4s-status">ligando…</span></b>' +
    '<button id="h4s-reconnect" style="background:#063;color:#fff;border:0;padding:10px 14px;border-radius:8px">🔄 Reconectar</button>' +
    '<span id="h4s-orient" style="color:#8ff"></span>' +
    '<span id="h4s-stats" style="color:#ff8"></span>' +
    '<button id="h4s-rotate" style="background:#123;color:#fff;border:0;padding:10px 14px;border-radius:8px">🔄 Girar</button>' +
    '<button id="h4s-full" style="background:#123;color:#fff;border:0;padding:10px 14px;border-radius:8px">⛶ Tela cheia</button>' +
    '<button id="h4s-close" style="background:#600;color:#fff;border:0;padding:10px 14px;border-radius:8px">✕ Fechar</button></div>' +
    '<div style="flex:1;position:relative;background:#000">' +
    '<video id="h4s-video" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;image-rendering:auto;transform:translateZ(0)"></video>' +
    '<img id="h4s-img" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:none">' +
    '<div id="h4s-wait" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#8ff;font-size:22px;text-align:center;padding:20px">Esperando o iPhone conectar…<br>ID: ' + RECEIVER_ID + '</div></div>';
  document.documentElement.appendChild(box);

  var statusEl = box.querySelector('#h4s-status');
  var video = box.querySelector('#h4s-video');
  var img = box.querySelector('#h4s-img');
  var wait = box.querySelector('#h4s-wait');
  function status(t) { statusEl.textContent = t; }

  function loadPeer(cb) {
    if (window.Peer) return cb();
    var s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = cb;
    s.onerror = function () { var s2=document.createElement('script'); s2.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s2.onload=cb; s2.onerror=function(){status('erro ao carregar PeerJS, sem internet?');}; document.documentElement.appendChild(s2); };
    document.documentElement.appendChild(s);
  }

  function start() {
    loadPeer(function () {
      if (peer) { try { peer.destroy(); } catch (e) {} }
      status('ligando…');
      peer = new Peer(RECEIVER_ID, {config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}],bundlePolicy:'max-bundle',rtcpMuxPolicy:'require'}});
      peer.on('open', function () { status('online, esperando iPhone'); });
      peer.on('call', function (c) {
        call = c;
        c.answer();
        status('recebendo vídeo do iPhone');
        c.on('stream', function (stream) {
          img.style.display = 'none';
          video.style.display = 'block';
          wait.style.display = 'none';
          video.srcObject = stream;
          try { var pc2 = c.peerConnection; if (pc2) pc2.getReceivers().forEach(function (r) { if ('jitterBufferTarget' in r) r.jitterBufferTarget = 0; if ('playoutDelayHint' in r) r.playoutDelayHint = 0; }); } catch (e) {}
          video.play().catch(function () {});
        });
        startStats(c);
        c.on('close', function () { status('iPhone desconectou'); wait.style.display = 'flex'; stopStats(); });
        c.on('error', function () { status('erro na chamada'); });
      });
      peer.on('connection', function (conn) {
        conn.on('data', function (d) {
          if (d && d.type === 'photo' && d.data) {
            video.style.display = 'none';
            img.src = d.data;
            img.style.display = 'block';
            wait.style.display = 'none';
            status('foto recebida do iPhone');
          }
          if (d && d.type === 'stop') { wait.style.display = 'flex'; status('parado pelo iPhone'); }
        });
      });
      peer.on('error', function (e) {
        status('erro: ' + (e && e.type ? e.type : e));
        if (e && e.type === 'unavailable-id') status('ID já em uso, fecha a outra aba e reconecta');
      });
    });
  }

  // HUD real: resolucao/fps/Mbps que CHEGAM no Xbox. Se aqui ta baixo, o problema e envio/rede, nao a TV.
  var statsTimer = null, lastBytes = 0, lastAt = 0;
  function stopStats() { if (statsTimer) { clearInterval(statsTimer); statsTimer = null; } var el = box.querySelector('#h4s-stats'); if (el) el.textContent = ''; }
  function startStats(c) {
    stopStats(); lastBytes = 0; lastAt = 0;
    statsTimer = setInterval(function () {
      var pc = c && c.peerConnection; if (!pc || !pc.getStats) return;
      pc.getStats().then(function (report) {
        report.forEach(function (r) {
          if (r.type !== 'inbound-rtp' || r.kind !== 'video') return;
          var now = r.timestamp, mbps = '';
          if (lastAt && now > lastAt) mbps = ' | ' + (((r.bytesReceived - lastBytes) * 8) / ((now - lastAt) / 1000) / 1000000).toFixed(1) + ' Mbps';
          lastBytes = r.bytesReceived; lastAt = now;
          var el = box.querySelector('#h4s-stats');
          if (el) el.textContent = '📡 chegando ' + (r.frameWidth || video.videoWidth || '?') + 'x' + (r.frameHeight || video.videoHeight || '?') +
            ' ' + Math.round(r.framesPerSecond || 0) + 'fps' + mbps + ' | perda ' + (r.packetsLost || 0);
        });
      }).catch(function () {});
    }, 1000);
  }

  box.querySelector('#h4s-reconnect').onclick = start;
  box.querySelector('#h4s-full').onclick = function () {
    if (box.requestFullscreen) box.requestFullscreen().catch(function () {});
  };
  box.querySelector('#h4s-close').onclick = function () {
    if (call) { try { call.close(); } catch (e) {} }
    if (peer) { try { peer.destroy(); } catch (e) {} }
    window.__h4yz1n_screen_loaded = false;
    box.remove();
  };

  var rotation = 0;
  function applyOrientation() {
    var landscape = window.innerWidth >= window.innerHeight;
    var el = box.querySelector('#h4s-orient');
    if (el) el.textContent = landscape ? '📐 Horizontal ' + window.innerWidth + 'x' + window.innerHeight : '📐 Vertical ' + window.innerWidth + 'x' + window.innerHeight;
    [video, img].forEach(function (m) {
      m.style.objectFit = 'contain';
      m.style.transform = 'rotate(' + rotation + 'deg)';
      if (rotation === 90 || rotation === 270) { m.style.width = '100vh'; m.style.height = '100vw'; m.style.left = '50%'; m.style.top = '50%'; m.style.translate = '-50% -50%'; }
      else { m.style.width = '100%'; m.style.height = '100%'; m.style.left = '0'; m.style.top = '0'; m.style.translate = '0 0'; }
    });
  }
  window.addEventListener('resize', applyOrientation);
  window.addEventListener('orientationchange', function () { setTimeout(applyOrientation, 300); });
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', applyOrientation);
  video.addEventListener('loadedmetadata', applyOrientation);
  box.querySelector('#h4s-rotate').onclick = function () { rotation = (rotation + 90) % 360; applyOrientation(); };
  applyOrientation();

  start();
})();
