/* 2-ON GAMES — Puzzle Duelo: os dois montam o mesmo quebra-cabeças; ganha quem terminar primeiro.
 * Usa a mesma sala, o mesmo código, o mesmo chat/voz/revanche/ranking dos outros jogos.
 * O servidor decide quando começa, que peças já contam e quem ganhou; as peças arrastam-se no telemóvel.
 * Não altera o games.js: escuta o WebSocket e desenha num painel próprio ao lado do tabuleiro.
 * Carrega ANTES de games.js. */
(function () {
  'use strict';
  var LABEL = 'Puzzle Duelo', TYPE = 'puzzle';
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var TH = [
    ['#ff6b6b', '#ffc15e', '#fff1c9', '#6d4fe0', '#4b34b5', '#2a1f78'],
    ['#0b3d91', '#2aa5d8', '#cdf3ff', '#0f7b8f', '#0a5a75', '#06344d'],
    ['#2b6e5a', '#9bd37a', '#f4ffd0', '#2f8f4e', '#1f6b3b', '#124627'],
    ['#12002b', '#6a1b9a', '#ff4fa3', '#00e5ff', '#2979ff', '#1a237e']
  ];
  var ps = { ws: null, S: null, sym: null, spec: false, skew: 0 };

  /* ---------------- opções escolhidas ao criar a sala ---------------- */
  var opts = { theme: 0, size: 3, photo: '' };
  try {
    var sv = JSON.parse(localStorage.getItem('2on_puzzle_opts') || 'null');
    if (sv) { if ([0, 1, 2, 3].indexOf(sv.theme) > -1) opts.theme = sv.theme; if ([2, 3, 4, 5, 6].indexOf(sv.size) > -1) opts.size = sv.size; }
    opts.photo = sessionStorage.getItem('2on_puzzle_photo') || '';
  } catch (e) {}
  function saveOpts() {
    try {
      localStorage.setItem('2on_puzzle_opts', JSON.stringify({ theme: opts.theme, size: opts.size }));
      if (opts.photo) sessionStorage.setItem('2on_puzzle_photo', opts.photo); else sessionStorage.removeItem('2on_puzzle_photo');
    } catch (e) {}
  }

  /* ---------------- estilos ---------------- */
  var style = document.createElement('style');
  style.textContent =
    '.pz-opt{margin:4px 0 12px;padding:12px;border:1px solid var(--border-strong,rgba(255,255,255,.12));border-radius:14px;display:grid;gap:10px;text-align:left}' +
    '.pz-opt[hidden]{display:none}' +
    '.pz-opt__title{font-weight:700}' +
    '.pz-picker{display:grid;gap:10px}' +
    '.pz-opt label,.pz-next label{display:grid;gap:4px;font-size:.9em;color:var(--muted,#8b9cb3)}' +
    '.pz-opt select,.pz-next select{width:100%;padding:10px;border-radius:10px;border:1px solid var(--border-strong,rgba(255,255,255,.12));background:var(--surface,#0f1c2a);color:var(--ink,#f4f7fb);font:inherit}' +
    '.pz-thumbs{display:flex;flex-wrap:wrap;gap:8px}' +
    '.pz-th{position:relative;padding:0;border-radius:12px;border:3px solid transparent;overflow:hidden;line-height:0;background:none;cursor:pointer}' +
    '.pz-th canvas{width:72px;height:72px}' +
    '.pz-th.on{border-color:var(--accent,#2ee59d)}' +
    '.pz-photo{padding:10px 14px;border-radius:12px;border:1px solid var(--border-strong,rgba(255,255,255,.12));background:var(--surface,#0f1c2a);color:var(--ink,#f4f7fb);font:inherit;cursor:pointer}' +
    '.pz-photo.on{border-color:var(--accent,#2ee59d)}' +
    'body.puzzle-active #board,body.puzzle-active #rematchBtn{display:none!important}' +
    '.pz-next{display:grid;gap:10px;width:100%;padding:14px;border-radius:16px;border:1px solid var(--accent,#2ee59d);text-align:left}' +
    '.pz-btn{padding:12px 16px;border-radius:12px;border:1px solid var(--border-strong,rgba(255,255,255,.12));background:var(--surface,#0f1c2a);color:var(--ink,#f4f7fb);font:inherit;font-weight:700;cursor:pointer}' +
    '.pz-btn.pri{background:var(--accent,#2ee59d);color:var(--accent-ink,#03150f);border-color:transparent}' +
    '.pz-btn:disabled{opacity:.5;cursor:default}' +
    '#puzzleStage{width:100%}' +
    '#puzzleStage[hidden]{display:none}' +
    '.pz-wrap{display:grid;gap:10px;justify-items:center}' +
    '.pz-hud{display:grid;gap:6px;width:100%}' +
    '.pz-time{justify-self:start;padding:6px 12px;border-radius:999px;background:var(--surface,#0f1c2a);border:1px solid var(--border,rgba(255,255,255,.07));font-weight:700}' +
    '.pz-pr{display:flex;align-items:center;gap:8px;font-size:.8em;color:var(--muted,#8b9cb3)}' +
    '.pz-pr>span:first-child{width:74px;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pz-tr{flex:1;height:8px;border-radius:9px;background:var(--surface-2,#142433);overflow:hidden}' +
    '.pz-tr i{display:block;height:100%;border-radius:9px;transition:width .35s}' +
    '.pz-msg{margin:0;font-weight:600;text-align:center;min-height:1.4em}' +
    '#pzArea{position:relative;margin:0 auto;border-radius:16px;touch-action:none;user-select:none;-webkit-user-select:none}' +
    '#pzBoard{position:absolute;border-radius:8px;background:var(--surface-2,#142433);box-shadow:inset 0 0 0 2px rgba(91,157,255,.35)}' +
    '.pz-piece{position:absolute;touch-action:none;cursor:grab;filter:drop-shadow(0 2px 3px #0005)}' +
    '.pz-piece.lock{pointer-events:none;filter:none}' +
    '.pz-piece.snap{animation:pzsnap .3s}' +
    '@keyframes pzsnap{40%{transform:scale(1.08)}}' +
    '#pzCount{position:absolute;inset:0;display:grid;place-items:center;font-size:64px;font-weight:900;color:#fff;background:rgba(0,0,0,.5);border-radius:16px;z-index:99999}';
  document.head.appendChild(style);

  /* ---------------- desenho do puzzle (igual ao do teu ficheiro) ---------------- */
  var mul = function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  var fmt = function (ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function art(sz, theme, photo) {
    var c = document.createElement('canvas'); c.width = c.height = sz; var g = c.getContext('2d');
    if (photo) { var w = photo.width, h = photo.height, m = Math.min(w, h); g.drawImage(photo, (w - m) / 2, (h - m) / 2, m, m, 0, 0, sz, sz); return c; }
    var t = TH[theme] || TH[0], gr = g.createLinearGradient(0, 0, 0, sz);
    gr.addColorStop(0, t[0]); gr.addColorStop(.55, t[1]); gr.addColorStop(1, t[2]);
    g.fillStyle = gr; g.fillRect(0, 0, sz, sz); g.fillStyle = '#fff8'; g.beginPath(); g.arc(sz * .5, sz * .58, sz * .17, 0, 7); g.fill();
    for (var i = 0; i < 14; i++) { g.beginPath(); g.arc(((i * 37) % 100) / 100 * sz, (((i * 53) % 40) + 4) / 100 * sz, sz * .008 + (i % 3) * sz * .004, 0, 7); g.fillStyle = '#fffc'; g.fill(); }
    var mt = function (col, p) { g.fillStyle = col; g.beginPath(); g.moveTo(0, sz); p.forEach(function (q) { g.lineTo(q[0] * sz, q[1] * sz); }); g.lineTo(sz, sz); g.fill(); };
    mt(t[3], [[0, .66], [.22, .46], [.5, .68], [.78, .44], [1, .64]]); mt(t[4], [[0, .8], [.3, .62], [.62, .82], [.86, .66], [1, .78]]); mt(t[5], [[0, .92], [.4, .83], [1, .94]]);
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = '#0006'; g.shadowBlur = sz * .02;
    g.font = '900 ' + sz * .24 + 'px system-ui,sans-serif'; g.fillText('2-ON', sz / 2, sz * .26); g.font = '800 ' + sz * .11 + 'px system-ui,sans-serif'; g.fillText('GAMES', sz / 2, sz * .38);
    return c;
  }
  function loadImg(url) { return new Promise(function (r) { if (!url) return r(null); var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = url; }); }
  function edge(g, x, y, dx, dy, nx, ny, s, L) {
    var P = function (u, v) { return [x + dx * u * L + nx * v * L * s, y + dy * u * L + ny * v * L * s]; };
    if (!s) { g.lineTo.apply(g, P(1, 0)); return; }
    g.lineTo.apply(g, P(.35, 0)); g.bezierCurveTo.apply(g, [].concat(P(.35, .05), P(.30, .10), P(.30, .17)));
    g.bezierCurveTo.apply(g, [].concat(P(.30, .29), P(.70, .29), P(.70, .17))); g.bezierCurveTo.apply(g, [].concat(P(.70, .10), P(.65, .05), P(.65, 0))); g.lineTo.apply(g, P(1, 0));
  }

  /* ---------------- seletor de imagem (ao criar a sala e quando o vencedor escolhe a próxima ronda) ---------------- */
  function buildPicker(model, cfg) {                           // model: { theme, size, photo, keep }
    var box = el('div', 'pz-picker'), thumbsBox = el('div', 'pz-thumbs'), ths = [];
    var photoBtn = el('button', 'pz-photo'), sizeLab = el('label', '', 'Tamanho'), sel = document.createElement('select');
    var file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true; photoBtn.type = 'button';
    if (cfg.ids) { thumbsBox.id = 'pzThumbs'; photoBtn.id = 'pzPhotoBtn'; file.id = 'pzFile'; sel.id = 'pzSize'; }
    function mark() {
      ths.forEach(function (b, i) { b.classList.toggle('on', i === model.theme && !model.photo && !model.keep); });
      var has = !!model.photo, keep = !has && !!model.keep;
      photoBtn.classList.toggle('on', has || keep);
      photoBtn.textContent = has ? '📷 Foto escolhida ✓' : keep ? '📷 Foto atual ✓' : '📷 Usar uma foto';
      sel.value = String(model.size);
    }
    function changed() { mark(); if (cfg.onChange) cfg.onChange(); }
    TH.forEach(function (_, i) {
      var b = el('button', 'pz-th'); b.type = 'button'; b.setAttribute('aria-label', 'Imagem ' + (i + 1));
      b.appendChild(art(72, i)); b.onclick = function () { model.theme = i; model.photo = ''; model.keep = false; changed(); };
      thumbsBox.append(b); ths.push(b);
    });
    [2, 3, 4, 5, 6].forEach(function (n) { var o = document.createElement('option'); o.value = n; o.textContent = n + '×' + n + ' · ' + n * n + ' peças · ' + (n <= 2 ? 'muito grandes' : n === 3 ? 'grandes' : n === 4 ? 'médias' : 'pequenas'); sel.appendChild(o); });
    sel.onchange = function () { model.size = Number(sel.value); changed(); };
    photoBtn.onclick = function () { file.click(); };
    file.onchange = function (e) {
      var f = e.target.files[0]; e.target.value = ''; if (!f) return;
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () { model.photo = art(360, 0, img).toDataURL('image/jpeg', .6); model.keep = false; URL.revokeObjectURL(url); changed(); };
      img.onerror = function () { URL.revokeObjectURL(url); };
      img.src = url;
    };
    sizeLab.append(sel);
    box.append(el('label', '', 'Imagem'), thumbsBox, photoBtn, file, sizeLab);
    mark();
    return { el: box, mark: mark };
  }

  /* ---------------- 1) escolha da imagem e do tamanho ao criar a sala ---------------- */
  function ensurePanel() {
    var p = $('puzzleOptions');
    if (p) return p;
    var grid = document.querySelector('#lobbyForm .lobby-entry__grid');
    if (!grid) return null;
    p = el('div', 'pz-opt'); p.id = 'puzzleOptions'; p.hidden = true;
    p.append(el('span', 'pz-opt__title', 'Opções do puzzle'), buildPicker(opts, { ids: true, onChange: saveOpts }).el);
    grid.parentNode.insertBefore(p, grid.nextSibling);
    return p;
  }
  function refreshPanel() {
    var l = $('selectedGameLabel'), p = ensurePanel();
    if (p && l) p.hidden = l.textContent.trim() !== LABEL;
  }
  var label = $('selectedGameLabel');
  if (label) new MutationObserver(refreshPanel).observe(label, { childList: true, characterData: true, subtree: true });
  refreshPanel();

  // O cartão do Puzzle abre o mesmo formulário dos outros jogos; só o nome e as opções mudam.
  var opening = false;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.lobby-game-button');
    if (!btn || opening || btn.dataset.game !== TYPE) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var base = document.querySelector('.lobby-game-button[data-game="tictactoe"]');
    opening = true; try { base.click(); } finally { opening = false; }
    var l = $('selectedGameLabel'); if (l) l.textContent = LABEL;
  }, true);

  var nativeSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    if (typeof data === 'string' && data.indexOf('"game-create"') !== -1) {
      try {
        var m = JSON.parse(data), l = $('selectedGameLabel');
        if (m && m.type === 'game-create' && l && l.textContent.trim() === LABEL && m.gameType === 'tictactoe') {
          m.gameType = TYPE; m.options = { theme: opts.theme, size: opts.size, photo: opts.photo };
          data = JSON.stringify(m);
        }
      } catch (e) {}
    }
    return nativeSend.call(this, data);
  };

  /* ---------------- 2) acompanhar a partida (sem tocar no games.js) ---------------- */
  var stage = null, cur = null, timer = null;
  function onMessage(ev) {
    if (typeof ev.data !== 'string' || ev.data.indexOf('"state"') === -1) return;
    var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (!m || !m.state) return;
    if (m.type === 'game-created' || m.type === 'game-joined' || m.type === 'game-rejoined') { ps.sym = m.symbol; ps.spec = !!m.spectator; }
    var S = m.state;
    ps.skew = (S.serverTime || Date.now()) - Date.now();
    if (S.gameType !== TYPE) { ps.S = null; render(); return; }
    if (S.arcade && S.arcade.photo) { try { sessionStorage.setItem('2on_pz_' + S.roomCode, S.arcade.photo); } catch (e) {} }   // a foto só chega uma vez
    ps.S = S; render();
  }
  var NativeWS = window.WebSocket;
  function WS(url, protocols) {
    var ws = protocols !== undefined ? new NativeWS(url, protocols) : new NativeWS(url);
    ps.ws = ws; ws.addEventListener('message', onMessage);
    return ws;
  }
  WS.prototype = NativeWS.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { WS[k] = NativeWS[k]; });
  window.WebSocket = WS;

  var sendMove = function (o) { if (ps.ws && ps.ws.readyState === 1) ps.ws.send(JSON.stringify(o)); };
  var serverNow = function () { return Date.now() + ps.skew; };
  var nameOf = function (s) { return (ps.S.names && ps.S.names[s]) || (s === 'X' ? 'Jogador X' : 'Jogador O'); };
  var hue = function (n) { return 'hsl(' + ([].slice.call(String(n)).reduce(function (s, c) { return s + c.charCodeAt(0) * 7; }, 0) % 360) + ',65%,48%)'; };

  function ensureStage() {
    if (stage && stage.isConnected) return stage;
    var b = $('board'); if (!b || !b.parentNode) return null;
    stage = document.createElement('div'); stage.id = 'puzzleStage'; stage.hidden = true;
    b.parentNode.insertBefore(stage, b.nextSibling);
    return stage;
  }
  function teardown() {
    if (timer) { clearInterval(timer); timer = null; }
    cur = null;
    if (stage) { stage.hidden = true; stage.innerHTML = ''; }
    document.body.classList.remove('puzzle-active');
  }
  function render() {
    var S = ps.S, st = ensureStage();
    if (!st) return;
    if (!S) { teardown(); return; }
    document.body.classList.add('puzzle-active'); st.hidden = false;
    var key = S.roomCode + ':' + S.matchNumber;
    if (!cur || cur.key !== key) startGame(key, S); else { cur.S = S; update(); }
    fixStatus();
  }

  function startGame(key, S) {
    if (timer) { clearInterval(timer); timer = null; }
    stage.innerHTML = '';
    cur = { key: key, S: S, built: false, pcs: [], locked: {}, sent: {}, zTop: 1 };
    var wrap = el('div', 'pz-wrap'), hud = el('div', 'pz-hud'), t = el('span', 'pz-time', '⏱ '), tb = el('b', '', '0:00'); tb.id = 'pzTime'; t.append(tb);
    var pr = el('div', ''); pr.id = 'pzProg'; hud.append(t, pr);
    var msg = el('p', 'pz-msg'); msg.id = 'pzMsg';
    wrap.append(hud, msg);
    cur.area = null;
    if (!ps.spec) { cur.area = el('div'); cur.area.id = 'pzArea'; wrap.append(cur.area); }
    stage.append(wrap); cur.wrap = wrap;
    timer = setInterval(tick, 250);
    update();
    if (ps.spec) return;
    var photo = S.arcade.photo || (function () { try { return sessionStorage.getItem('2on_pz_' + S.roomCode) || ''; } catch (e) { return ''; } })();
    loadImg(photo).then(function (img) { if (cur && cur.key === key) { buildPieces(img); update(); } });
  }

  function buildPieces(photoImg) {
    var a = cur.S.arcade, S = a.size, area = cur.area;
    var W = Math.min(stage.clientWidth || 340, 408), L = Math.floor(W * .78 / S), pad = Math.round(L * .3), B = L * S, bx = Math.round((W - B) / 2), by = pad;
    var tray = L * (S < 3 ? 2.2 : S * .9);
    area.style.width = W + 'px'; area.style.height = (by + B + tray + pad) + 'px';
    var board = el('div'); board.id = 'pzBoard'; board.style.cssText = 'left:' + bx + 'px;top:' + by + 'px;width:' + B + 'px;height:' + B + 'px';
    area.append(board);
    var img = art(B, a.theme, photoImg), R = mul(a.seed), r = function () { return R() < .5 ? 1 : -1; };
    var hs = [], vs = [], i, j;
    for (i = 0; i <= S; i++) { hs.push([]); for (j = 0; j < S; j++) hs[i].push(r()); }
    for (i = 0; i < S; i++) { vs.push([]); for (j = 0; j <= S; j++) vs[i].push(r()); }
    for (i = 0; i < S; i++) for (j = 0; j < S; j++) {
      var c = document.createElement('canvas'), sz = L + 2 * pad; c.width = c.height = sz; c.className = 'pz-piece'; c.style.width = c.style.height = sz + 'px';
      var g = c.getContext('2d'); g.beginPath(); g.moveTo(pad, pad);
      edge(g, pad, pad, 1, 0, 0, -1, i ? -hs[i][j] : 0, L); edge(g, pad + L, pad, 0, 1, 1, 0, j < S - 1 ? vs[i][j + 1] : 0, L);
      edge(g, pad + L, pad + L, -1, 0, 0, 1, i < S - 1 ? hs[i + 1][j] : 0, L); edge(g, pad, pad + L, 0, -1, -1, 0, j ? -vs[i][j] : 0, L);
      g.closePath(); g.save(); g.clip(); g.drawImage(img, pad - j * L, pad - i * L); g.restore(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke();
      var p = { idx: i * S + j, el: c, tx: bx + j * L - pad, ty: by + i * L - pad, L: L };
      p.x = Math.random() * (W - sz); p.y = by + B + L * .1 + Math.random() * (tray - L * .6);
      c.style.left = p.x + 'px'; c.style.top = p.y + 'px'; c.style.zIndex = cur.zTop++;
      c.dataset.idx = p.idx; c.dataset.tx = p.tx; c.dataset.ty = p.ty;
      c.onpointerdown = (function (pp) { return function (e) { drag(e, pp); }; })(p);
      area.append(c); cur.pcs.push(p);
    }
    cur.built = true;
  }

  function canDrag() {
    var S = cur && cur.S;
    return !!S && !ps.spec && !S.winner && !S.disconnected && S.arcade.phase === 'play' && serverNow() >= S.arcade.startedAt;
  }
  function lockPiece(p, animate) {
    p.x = p.tx; p.y = p.ty; var c = p.el; c.style.left = p.x + 'px'; c.style.top = p.y + 'px';
    c.classList.add('lock'); if (animate) c.classList.add('snap'); c.style.zIndex = 0; cur.locked[p.idx] = true;
  }
  function drag(e, p) {
    if (!canDrag() || cur.locked[p.idx]) return;
    var c = p.el, ox = e.clientX - p.x, oy = e.clientY - p.y;
    c.setPointerCapture(e.pointerId); c.style.zIndex = cur.zTop++;
    c.onpointermove = function (m) { p.x = m.clientX - ox; p.y = m.clientY - oy; c.style.left = p.x + 'px'; c.style.top = p.y + 'px'; };
    c.onpointerup = c.onpointercancel = function () {
      c.onpointermove = c.onpointerup = c.onpointercancel = null;
      if (canDrag() && Math.hypot(p.x - p.tx, p.y - p.ty) < p.L * .3) {
        lockPiece(p, true);
        try { if (navigator.vibrate) navigator.vibrate(15); } catch (er) {}
        cur.sent[p.idx] = Date.now(); sendMove({ type: 'game-move', piece: p.idx });
        update();
      }
    };
  }

  // O servidor é quem conta as peças: refaz o que faltar (após recarregar a página) e reenvia o que se perdeu.
  function reconcile() {
    if (!cur || !cur.built || ps.spec) return;
    var mine = {}; cur.S.arcade.mine.forEach(function (i) { mine[i] = true; });
    cur.pcs.forEach(function (p) {
      if (mine[p.idx] && !cur.locked[p.idx]) lockPiece(p, false);
      else if (cur.locked[p.idx] && !mine[p.idx] && Date.now() - (cur.sent[p.idx] || 0) > 1200) { cur.sent[p.idx] = Date.now(); sendMove({ type: 'game-move', piece: p.idx }); }
    });
    if (cur.S.winner) cur.pcs.forEach(function (p) { p.el.classList.add('lock'); });
  }
  // No fim da ronda, quem ganhou escolhe a imagem/tamanho da próxima (ou continua com a mesma); o outro espera.
  function renderNext() {
    var S = cur.S, a = S.arcade;
    if (!S.winner || ps.spec) return;
    if (cur.nextBuilt) { refreshNext(); return; }
    cur.nextBuilt = true; cur.winAt = Date.now();
    var box = el('div', 'pz-next'); box.id = 'pzNext';
    if (S.winner === ps.sym) {
      cur.nextSel = { theme: a.theme, size: a.size, photo: '', keep: !!a.hasPhoto };
      var go = el('button', 'pz-btn pri', 'Começar com esta escolha'), same = el('button', 'pz-btn', 'Continuar com a mesma');
      go.id = 'pzNextGo'; same.id = 'pzNextSame'; go.type = same.type = 'button';
      go.onclick = function () {
        go.disabled = same.disabled = true; var m = cur.nextSel;
        sendMove({ type: 'game-move', next: { theme: m.theme, size: m.size, photo: m.photo, keep: !!m.keep } });
        sendMove({ type: 'game-reset' });
      };
      same.onclick = function () { go.disabled = same.disabled = true; sendMove({ type: 'game-reset' }); };
      box.append(el('b', '', '🏆 Ganhaste! Escolhe a imagem da próxima ronda'), buildPicker(cur.nextSel, {}).el, go, same);
    } else {
      var msg = el('p', 'pz-msg'); msg.id = 'pzNextMsg';
      var rm = el('button', 'pz-btn pri', 'Revanche'); rm.id = 'pzNextGo'; rm.type = 'button'; rm.hidden = true;
      rm.onclick = function () { rm.disabled = true; sendMove({ type: 'game-reset' }); };
      box.append(msg, rm);
    }
    cur.wrap.append(box);
    refreshNext();
  }
  function refreshNext() {
    if (!cur || !cur.nextBuilt || cur.S.winner === ps.sym) return;
    var S = cur.S, a = S.arcade, msg = $('pzNextMsg'), go = $('pzNextGo');
    var ready = a.next || Date.now() - cur.winAt > 20000;       // se o vencedor demorar, podes pedir a revanche na mesma
    if (msg) msg.textContent = a.next ? '✅ ' + nameOf(S.winner) + ' escolheu a próxima imagem.' : ready ? 'Podes pedir a revanche.' : '⏳ ' + nameOf(S.winner) + ' está a escolher a imagem da próxima ronda…';
    if (go) go.hidden = !ready;
  }
  function tick() { if (!cur) return; reconcile(); updateClock(); refreshNext(); }
  function updateClock() {
    var S = cur.S, a = S.arcade, tb = $('pzTime'), now = serverNow();
    var playing = a.phase === 'play', started = playing && now >= a.startedAt;
    if (tb) tb.textContent = fmt(S.winner && a.finishedAt ? a.finishedAt - a.startedAt : started ? now - a.startedAt : 0);
    if (cur.area) {
      var ov = $('pzCount');
      if (playing && !started && !S.winner) {
        if (!ov) { ov = el('div'); ov.id = 'pzCount'; cur.area.append(ov); }
        ov.textContent = String(Math.max(1, Math.ceil((a.startedAt - now) / 1000)));
      } else if (ov) ov.remove();
    }
    var msg = $('pzMsg'); if (!msg) return;
    var n = a.size * a.size;
    msg.textContent = S.winner ? '🏁 Fim do puzzle!' : ps.spec ? '👀 A assistir' : a.phase === 'wait' ? '⏳ A aguardar o adversário…' : !started ? 'Prepara-te…'
      : a.placed[ps.sym] === n ? 'Conseguiste! 🎉' : a.placed[ps.sym] > n / 2 ? 'Quase lá!' : 'Arrasta as peças para completar o puzzle';
  }
  function update() {
    if (!cur) return;
    var S = cur.S, a = S.arcade, n = a.size * a.size, pg = $('pzProg');
    if (pg) {
      pg.textContent = '';
      ['X', 'O'].forEach(function (s) {
        if (!(S.players && S.players[s])) return;
        var r = el('div', 'pz-pr'), t = el('div', 'pz-tr'), f = el('i');
        f.style.width = (a.placed[s] / n * 100) + '%'; f.style.background = hue(nameOf(s)); t.append(f);
        r.append(el('span', '', !ps.spec && s === ps.sym ? 'Tu' : nameOf(s)), t, el('span', '', a.placed[s] + '/' + n));
        pg.append(r);
      });
    }
    reconcile(); updateClock(); renderNext();
  }

  // Estado do sistema: aqui ninguém tem "vez"; é uma corrida.
  var statusBusy = false;
  function fixStatus() {
    var S = ps.S, st = $('gameStatus');
    if (!S || !st || statusBusy) return;
    statusBusy = true;
    try {
      st.classList.remove('my-turn');
      var opp = (ps.spec ? 'X' : ps.sym) === 'X' ? 'O' : 'X';
      if (!ps.spec && !S.winner && !S.disconnected && S.players && S.players[opp]) st.textContent = '🧩 Monta o puzzle mais depressa!';
    } finally { statusObs.takeRecords(); statusBusy = false; }
  }
  var statusObs = new MutationObserver(function () { if (!statusBusy && ps.S) fixStatus(); });
  var gs = $('gameStatus');
  if (gs) statusObs.observe(gs, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
})();
