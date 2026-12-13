// ==UserScript==
// @name         H4YZ1N AirConnect iPhone
// @namespace    https://github.com/Haypper/H4YZ1N-AirServer-Xbox
// @version      1.5.0
// @description  Envia camera, video, foto ou tela (se o navegador permitir) do iPhone para o Edge do Xbox via PeerJS.
// @author       H4YZ1N
// @match        *://*/*
// @grant        none
// ==/UserScript==
(function () {
  'use strict';
  if (window.__h4yz1n_airconnect_loaded) return;
  window.__h4yz1n_airconnect_loaded = true;
  document.querySelectorAll('[data-h4yz1n-airconnect]').forEach(function (e) { e.remove(); });

  var RECEIVER_ID = 'h4yz1n-xbox-screen';
  var peer = null, call = null, conn = null, stream = null, facing = 'environment';
  var PRESETS = {
    qualidade: { label:'Qualidade maxima', w:1920, h:1080, fps:30, bitrate:12000000, hint:'detail' },
    equilibrado: { label:'Equilibrado', w:1280, h:720, fps:30, bitrate:5000000, hint:'detail' },
    rapida: { label:'Resposta rapida', w:1280, h:720, fps:60, bitrate:6000000, hint:'motion' }
  };
  var preset = PRESETS.qualidade;
  // iPhone em pe: pede a resolucao em pe tambem, senao o Safari entrega menor e o Xbox estica (pixela).
  function dims() {
    var portrait = window.innerHeight > window.innerWidth;
    return portrait ? { w: preset.h, h: preset.w } : { w: preset.w, h: preset.h };
  }
  function videoConstraints() {
    var d = dims();
    return { facingMode: facing, width: { ideal: d.w }, height: { ideal: d.h }, frameRate: { ideal: preset.fps, max: preset.fps } };
  }

  var box = document.createElement('div');
  box.setAttribute('data-h4yz1n-airconnect', '1');
  box.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:2147483647;background:rgba(8,8,16,.96);color:#0f8;font-family:monospace;border:1px solid #0f8;border-radius:14px;padding:12px';
  box.innerHTML =
    '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1">📱 H4YZ1N AIRCONNECT → XBOX</b>' +
    '<button id="h4a-close" style="background:#600;color:#fff;border:0;padding:8px 12px;border-radius:8px">✕</button></div>' +
    '<div id="h4a-status" style="color:#8ff;margin:8px 0;font-size:13px">ligando…</div>' +
    '<video id="h4a-preview" autoplay playsinline muted style="width:100%;max-height:180px;object-fit:contain;background:#000;border-radius:10px;display:none"></video>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">' +
    '<button data-a="screen" style="background:#063;color:#fff;border:0;padding:14px;border-radius:10px">🖥️ Compartilhar tela</button>' +
    '<button data-a="camera" style="background:#123;color:#fff;border:0;padding:14px;border-radius:10px">📷 Câmera</button>' +
    '<button data-a="flip" style="background:#123;color:#fff;border:0;padding:14px;border-radius:10px">🔄 Virar câmera</button>' +
    '<button data-a="video" style="background:#123;color:#fff;border:0;padding:14px;border-radius:10px">🎬 Vídeo da galeria</button>' +
    '<button data-a="photo" style="background:#123;color:#fff;border:0;padding:14px;border-radius:10px">🖼️ Foto da galeria</button>' +
    '<button data-a="stop" style="background:#600;color:#fff;border:0;padding:14px;border-radius:10px">⏹️ Parar</button>' +
    '<button data-p="qualidade" style="background:#063;color:#fff;border:0;padding:12px;border-radius:10px">💎 Qualidade</button>' +
    '<button data-p="equilibrado" style="background:#123;color:#fff;border:0;padding:12px;border-radius:10px">⚖️ Equilibrado</button>' +
    '<button data-p="rapida" style="background:#123;color:#fff;border:0;padding:12px;border-radius:10px;grid-column:1/3">⚡ Resposta rápida</button>' +
    '<button data-a="reconnect" style="background:#306;color:#fff;border:0;padding:14px;border-radius:10px;grid-column:1/3">🔄 Reconectar no Xbox</button>' +
    '</div>' +
    '<input id="h4a-file-video" type="file" accept="video/*" style="display:none">' +
    '<input id="h4a-file-photo" type="file" accept="image/*" style="display:none">';
  document.documentElement.appendChild(box);

  var statusEl = box.querySelector('#h4a-status');
  var preview = box.querySelector('#h4a-preview');
  function status(t) { statusEl.textContent = t; }

  function loadPeer(cb) {
    if (window.Peer) return cb();
    var s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = cb;
    s.onerror = function () { var s2=document.createElement('script'); s2.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s2.onload=cb; s2.onerror=function(){status('erro ao carregar PeerJS, sem internet?');}; document.documentElement.appendChild(s2); };
    document.documentElement.appendChild(s);
  }

  function connect() {
    loadPeer(function () {
      if (peer) { try { peer.destroy(); } catch (e) {} }
      status('conectando no Xbox…');
      peer = new Peer(undefined, {config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}],bundlePolicy:'max-bundle',rtcpMuxPolicy:'require'}});
      peer.on('open', function () {
        var tries = 0;
        (function tryConn() {
          tries++;
          status('procurando Xbox… tentativa ' + tries);
          conn = peer.connect(RECEIVER_ID, { reliable: true });
          var done = false;
          conn.on('open', function () { done = true; status('conectado no Xbox, escolhe o que enviar'); });
          setTimeout(function () { if (!done && tries < 12) tryConn(); else if (!done) status('Xbox não respondeu. No Xbox tem que estar escrito: online, esperando iPhone'); }, 5000);
        })();
      });
      peer.on('error', function (e) { status('erro: ' + (e && e.type ? e.type : e) + ' — confere internet dos dois'); });
    });
  }

  function sendStream(s, label) {
    stopStream(false);
    stream = s;
    preview.srcObject = s;
    preview.style.display = 'block';
    preview.play().catch(function () {});
    if (!peer) { status('ainda conectando, tenta de novo'); return; }
    var vt = s.getVideoTracks()[0];
    if (vt && 'contentHint' in vt) { try { vt.contentHint = preset.hint; } catch (e) {} }
    call = peer.call(RECEIVER_ID, s);
    status('enviando ' + label + ' pro Xbox');
    if (call) call.on('error', function () { status('erro ao enviar, reconecta'); });
    applyEncoding(0);
  }

  // Aplica e CONFERE: repete ate o sender aceitar de verdade (antes falhava em silencio).
  function applyEncoding(tries) {
    var pc = call && call.peerConnection;
    if (!pc) { if (tries < 10) setTimeout(function () { applyEncoding(tries + 1); }, 700); return; }
    var sender = null;
    pc.getSenders().forEach(function (sd) { if (sd.track && sd.track.kind === 'video') sender = sd; });
    if (!sender) { if (tries < 10) setTimeout(function () { applyEncoding(tries + 1); }, 700); return; }
    try { pc.getTransceivers().forEach(function (tr) {
      if (tr.sender === sender && tr.setCodecPreferences && window.RTCRtpReceiver && RTCRtpReceiver.getCapabilities) {
        var caps = RTCRtpReceiver.getCapabilities('video');
        if (caps && caps.codecs) { var h = caps.codecs.filter(function (c) { return /h264/i.test(c.mimeType); }); var o = caps.codecs.filter(function (c) { return !/h264/i.test(c.mimeType); }); if (h.length) tr.setCodecPreferences(h.concat(o)); }
      }
    }); } catch (e) {}
    var params;
    try { params = sender.getParameters(); } catch (e) { return; }
    if (!params.encodings || !params.encodings.length) params.encodings = [{}];
    params.encodings[0].maxBitrate = preset.bitrate;
    params.encodings[0].maxFramerate = preset.fps;
    params.encodings[0].scaleResolutionDownBy = 1;
    try { params.degradationPreference = preset.hint === 'motion' ? 'maintain-framerate' : 'maintain-resolution'; } catch (e) {}
    sender.setParameters(params).then(function () {
      var real = sender.getParameters().encodings[0] || {};
      var track = sender.track, st = track && track.getSettings ? track.getSettings() : {};
      status('preset ' + preset.label + ' | camera ' + (st.width || '?') + 'x' + (st.height || '?') +
        ' | teto ' + Math.round((real.maxBitrate || preset.bitrate) / 1000000) + ' Mbps');
    }).catch(function () {
      // Safari antigo rejeita campo extra: tenta so o bitrate.
      var p2 = sender.getParameters();
      if (!p2.encodings || !p2.encodings.length) p2.encodings = [{}];
      p2.encodings[0].maxBitrate = preset.bitrate;
      sender.setParameters(p2).then(function () {
        status('preset ' + preset.label + ' | teto ' + Math.round(preset.bitrate / 1000000) + ' Mbps');
      }).catch(function () { if (tries < 10) setTimeout(function () { applyEncoding(tries + 1); }, 700); });
    });
  }

  function stopStream(notify) {
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    if (call) { try { call.close(); } catch (e) {} call = null; }
    preview.style.display = 'none';
    if (notify && conn && conn.open) conn.send({ type: 'stop' });
  }

  function shareScreen() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      status('Safari do iPhone não libera capturar a tela toda do iOS. Usa câmera, vídeo ou foto.');
      return;
    }
    navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      .then(function (s) { sendStream(s, 'tela'); })
      .catch(function () { status('tela não liberada neste navegador'); });
  }

  function shareCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status('câmera não liberada aqui'); return; }
    navigator.mediaDevices.getUserMedia({ video: videoConstraints(), audio: true })
      .then(function (s) { sendStream(s, 'câmera'); })
      .catch(function () {
        navigator.mediaDevices.getUserMedia({ video: videoConstraints(), audio: false })
          .then(function (s) { sendStream(s, 'câmera sem áudio'); })
          .catch(function () { status('permissão de câmera negada'); });
      });
  }

  box.querySelector('#h4a-file-video').onchange = function (ev) {
    var f = ev.target.files[0]; if (!f) return;
    var v = document.createElement('video');
    v.src = URL.createObjectURL(f); v.loop = true; v.playsInline = true;
    v.onloadedmetadata = function () {
      var cs = v.captureStream || v.mozCaptureStream;
      if (!cs) { status('este Safari não envia vídeo da galeria, usa foto ou câmera'); return; }
      v.play().then(function () { sendStream(cs.call(v), 'vídeo'); }).catch(function () { status('não consegui tocar o vídeo'); });
    };
  };

  box.querySelector('#h4a-file-photo').onchange = function (ev) {
    var f = ev.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      if (conn && conn.open) { conn.send({ type: 'photo', data: r.result }); status('foto enviada pro Xbox'); }
      else status('sem conexão com o Xbox, reconecta primeiro');
    };
    r.readAsDataURL(f);
  };

  box.addEventListener('click', function (ev) {
    var pr = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-p');
    if (pr && PRESETS[pr]) {
      preset = PRESETS[pr];
      var vt = stream && stream.getVideoTracks()[0];
      if (vt && vt.applyConstraints) {
        if ('contentHint' in vt) { try { vt.contentHint = preset.hint; } catch (e) {} }
        vt.applyConstraints(videoConstraints()).then(function () { applyEncoding(0); })
          .catch(function () { applyEncoding(0); status('preset ' + preset.label + ', toca em Câmera de novo pra trocar a resolução'); });
      } else { applyEncoding(0); status('preset ' + preset.label + ' pronto'); }
      return;
    }
    var a = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-a');
    if (!a) return;
    if (a === 'screen') shareScreen();
    if (a === 'camera') shareCamera();
    if (a === 'flip') { facing = facing === 'environment' ? 'user' : 'environment'; shareCamera(); }
    if (a === 'video') box.querySelector('#h4a-file-video').click();
    if (a === 'photo') box.querySelector('#h4a-file-photo').click();
    if (a === 'stop') { stopStream(true); status('parado'); }
    if (a === 'reconnect') connect();
  });

  box.querySelector('#h4a-close').onclick = function () {
    stopStream(true);
    if (peer) { try { peer.destroy(); } catch (e) {} }
    window.__h4yz1n_airconnect_loaded = false;
    box.remove();
  };

  connect();
})();
