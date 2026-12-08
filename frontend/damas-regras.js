/* 2-ON GAMES — regra de captura nas Damas: "obrigatória" ou "livre".
 * Quem cria a sala escolhe; os dois jogadores veem a regra em jogo.
 * Carrega ANTES de games.js para poder acompanhar as mensagens do WebSocket. */
(function () {
  'use strict';
  var KEY = '2on_damas_captura';
  var TEXT = { forced: 'Captura obrigatória', free: 'Captura livre' };
  var choice = 'forced';
  try { if (localStorage.getItem(KEY) === 'free') choice = 'free'; } catch (e) {}

  // ---- estilos (num só sítio, sem mexer no games.css) ----
  var style = document.createElement('style');
  style.textContent =
    '.capture-rule{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:4px 0 12px;padding:10px 12px;border:1px solid rgba(255,255,255,.12);border-radius:12px}' +
    '.capture-rule[hidden],.capture-rule-badge[hidden]{display:none}' +
    '.capture-rule__title{font-weight:700;width:100%}' +
    '.capture-rule label{display:flex;align-items:center;gap:6px;cursor:pointer;flex:1 1 150px}' +
    '.capture-rule small{opacity:.7;display:block;font-size:.78em}' +
    '.capture-rule-badge{display:inline-block;margin:0 0 8px;padding:4px 10px;border-radius:999px;font-size:.82em;font-weight:600;background:rgba(53,224,161,.14);border:1px solid rgba(53,224,161,.45)}' +
    'body.rule-free .checkers-board .checkers-cell.must:after{border-color:rgba(53,224,161,.75)}';
  document.head.appendChild(style);

  // ---- 1) escolha no formulário (só aparece quando o jogo é Damas) ----
  function ensurePicker() {
    var existing = document.getElementById('captureRulePicker');
    if (existing) return existing;
    var grid = document.querySelector('#lobbyForm .lobby-entry__grid');
    if (!grid) return null;
    var wrap = document.createElement('div');
    wrap.id = 'captureRulePicker';
    wrap.className = 'capture-rule';
    wrap.hidden = true;
    wrap.innerHTML =
      '<span class="capture-rule__title">Regra de captura</span>' +
      '<label><input type="radio" name="captureRule" value="forced"><span>Obrigatória<small>tens de capturar quando puderes</small></span></label>' +
      '<label><input type="radio" name="captureRule" value="free"><span>Livre<small>capturas só se quiseres</small></span></label>';
    grid.parentNode.insertBefore(wrap, grid.nextSibling);
    wrap.querySelector('input[value="' + choice + '"]').checked = true;
    wrap.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'captureRule') {
        choice = e.target.value === 'free' ? 'free' : 'forced';
        try { localStorage.setItem(KEY, choice); } catch (err) {}
      }
    });
    return wrap;
  }
  function refreshPicker() {
    var label = document.getElementById('selectedGameLabel');
    var picker = ensurePicker();
    if (picker && label) picker.hidden = label.textContent.trim() !== 'Damas';
  }
  var gameLabel = document.getElementById('selectedGameLabel');
  if (gameLabel) new MutationObserver(refreshPicker).observe(gameLabel, { childList: true, characterData: true, subtree: true });
  refreshPicker();

  // ---- 2) envia a regra escolhida ao criar a partida ----
  var nativeSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    if (typeof data === 'string' && data.indexOf('"game-create"') !== -1) {
      try {
        var m = JSON.parse(data);
        if (m && m.type === 'game-create' && m.gameType === 'checkers') {
          m.captureRule = choice;
          data = JSON.stringify(m);
        }
      } catch (e) {}
    }
    return nativeSend.call(this, data);
  };

  // ---- 3) mostra a regra aos dois jogadores ----
  function showRule(rule) {
    var badge = document.getElementById('captureRuleBadge');
    var board = document.getElementById('board');
    if (!rule) {
      if (badge) badge.hidden = true;
      document.body.classList.remove('rule-free');
      return;
    }
    if (!badge && board && board.parentNode) {
      badge = document.createElement('div');
      badge.id = 'captureRuleBadge';
      badge.className = 'capture-rule-badge';
      board.parentNode.insertBefore(badge, board);
    }
    if (badge) { badge.hidden = false; badge.textContent = '♟ ' + TEXT[rule]; }
    document.body.classList.toggle('rule-free', rule === 'free');
  }
  function onMessage(event) {
    if (typeof event.data !== 'string' || event.data.indexOf('"state"') === -1) return;
    try {
      var m = JSON.parse(event.data), st = m && m.state;
      if (!st) return;
      showRule(st.gameType === 'checkers' ? ((st.checkers && st.checkers.captureRule) === 'free' ? 'free' : 'forced') : null);
    } catch (e) {}
  }
  var NativeWS = window.WebSocket;
  function WS(url, protocols) {
    var ws = protocols !== undefined ? new NativeWS(url, protocols) : new NativeWS(url);
    ws.addEventListener('message', onMessage);
    return ws;
  }
  WS.prototype = NativeWS.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { WS[k] = NativeWS[k]; });
  window.WebSocket = WS;
})();
