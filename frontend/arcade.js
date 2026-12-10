/* 2-ON GAMES — Arcade: Jogo da Memória, Caça-palavras e Quiz Relâmpago.
 * Usa a mesma sala, o mesmo código, o mesmo chat/voz/revanche/ranking dos outros jogos.
 * As regras e os resultados são decididos pelo servidor; aqui só se desenha e se enviam intenções.
 * Não altera o games.js: escuta o WebSocket e desenha num painel próprio ao lado do tabuleiro.
 * Carrega ANTES de games.js (para acompanhar o WebSocket desde o início). */
(function () {
  'use strict';
  var GAMES = { memory: 'Jogo da Memória', words: 'Caça-palavras', quiz: 'Quiz Relâmpago' };
  var THEMES = ['🐶 Animais', '🍎 Frutas', '⚽ Desporto', '🚗 Transportes'];
  var CATS = ['Animais', 'Frutas', 'Cores', 'Lusofonia', 'Minhas palavras'];
  var TOPICS = ['Geografia', 'História', 'Ciência', 'Desporto', 'Língua e Cultura', 'Natureza'];
  var KEY = '2on_arcade_opts';
  var $ = function (id) { return document.getElementById(id); };
  var arc = { ws: null, S: null, sym: null, spec: false, skew: 0 };      // estado visto de fora

  /* ---------------- opções escolhidas ao criar a sala ---------------- */
  var opts = { memory: { theme: 0, pairs: 8 }, words: { cat: 'Animais', gsize: 10, words: '' }, quiz: { topics: TOPICS.slice(), n: 10, qt: 15, diff: 'Médio' } };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved) Object.keys(opts).forEach(function (k) { if (saved[k]) Object.assign(opts[k], saved[k]); }); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(opts)); } catch (e) {} }

  /* ---------------- estilos (sem mexer no games.css) ---------------- */
  var style = document.createElement('style');
  style.textContent =
    '.arc-opt{margin:4px 0 12px;padding:12px;border:1px solid var(--border-strong,rgba(255,255,255,.12));border-radius:14px;display:grid;gap:10px;text-align:left}' +
    '.arc-opt[hidden]{display:none}' +
    '.arc-opt__title{font-weight:700}' +
    '.arc-opt label{display:grid;gap:4px;font-size:.9em;color:var(--muted,#8b9cb3)}' +
    '.arc-opt select,.arc-opt textarea{width:100%;padding:10px;border-radius:10px;border:1px solid var(--border-strong,rgba(255,255,255,.12));background:var(--surface,#0f1c2a);color:var(--ink,#f4f7fb);font:inherit}' +
    '.arc-topics{display:flex;flex-wrap:wrap;gap:8px}' +
    '.arc-topics label{display:flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--border-strong,rgba(255,255,255,.12));border-radius:999px;color:var(--ink,#f4f7fb);cursor:pointer}' +
    'body.arcade-active #board{display:none!important}' +
    '#arcadeStage{width:100%}' +
    '#arcadeStage[hidden]{display:none}' +
    '.arc-wrap{display:grid;gap:12px;justify-items:center}' +
    '.arc-score{display:flex;gap:10px;width:100%}' +
    '.arc-chip{flex:1;min-width:0;padding:8px 10px;border-radius:12px;background:var(--surface,#0f1c2a);border:1px solid var(--border,rgba(255,255,255,.07));text-align:center;display:grid}' +
    '.arc-chip small{color:var(--muted,#8b9cb3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.arc-chip strong{font-size:1.5em;line-height:1.1}' +
    '.arc-chip em{font-style:normal;font-size:.75em;color:var(--muted,#8b9cb3)}' +
    '.arc-chip.me{border-color:var(--accent,#2ee59d)}' +
    '.arc-chip.turn{box-shadow:0 0 0 2px var(--accent,#2ee59d)}' +
    '.arc-msg{margin:6px 0;font-weight:600;text-align:center;min-height:1.4em}' +
    /* memória */
    '.mem-grid{display:grid;gap:8px;width:100%}' +
    '.mem-card{position:relative;aspect-ratio:1;perspective:600px;padding:0;border:0;background:none;cursor:pointer}' +
    '.mem-in{position:absolute;inset:0;transition:transform .35s;transform-style:preserve-3d}' +
    '.mem-card.flip .mem-in{transform:rotateY(180deg)}' +
    '.mem-fa,.mem-ba{position:absolute;inset:0;display:grid;place-items:center;border-radius:12px;backface-visibility:hidden;-webkit-backface-visibility:hidden;font-size:clamp(20px,7vw,34px)}' +
    '.mem-fa{background:linear-gradient(135deg,var(--accent,#2ee59d),var(--blue,#5b9dff));color:var(--accent-ink,#03150f);font-weight:800}' +
    '.mem-ba{background:var(--surface-2,#142433);transform:rotateY(180deg);border:1px solid var(--border-strong,rgba(255,255,255,.12))}' +
    '.mem-card.done .mem-ba{background:rgba(46,229,157,.2);box-shadow:inset 0 0 0 3px var(--ok,#2ee59d)}' +
    '.mem-card.miss .mem-ba{box-shadow:inset 0 0 0 3px var(--warn,#ffc14d)}' +
    /* caça-palavras */
    '.ws-grid{display:grid;border-radius:12px;overflow:hidden;background:var(--surface,#0f1c2a);touch-action:none;user-select:none;-webkit-user-select:none;margin:0 auto}' +
    '.ws-cell{display:grid;place-items:center;font-weight:800;color:var(--ink,#f4f7fb);transition:background .12s}' +
    '.ws-cell.sel{background:rgba(91,157,255,.45)}' +
    '.ws-cell.fd{color:#03150f}' +
    '.ws-cell.me{background:var(--accent,#2ee59d)}' +
    '.ws-cell.op{background:var(--blue,#5b9dff)}' +
    '.ws-cell.rev{background:rgba(255,193,77,.35);color:var(--ink,#f4f7fb)}' +
    '.ws-words{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}' +
    '.ws-chip{padding:5px 12px;border-radius:999px;font-size:.85em;font-weight:700;background:var(--surface,#0f1c2a);border:1px solid var(--border-strong,rgba(255,255,255,.12))}' +
    '.ws-chip.me{background:rgba(46,229,157,.2);border-color:var(--accent,#2ee59d);text-decoration:line-through}' +
    '.ws-chip.op{background:rgba(91,157,255,.2);border-color:var(--blue,#5b9dff);text-decoration:line-through}' +
    /* quiz */
    '.qz{display:grid;gap:12px;width:100%;text-align:left}' +
    '.qz-head{display:flex;justify-content:space-between;color:var(--muted,#8b9cb3);font-size:.9em}' +
    '.qz-bar{height:8px;border-radius:9px;background:var(--surface-2,#142433);overflow:hidden}' +
    '.qz-bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,var(--accent,#2ee59d),var(--blue,#5b9dff))}' +
    '.qz-q{font-size:1.15em;font-weight:800;line-height:1.3;margin:2px 0}' +
    '.qz-opts{display:grid;gap:8px}' +
    '.qz-opt{width:100%;text-align:left;padding:14px 16px;border-radius:14px;border:1px solid var(--border-strong,rgba(255,255,255,.12));background:var(--surface,#0f1c2a);color:var(--ink,#f4f7fb);font:inherit;cursor:pointer}' +
    '.qz-opt:disabled{cursor:default;opacity:.85}' +
    '.qz-opt.sel{box-shadow:0 0 0 3px var(--blue,#5b9dff)}' +
    '.qz-opt.ok{background:var(--ok,#2ee59d);color:#03150f;border-color:transparent}' +
    '.qz-opt.bad{background:var(--danger,#ff6b7a);color:#fff;border-color:transparent}';
  document.head.appendChild(style);

  /* ---------------- 1) escolha do jogo e opções na criação da sala ---------------- */
  function typeFromLabel() {
    var l = $('selectedGameLabel'), t = l ? l.textContent.trim() : '';
    return Object.keys(GAMES).filter(function (k) { return GAMES[k] === t; })[0] || null;
  }
  function select(k, list, cur) {
    return '<select data-k="' + k + '">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
  }
  function field(label, control) { return '<label>' + label + control + '</label>'; }
  function ensurePanel() {
    var p = $('arcadeOptions');
    if (p) return p;
    var grid = document.querySelector('#lobbyForm .lobby-entry__grid');
    if (!grid) return null;
    p = document.createElement('div'); p.id = 'arcadeOptions'; p.className = 'arc-opt'; p.hidden = true;
    grid.parentNode.insertBefore(p, grid.nextSibling);
    p.addEventListener('change', function (e) {
      var t = e.target, type = p.dataset.game;
      if (!type) return;
      if (t.dataset.topic) {
        var cur = opts.quiz.topics, i = cur.indexOf(t.dataset.topic);
        if (t.checked && i < 0) cur.push(t.dataset.topic); else if (!t.checked && i >= 0) cur.splice(i, 1);
      } else if (t.dataset.k) {
        opts[type][t.dataset.k] = t.tagName === 'SELECT' && /^\d+$/.test(t.value) ? Number(t.value) : t.value;
      }
      save();
      if (type === 'words' && t.dataset.k === 'cat') renderPanel();
    });
    p.addEventListener('input', function (e) { if (e.target.dataset.k === 'words') { opts.words.words = e.target.value; save(); } });
    return p;
  }
  function renderPanel() {
    var p = ensurePanel(); if (!p) return;
    var type = typeFromLabel();
    p.hidden = !type; p.dataset.game = type || '';
    if (!type) { p.innerHTML = ''; return; }
    var o = opts[type], h = '<span class="arc-opt__title">Opções do jogo</span>';
    if (type === 'memory') {
      h += field('Tema das cartas', select('theme', THEMES.map(function (t, i) { return [i, t]; }), o.theme));
      h += field('Número de pares', select('pairs', [6, 8, 10, 12].map(function (n) { return [n, n + ' pares']; }), o.pairs));
    } else if (type === 'words') {
      h += field('Palavras', select('cat', CATS.map(function (c) { return [c, c]; }), o.cat));
      if (o.cat === 'Minhas palavras') h += '<label>As tuas palavras (3 a 10 letras, separadas por espaço ou vírgula)<textarea data-k="words" rows="2" maxlength="200" placeholder="sol, mar, lua">' + (o.words || '').replace(/</g, '&lt;') + '</textarea></label>';
      h += field('Tamanho da grelha', select('gsize', [8, 10, 12].map(function (n) { return [n, n + '×' + n]; }), o.gsize));
    } else {
      h += '<label>Temas das perguntas</label><div class="arc-topics">' + TOPICS.map(function (t) { return '<label><input type="checkbox" data-topic="' + t + '"' + (o.topics.indexOf(t) > -1 ? ' checked' : '') + '> ' + t + '</label>'; }).join('') + '</div>';
      h += field('Número de perguntas', select('n', [5, 10, 15].map(function (n) { return [n, n + ' perguntas']; }), o.n));
      h += field('Tempo por pergunta', select('qt', [10, 15, 20].map(function (n) { return [n, n + ' segundos']; }), o.qt));
      h += field('Dificuldade', select('diff', ['Fácil', 'Médio', 'Difícil'].map(function (d) { return [d, d]; }), o.diff));
    }
    p.innerHTML = h;
  }
  var label = $('selectedGameLabel');
  if (label) new MutationObserver(renderPanel).observe(label, { childList: true, characterData: true, subtree: true });
  renderPanel();

  // Os cartões do Arcade abrem o mesmo formulário dos outros jogos; só o nome e as opções mudam.
  var opening = false;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.lobby-game-button');
    if (!btn || opening) return;
    var t = btn.dataset.game;
    if (!GAMES[t]) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var base = document.querySelector('.lobby-game-button[data-game="tictactoe"]');
    opening = true; try { base.click(); } finally { opening = false; }
    var l = $('selectedGameLabel'); if (l) l.textContent = GAMES[t];
  }, true);

  // Ao criar a sala, o pedido sai com o jogo e as opções escolhidas.
  var nativeSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    if (typeof data === 'string' && data.indexOf('"game-create"') !== -1) {
      try {
        var m = JSON.parse(data), t = typeFromLabel();
        if (m && m.type === 'game-create' && t && m.gameType === 'tictactoe') {
          var o = JSON.parse(JSON.stringify(opts[t]));
          if (t === 'quiz' && !o.topics.length) o.topics = TOPICS.slice();
          m.gameType = t; m.options = o;
          data = JSON.stringify(m);
        }
      } catch (e) {}
    }
    return nativeSend.call(this, data);
  };

  /* ---------------- 2) acompanhar a partida (sem tocar no games.js) ---------------- */
  var stage = null, quizTimer = null, wsDrag = false, wsPending = false;
  function onMessage(ev) {
    if (typeof ev.data !== 'string' || ev.data.indexOf('"state"') === -1) return;
    var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (!m || !m.state) return;
    if (m.type === 'game-created' || m.type === 'game-joined' || m.type === 'game-rejoined') { arc.sym = m.symbol; arc.spec = !!m.spectator; }
    arc.skew = (m.state.serverTime || Date.now()) - Date.now();
    arc.S = GAMES[m.state.gameType] ? m.state : null;
    paint();
  }
  var NativeWS = window.WebSocket;
  function WS(url, protocols) {
    var ws = protocols !== undefined ? new NativeWS(url, protocols) : new NativeWS(url);
    arc.ws = ws; ws.addEventListener('message', onMessage);
    return ws;
  }
  WS.prototype = NativeWS.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { WS[k] = NativeWS[k]; });
  window.WebSocket = WS;

  var sendMove = function (o) { if (arc.ws && arc.ws.readyState === 1) arc.ws.send(JSON.stringify(o)); };
  var serverNow = function () { return Date.now() + arc.skew; };
  var mySym = function () { return arc.spec ? 'X' : arc.sym; };
  var oppSym = function () { return mySym() === 'X' ? 'O' : 'X'; };
  var nameOf = function (s) { return (arc.S.names && arc.S.names[s]) || (s === 'X' ? 'Jogador X' : 'Jogador O'); };
  function canPlay() { var S = arc.S; return !arc.spec && !!(S.players && S.players.X && S.players.O) && !S.winner && !S.disconnected; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function scoreRow(scores, unit, turn) {
    var row = el('div', 'arc-score');
    ['X', 'O'].forEach(function (s) {
      var mine = !arc.spec && s === arc.sym, c = el('div', 'arc-chip' + (mine ? ' me' : '') + (turn === s ? ' turn' : ''));
      c.append(el('small', '', nameOf(s) + (mine ? ' (tu)' : '')), el('strong', '', String(scores[s])), el('em', '', unit));
      row.append(c);
    });
    return row;
  }
  function stopQuizTimer() { if (quizTimer) { clearInterval(quizTimer); quizTimer = null; } }
  function ensureStage() {
    if (stage && stage.isConnected) return stage;
    var b = $('board'); if (!b || !b.parentNode) return null;
    stage = document.createElement('div'); stage.id = 'arcadeStage'; stage.hidden = true;
    b.parentNode.insertBefore(stage, b.nextSibling);
    return stage;
  }

  function paintMemory(box) {
    var S = arc.S, a = S.arcade, n = a.shown.length, cols = n === 24 ? 6 : n === 12 ? 3 : 4;
    var wrap = el('div', 'arc-wrap'), grid = el('div', 'mem-grid');
    grid.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
    var myTurn = canPlay() && S.turn === arc.sym;
    a.shown.forEach(function (face, i) {
      var missed = !!(a.hide && a.hide.indexOf(i) > -1);
      var c = el('button', 'mem-card' + (face !== null ? ' flip' : '') + (a.matched[i] ? ' done' : '') + (missed ? ' miss' : ''));
      c.type = 'button';
      var inner = el('span', 'mem-in'); inner.append(el('span', 'mem-fa', '?'), el('span', 'mem-ba', face || ''));
      c.append(inner);
      c.setAttribute('aria-label', face ? 'Carta ' + (i + 1) + ': ' + face : 'Carta ' + (i + 1) + ' virada para baixo');
      c.onclick = function () { if (myTurn && !a.matched[i] && (face === null || missed)) sendMove({ type: 'game-move', card: i }); };
      grid.append(c);
    });
    wrap.append(scoreRow(a.scores, 'pares', S.turn), grid);
    box.append(wrap);
  }

  function paintWords(box) {
    if (wsDrag) { wsPending = true; return; }                       // não redesenhar a meio de um arrasto
    var S = arc.S, a = S.arcade, n = a.size, can = canPlay();
    var wrap = el('div', 'arc-wrap'), W = Math.min(box.clientWidth || 340, 440), cs = Math.floor(W / n);
    var grid = el('div', 'ws-grid');
    grid.style.width = cs * n + 'px'; grid.style.gridTemplateColumns = 'repeat(' + n + ',' + cs + 'px)';
    var owner = {};
    a.words.forEach(function (w) { if (w.cells) w.cells.forEach(function (p) { owner[p[0] + ',' + p[1]] = w.by ? (w.by === arc.sym ? 'me' : 'op') : 'rev'; }); });
    var cells = [];
    for (var i = 0; i < n; i++) {
      cells.push([]);
      for (var j = 0; j < n; j++) {
        var o = owner[i + ',' + j], c = el('div', 'ws-cell' + (o ? ' ' + o + (o === 'rev' ? '' : ' fd') : ''), a.grid[i][j]);
        c.style.cssText = 'width:' + cs + 'px;height:' + cs + 'px;font-size:' + Math.floor(cs * 0.55) + 'px';
        cells[i].push(c); grid.append(c);
      }
    }
    var chips = el('div', 'ws-words');
    a.words.forEach(function (w) { chips.append(el('span', 'ws-chip' + (w.by ? ' ' + (w.by === arc.sym ? 'me' : 'op') : ''), w.w)); });
    var s0 = null, sel = [];
    var clamp = function (v) { return Math.min(n - 1, Math.max(0, v)); };
    var at = function (e) { var r = grid.getBoundingClientRect(); return [clamp(Math.floor((e.clientY - r.top) / cs)), clamp(Math.floor((e.clientX - r.left) / cs))]; };
    var line = function (p, q) {
      var dr = q[0] - p[0], dc = q[1] - p[1]; if (!dr && !dc) return [p];
      var st = Math.round(Math.atan2(dr, dc) / (Math.PI / 4)), sr = Math.round(Math.sin(st * Math.PI / 4)), sc = Math.round(Math.cos(st * Math.PI / 4));
      var len = Math.round(Math.hypot(dr, dc) / (sr && sc ? 1.414 : 1)), out = [];
      for (var k = 0; k <= len; k++) { var r = p[0] + sr * k, c = p[1] + sc * k; if (r < 0 || r >= n || c < 0 || c >= n) break; out.push([r, c]); }
      return out;
    };
    var draw = function (l) { sel.forEach(function (p) { cells[p[0]][p[1]].classList.remove('sel'); }); sel = l; sel.forEach(function (p) { cells[p[0]][p[1]].classList.add('sel'); }); };
    if (can) {
      grid.onpointerdown = function (e) { wsDrag = true; grid.setPointerCapture(e.pointerId); s0 = at(e); draw([s0]); };
      grid.onpointermove = function (e) { if (s0) draw(line(s0, at(e))); };
      grid.onpointerup = grid.onpointercancel = function () {
        if (!s0) return;
        var l = sel.slice(); s0 = null; draw([]); wsDrag = false;
        if (l.length > 1) sendMove({ type: 'game-move', from: l[0], to: l[l.length - 1] });
        if (wsPending) { wsPending = false; paint(); }
      };
    }
    wrap.append(scoreRow(a.scores, 'palavras', null), grid, chips);
    box.append(wrap);
  }

  function qzReveal(a) {
    var r = a.reveal;
    if (arc.spec) return 'Resposta certa: ' + a.question.o[r.a];
    var mine = r[arc.sym];
    if (!mine) return 'Tempo esgotado ⏱';
    return mine.pts > 0 ? 'Certo! +' + mine.pts + ' 🎉' : 'Errado 😬';
  }
  function paintQuiz(box) {
    var S = arc.S, a = S.arcade, wrap = el('div', 'arc-wrap');
    wrap.append(scoreRow(a.scores, 'pontos', null));
    var q = el('div', 'qz');
    if (a.phase === 'wait' || a.phase === 'done' || !a.question) {
      q.append(el('p', 'arc-msg', a.phase === 'done' ? '🏁 Fim do quiz!' : (S.players && S.players.X && S.players.O ? '⏳ A preparar o quiz…' : '⏳ A aguardar o adversário…')));
      wrap.append(q); box.append(wrap); stopQuizTimer(); return;
    }
    var head = el('div', 'qz-head'), clock = el('span', '', ''), bar = el('div', 'qz-bar'), fill = el('i');
    head.append(el('span', '', 'Pergunta ' + (a.qi + 1) + '/' + a.n + ' · ' + a.question.t), clock);
    bar.append(fill);
    var opts4 = el('div', 'qz-opts'), msg = el('p', 'arc-msg');
    var started = serverNow() >= a.qStart, over = serverNow() >= a.qStart + a.qt * 1000;
    var can = canPlay() && a.phase === 'question' && started && !over && !a.mine;
    a.question.o.forEach(function (text, k) {
      var cls = 'qz-opt';
      if (a.mine && a.mine.k === k) cls += ' sel';
      if (a.phase === 'reveal' && a.reveal) { if (k === a.reveal.a) cls += ' ok'; else if (a.mine && a.mine.k === k) cls += ' bad'; }
      var btn = el('button', cls, text); btn.type = 'button'; btn.disabled = !can;
      btn.onclick = function () { if (can) sendMove({ type: 'game-move', answer: k }); };
      opts4.append(btn);
    });
    q.append(head, bar, el('div', 'qz-q', a.question.q), opts4, msg);
    wrap.append(q); box.append(wrap);
    stopQuizTimer();
    if (a.phase === 'reveal' && a.reveal) {
      msg.textContent = qzReveal(a) + '  ·  ' + nameOf('X') + ' +' + ((a.reveal.X && a.reveal.X.pts) || 0) + ' · ' + nameOf('O') + ' +' + ((a.reveal.O && a.reveal.O.pts) || 0);
      fill.style.width = '0%'; return;
    }
    // contagem decrescente local (quem decide quando acaba é o servidor)
    var tick = function () {
      var cur = arc.S && arc.S.arcade, now = serverNow();
      if (!cur || cur.phase !== 'question') { stopQuizTimer(); return; }
      if (now < cur.qStart) { clock.textContent = ''; fill.style.width = '100%'; msg.textContent = 'Prepara-te… ' + Math.ceil((cur.qStart - now) / 1000); return; }
      if (!started) { paint(); return; }                                          // a pergunta acabou de começar: ativa os botões
      var left = cur.qStart + cur.qt * 1000 - now;
      clock.textContent = '⏱ ' + Math.max(0, Math.ceil(left / 1000)) + 's';
      fill.style.width = Math.max(0, Math.min(100, left / (cur.qt * 1000) * 100)) + '%';
      msg.textContent = arc.spec ? '👀 A assistir' : cur.mine ? 'Resposta enviada… a aguardar o adversário' : left <= 0 ? 'Tempo esgotado ⏱' : 'Quanto mais rápido, mais pontos!';
      if (left <= 0) opts4.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
    };
    tick(); quizTimer = setInterval(tick, 200);
  }

  function paint() {
    var st = ensureStage(), S = arc.S;
    if (!st) return;
    if (!S) { stopQuizTimer(); wsDrag = false; wsPending = false; st.hidden = true; st.innerHTML = ''; document.body.classList.remove('arcade-active'); return; }
    document.body.classList.add('arcade-active'); st.hidden = false;
    if (S.gameType === 'words' && wsDrag) { wsPending = true; return; }
    st.innerHTML = '';
    if (S.gameType === 'memory') paintMemory(st); else if (S.gameType === 'words') paintWords(st); else paintQuiz(st);
    fixStatus();
  }

  // O texto de estado é do sistema (para o Memória, por turnos, serve). Caça-palavras e Quiz não têm turnos.
  var statusBusy = false;
  function fixStatus() {
    var S = arc.S, el0 = $('gameStatus');
    if (!S || !el0 || statusBusy) return;
    statusBusy = true;
    try {
      if (S.gameType !== 'memory') el0.classList.remove('my-turn');
      var connected = !!(S.players && S.players[oppSym()]);
      if (!arc.spec && !S.winner && !S.disconnected && connected) {
        if (S.gameType === 'words') el0.textContent = '🔎 Arrasta o dedo sobre as palavras!';
        else if (S.gameType === 'quiz') el0.textContent = S.arcade.phase === 'question' ? '⚡ Responde depressa!' : S.arcade.phase === 'reveal' ? '✅ A resposta certa' : '⏳ A preparar…';
      }
    } finally { statusObs.takeRecords(); statusBusy = false; }
  }
  var statusObs = new MutationObserver(function () { if (!statusBusy) fixStatus(); });
  var gs = $('gameStatus');
  if (gs) statusObs.observe(gs, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
})();
