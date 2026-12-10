/**
 * 2-ON GAMES — Arcade: Jogo da Memória, Caça-palavras e Quiz Relâmpago.
 * Funções puras, servidor-autoritativo (o cliente só envia intenções).
 * Mesma interface dos outros jogos de game-engine.js:
 *   options(o) · create(opts) · move(g, sym, m) · passTurn(g) · view(g, sym) · tick(g, now, ctx)
 * "tick" é chamado pelo servidor para jogos com tempo próprio (Quiz).
 */
'use strict';
const crypto = require('crypto');

const TEST = process.env.ARCADE_TEST === '1';          // só nos testes automáticos: tempos curtos
const other = s => (s === 'X' ? 'O' : 'X');
const rint = n => crypto.randomInt(n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bad = error => ({ ok: false, error });
const inList = (v, list, d) => (list.includes(v) ? v : d);
const decide = (x, o) => (x > o ? 'X' : o > x ? 'O' : 'draw');

/* ============================ Jogo da Memória ============================ */
const THEMES = [
  { n: 'Animais', e: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔'.split(' ') },
  { n: 'Frutas', e: '🍎 🍌 🍇 🍓 🍉 🍍 🥭 🍒 🍑 🥝 🍋 🍐'.split(' ') },
  { n: 'Desporto', e: '⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🥊 ⛳ 🏹'.split(' ') },
  { n: 'Transportes', e: '🚗 🚕 🚌 🚓 🚑 🚒 🚜 🚁 🚀 🚲 🛵 🚂'.split(' ') }
];
const memory = {
  THEMES,
  options(o) {
    o = o || {};
    return { theme: inList(Number(o.theme), [0, 1, 2, 3], 0), pairs: inList(Number(o.pairs), [6, 8, 10, 12], 8) };
  },
  create(opts) {
    const o = memory.options(opts);
    const faces = shuffle(THEMES[o.theme].e.slice()).slice(0, o.pairs);
    const deck = shuffle([...faces, ...faces]);
    return {
      type: 'memory', theme: o.theme, pairs: o.pairs, deck,
      shown: Array(deck.length).fill(null), matched: Array(deck.length).fill(false),
      flipped: [], hide: null, scores: { X: 0, O: 0 }, turn: 'X', winner: null
    };
  },
  move(g, sym, m) {
    if (g.winner) return bad('A partida já terminou.');
    if (g.turn !== sym) return bad('Não é a tua vez.');
    const i = m && m.card;
    if (!Number.isInteger(i) || i < 0 || i >= g.deck.length) return bad('Carta inválida.');
    if (g.matched[i] || g.flipped.includes(i)) return bad('Essa carta já está virada.');
    if (g.hide) { g.hide.forEach(k => { g.shown[k] = null; }); g.hide = null; }   // esconde o par falhado da jogada anterior
    g.flipped.push(i); g.shown[i] = g.deck[i];
    const last = { card: i };
    if (g.flipped.length === 2) {
      const [a, b] = g.flipped; g.flipped = [];
      if (g.deck[a] === g.deck[b]) {                                              // par: ponto e joga outra vez
        g.matched[a] = g.matched[b] = true; g.scores[sym]++; last.match = [a, b];
        if (g.matched.every(Boolean)) { g.winner = decide(g.scores.X, g.scores.O); g.turn = null; }
      } else { g.hide = [a, b]; g.turn = other(sym); last.miss = [a, b]; }        // falhou: passa a vez
    }
    return { ok: true, last };
  },
  passTurn(g) {                                                                  // tempo esgotado
    if (g.winner) return;
    if (g.hide) { g.hide.forEach(k => { g.shown[k] = null; }); g.hide = null; }
    g.flipped.forEach(k => { g.shown[k] = null; }); g.flipped = [];
    g.turn = other(g.turn);
  },
  view: g => ({ theme: THEMES[g.theme].n, pairs: g.pairs, shown: g.shown.slice(), matched: g.matched.slice(), hide: g.hide, scores: g.scores })
};

/* ============================== Caça-palavras ============================== */
const WC = {
  Animais: 'LEAO ZEBRA GIRAFA MACACO TIGRE COBRA HIENA PANDA CAVALO GALINHA PATO ELEFANTE',
  Frutas: 'BANANA MANGA LARANJA ABACAXI MELAO UVA PERA CAJU COCO LIMAO GOIABA MAMAO',
  Cores: 'AZUL VERDE ROSA PRETO BRANCO CINZA AMARELO ROXO DOURADO CASTANHO VERMELHO BEGE',
  Lusofonia: 'ANGOLA BRASIL PORTUGAL MOCAMBIQUE CABOVERDE GUINE TIMOR SAOTOME MACAU LUANDA MAPUTO LISBOA'
};
Object.keys(WC).forEach(k => { WC[k] = WC[k].split(' '); });
const DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1]];
const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function placeWords(list, n) {
  const grid = Array.from({ length: n }, () => Array(n).fill(''));
  const placed = [];
  [...list].sort((a, b) => b.length - a.length).forEach(w => {
    for (let t = 0; t < 400; t++) {
      const [dr, dc] = DIRS[rint(4)], r = rint(n), c = rint(n);
      const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
      if (er < 0 || er >= n || ec < 0 || ec >= n) continue;
      let ok = true;
      for (let k = 0; k < w.length; k++) { const x = grid[r + dr * k][c + dc * k]; if (x && x !== w[k]) { ok = false; break; } }
      if (!ok) continue;
      for (let k = 0; k < w.length; k++) grid[r + dr * k][c + dc * k] = w[k];
      placed.push({ w, r, c, dr, dc, by: null, cells: null });
      return;
    }
  });
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!grid[i][j]) grid[i][j] = ALPHA[rint(26)];
  return { grid, placed };
}
const wordCells = x => Array.from({ length: x.w.length }, (_, k) => [x.r + x.dr * k, x.c + x.dc * k]);

const words = {
  CATEGORIES: [...Object.keys(WC), 'Minhas palavras'],
  options(o) {
    o = o || {};
    const custom = [...new Set((Array.isArray(o.words) ? o.words : String(o.words || '').split(/[\s,;]+/)).map(norm).filter(w => w.length >= 3 && w.length <= 10))].slice(0, 10);
    let cat = inList(o.cat, words.CATEGORIES, 'Animais');
    if (cat === 'Minhas palavras' && custom.length < 3) cat = 'Animais';
    return { cat, gsize: inList(Number(o.gsize), [8, 10, 12], 10), words: cat === 'Minhas palavras' ? custom : [] };
  },
  create(opts) {
    const o = words.options(opts);
    let size = o.gsize, list;
    if (o.cat === 'Minhas palavras') {
      list = o.words;
      const ml = Math.max(...list.map(w => w.length)), lt = list.reduce((s, w) => s + w.length, 0);
      size = [8, 10, 12, 14].find(s => s >= Math.max(o.gsize, ml) && lt <= s * s * 0.4) || 14;
    } else {
      list = shuffle(WC[o.cat].filter(w => w.length <= size)).slice(0, { 8: 5, 10: 7, 12: 9 }[size]);
    }
    let res;
    for (let t = 0; t < 8; t++) { res = placeWords(list, size); if (res.placed.length >= 3) break; }
    return { type: 'words', size, grid: res.grid, words: res.placed, scores: { X: 0, O: 0 }, turn: null, winner: null };
  },
  move(g, sym, m) {
    if (g.winner) return bad('A partida já terminou.');
    const f = m && m.from, t = m && m.to, n = g.size;
    if (!Array.isArray(f) || !Array.isArray(t) || ![f[0], f[1], t[0], t[1]].every(v => Number.isInteger(v) && v >= 0 && v < n)) return bad('Seleção inválida.');
    const ar = Math.abs(t[0] - f[0]), ac = Math.abs(t[1] - f[1]);
    if ((ar === 0 && ac === 0) || !(ar === 0 || ac === 0 || ar === ac)) return { ok: true, last: null };   // não é uma linha reta
    const dr = Math.sign(t[0] - f[0]), dc = Math.sign(t[1] - f[1]), len = Math.max(ar, ac) + 1;
    const cells = Array.from({ length: len }, (_, k) => [f[0] + dr * k, f[1] + dc * k]);
    const str = cells.map(([r, c]) => g.grid[r][c]).join(''), rev = [...str].reverse().join('');
    const w = g.words.find(x => !x.by && (x.w === str || x.w === rev));
    if (!w) return { ok: true, last: null };                                                               // falhou: sem efeito
    w.by = sym; w.cells = cells; g.scores[sym]++;
    const total = g.words.length, found = g.scores.X + g.scores.O;
    if (g.scores[sym] > total / 2 || found === total) g.winner = decide(g.scores.X, g.scores.O);          // maioria ou tudo encontrado
    return { ok: true, last: { by: sym, word: w.w, cells } };
  },
  passTurn() {},
  view: g => ({
    size: g.size, grid: g.grid.map(r => r.join('')), scores: g.scores,
    words: g.words.map(x => ({ w: x.w, by: x.by, cells: x.by ? x.cells : (g.winner ? wordCells(x) : null) }))
  })
};

/* ============================== Quiz Relâmpago ============================== */
// Cada pergunta: q = pergunta, o = [certa, errada, errada, errada] (as opções são baralhadas), d = dificuldade 0-2
const Q = (q, o, d) => ({ q, o, d });
const BANK = {
  'Geografia': [
    Q('Qual é a capital de Portugal?', ['Lisboa', 'Porto', 'Coimbra', 'Faro'], 0),
    Q('Qual é a capital de Angola?', ['Luanda', 'Benguela', 'Huambo', 'Lobito'], 0),
    Q('Qual é a capital de Moçambique?', ['Maputo', 'Beira', 'Nampula', 'Matola'], 0),
    Q('Qual é o maior país da América do Sul?', ['Brasil', 'Argentina', 'Peru', 'Colômbia'], 0),
    Q('Qual é o maior oceano do mundo?', ['Pacífico', 'Atlântico', 'Índico', 'Ártico'], 0),
    Q('Qual é a capital do Brasil?', ['Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador'], 0),
    Q('Em que continente fica o Egito?', ['África', 'Ásia', 'Europa', 'Oceânia'], 0),
    Q('Qual é a capital de Cabo Verde?', ['Praia', 'Mindelo', 'Sal Rei', 'Tarrafal'], 1),
    Q('Qual é a capital da Guiné-Bissau?', ['Bissau', 'Bafatá', 'Gabú', 'Cacheu'], 1),
    Q('Qual é o maior deserto quente do mundo?', ['Sara', 'Gobi', 'Kalahari', 'Atacama'], 1),
    Q('Qual é o rio mais longo de África?', ['Nilo', 'Congo', 'Níger', 'Zambeze'], 1),
    Q('O ponto mais alto de Portugal (incluindo as ilhas) fica na ilha…', ['do Pico', 'da Madeira', 'de São Miguel', 'do Faial'], 2)
  ],
  'História': [
    Q('Quem chegou ao Brasil em 1500?', ['Pedro Álvares Cabral', 'Vasco da Gama', 'Bartolomeu Dias', 'Fernão de Magalhães'], 0),
    Q('Quem foi o primeiro rei de Portugal?', ['D. Afonso Henriques', 'D. Dinis', 'D. João I', 'D. Manuel I'], 0),
    Q('Em que ano foi a Revolução dos Cravos?', ['1974', '1968', '1980', '1961'], 0),
    Q('Em que ano começou a Primeira Guerra Mundial?', ['1914', '1939', '1918', '1905'], 0),
    Q('Em que ano o Homem pisou a Lua pela primeira vez?', ['1969', '1961', '1972', '1957'], 0),
    Q('Quem foi o primeiro presidente negro da África do Sul?', ['Nelson Mandela', 'Desmond Tutu', 'Thabo Mbeki', 'Kofi Annan'], 0),
    Q('Em que ano Vasco da Gama chegou à Índia?', ['1498', '1492', '1500', '1488'], 1),
    Q('Em que ano Angola proclamou a independência?', ['1975', '1974', '1980', '1961'], 1),
    Q('Em que ano o Brasil declarou a independência de Portugal?', ['1822', '1808', '1889', '1500'], 1),
    Q('Em que ano caiu o Muro de Berlim?', ['1989', '1991', '1985', '1979'], 1),
    Q('Em que ano foi o grande terramoto de Lisboa?', ['1755', '1650', '1807', '1910'], 1),
    Q('Quem iniciou, em 1519, a primeira viagem de circum-navegação do globo?', ['Fernão de Magalhães', 'Vasco da Gama', 'Cristóvão Colombo', 'Bartolomeu Dias'], 2)
  ],
  'Ciência': [
    Q('Qual é o planeta mais próximo do Sol?', ['Mercúrio', 'Vénus', 'Terra', 'Marte'], 0),
    Q('Qual é o maior planeta do Sistema Solar?', ['Júpiter', 'Saturno', 'Neptuno', 'Urano'], 0),
    Q('Quantos planetas tem o Sistema Solar?', ['8', '9', '7', '10'], 0),
    Q('Qual é o órgão que bombeia o sangue no corpo?', ['Coração', 'Fígado', 'Pulmão', 'Rim'], 0),
    Q('Qual é a fórmula química da água?', ['H2O', 'CO2', 'O2', 'NaCl'], 0),
    Q('A que temperatura ferve a água ao nível do mar?', ['100 °C', '90 °C', '120 °C', '80 °C'], 0),
    Q('Quem formulou a teoria da relatividade?', ['Albert Einstein', 'Isaac Newton', 'Galileu Galilei', 'Niels Bohr'], 0),
    Q('Quantos ossos tem o corpo de um adulto?', ['206', '106', '306', '256'], 1),
    Q('Que gás absorvem as plantas na fotossíntese?', ['Dióxido de carbono', 'Oxigénio', 'Azoto', 'Hidrogénio'], 1),
    Q('Qual é o símbolo químico do ouro?', ['Au', 'Ag', 'Al', 'Ar'], 1),
    Q('Qual é o único metal líquido à temperatura ambiente?', ['Mercúrio', 'Ferro', 'Chumbo', 'Cobre'], 1),
    Q('Qual é, aproximadamente, a velocidade da luz no vácuo?', ['300 000 km/s', '30 000 km/s', '3 000 km/s', '3 000 000 km/s'], 2)
  ],
  'Desporto': [
    Q('Quantos jogadores tem cada equipa de futebol em campo?', ['11', '10', '12', '9'], 0),
    Q('Em que país nasceu Cristiano Ronaldo?', ['Portugal', 'Brasil', 'Espanha', 'Angola'], 0),
    Q('Quantos anéis tem o símbolo olímpico?', ['5', '4', '6', '7'], 0),
    Q('Qual é a cor do cartão que expulsa um jogador de futebol?', ['Vermelho', 'Amarelo', 'Azul', 'Verde'], 0),
    Q('Quem é conhecido como "o Rei do Futebol"?', ['Pelé', 'Maradona', 'Cristiano Ronaldo', 'Eusébio'], 0),
    Q('Que seleção venceu o Euro 2016 de futebol?', ['Portugal', 'França', 'Alemanha', 'Espanha'], 0),
    Q('Quem venceu o Mundial de futebol de 2022?', ['Argentina', 'França', 'Brasil', 'Croácia'], 1),
    Q('Em que cidade se realizaram os Jogos Olímpicos de 2016?', ['Rio de Janeiro', 'Londres', 'Pequim', 'Tóquio'], 1),
    Q('Em que desporto se marcam os pontos 15, 30 e 40?', ['Ténis', 'Squash', 'Badminton', 'Ténis de mesa'], 1),
    Q('Quantos jogadores de cada equipa estão em campo no basquetebol?', ['5', '6', '7', '4'], 1),
    Q('Que país organizou o Mundial de futebol de 2014?', ['Brasil', 'Alemanha', 'África do Sul', 'Rússia'], 1),
    Q('Qual é a distância oficial de uma maratona?', ['42,195 km', '40 km', '21,097 km', '50 km'], 2)
  ],
  'Língua e Cultura': [
    Q('Quem escreveu "Os Lusíadas"?', ['Luís de Camões', 'Fernando Pessoa', 'José Saramago', 'Eça de Queirós'], 0),
    Q('Qual é o doce português famoso associado a Belém?', ['Pastel de nata', 'Pão de ló', 'Bolo-rei', 'Arroz-doce'], 0),
    Q('Qual é o estilo musical português associado a Amália Rodrigues?', ['Fado', 'Samba', 'Kuduro', 'Bossa nova'], 0),
    Q('Qual é o ritmo de Cabo Verde associado a Cesária Évora?', ['Morna', 'Fado', 'Samba', 'Kizomba'], 0),
    Q('Qual é a festa brasileira que antecede a Quaresma?', ['Carnaval', 'Festa Junina', 'Círio de Nazaré', 'Réveillon'], 0),
    Q('Quem escreveu "Mensagem"?', ['Fernando Pessoa', 'Luís de Camões', 'Sophia de Mello Breyner', 'Miguel Torga'], 1),
    Q('Que escritor português ganhou o Prémio Nobel da Literatura em 1998?', ['José Saramago', 'Fernando Pessoa', 'António Lobo Antunes', 'Eça de Queirós'], 1),
    Q('Em quantos países o português é língua oficial?', ['9', '7', '5', '12'], 1),
    Q('De que país é originária a kizomba?', ['Angola', 'Brasil', 'Cabo Verde', 'Moçambique'], 1),
    Q('Qual é o prato nacional do Brasil, de feijão preto e carnes?', ['Feijoada', 'Moqueca', 'Acarajé', 'Churrasco'], 1),
    Q('Que prato português leva bacalhau, batata, ovos e cebola?', ['Bacalhau à Brás', 'Cozido', 'Feijoada', 'Francesinha'], 1),
    Q('Além do tétum, qual é a língua oficial de Timor-Leste?', ['Português', 'Inglês', 'Indonésio', 'Malaio'], 1)
  ],
  'Natureza': [
    Q('Qual é o maior animal do planeta?', ['Baleia-azul', 'Elefante', 'Tubarão-baleia', 'Lula-gigante'], 0),
    Q('Qual é o maior animal terrestre?', ['Elefante-africano', 'Girafa', 'Rinoceronte', 'Hipopótamo'], 0),
    Q('Quantas patas tem uma aranha?', ['8', '6', '10', '4'], 0),
    Q('Qual é o animal mais rápido em terra?', ['Chita', 'Leão', 'Cavalo', 'Avestruz'], 0),
    Q('De que se alimenta sobretudo o panda-gigante?', ['Bambu', 'Peixe', 'Carne', 'Frutos'], 0),
    Q('Qual é o único mamífero capaz de voar?', ['Morcego', 'Gaivota', 'Esquilo', 'Lagarto'], 0),
    Q('Quantos dias demora a Terra a dar uma volta ao Sol (aprox.)?', ['365', '300', '400', '180'], 0),
    Q('Que ave não voa e é típica da Antártida?', ['Pinguim', 'Avestruz', 'Kiwi', 'Gaivota'], 1),
    Q('Qual é o maior felino do mundo?', ['Tigre', 'Leão', 'Jaguar', 'Leopardo'], 1),
    Q('Que árvore dá a cortiça?', ['Sobreiro', 'Carvalho', 'Pinheiro', 'Eucalipto'], 1),
    Q('Quantos corações tem um polvo?', ['3', '1', '2', '8'], 2),
    Q('Em que camada da atmosfera vivemos?', ['Troposfera', 'Estratosfera', 'Mesosfera', 'Termosfera'], 2)
  ]
};
const COUNTDOWN_MS = TEST ? 300 : 3000;   // "Prepara-te…" antes da 1.ª pergunta
const REVEAL_MS = TEST ? 400 : 2500;      // tempo a mostrar a resposta certa

const quiz = {
  TOPICS: Object.keys(BANK),
  options(o) {
    o = o || {};
    const topics = (Array.isArray(o.topics) ? o.topics : []).filter((t, i, a) => BANK[t] && a.indexOf(t) === i);
    const qt = TEST && Number(o.qt) >= 2 && Number(o.qt) <= 20 ? Number(o.qt) : inList(Number(o.qt), [10, 15, 20], 15);
    return { topics: topics.length ? topics : Object.keys(BANK), n: inList(Number(o.n), [5, 10, 15], 10), qt, diff: inList(o.diff, ['Fácil', 'Médio', 'Difícil'], 'Médio') };
  },
  create(opts) {
    const o = quiz.options(opts), want = { 'Fácil': 0, 'Médio': 1, 'Difícil': 2 }[o.diff];
    // por tema, as perguntas mais próximas da dificuldade pedida; depois alterna entre temas
    const lists = o.topics.map(t => BANK[t].map(x => ({ t, x, k: Math.abs(x.d - want) + Math.random() * 0.9 })).sort((a, b) => a.k - b.k));
    const picked = [];
    for (let i = 0; picked.length < o.n && lists.some(l => i < l.length); i++) for (const l of lists) if (i < l.length && picked.length < o.n) picked.push(l[i]);
    const qs = shuffle(picked).map(({ t, x }) => {
      const opts4 = shuffle(x.o.map((text, i) => ({ text, ok: i === 0 })));
      return { t, q: x.q, o: opts4.map(v => v.text), a: opts4.findIndex(v => v.ok) };
    });
    return {
      type: 'quiz', n: qs.length, qt: o.qt, qs, topics: o.topics, diff: o.diff,
      phase: 'wait', qi: 0, qStart: 0, revealAt: 0, answers: { X: null, O: null }, last: null,
      scores: { X: 0, O: 0 }, ms: { X: 0, O: 0 }, pausedAt: null, turn: null, winner: null
    };
  },
  _reveal(g, now) {
    const q = g.qs[g.qi];
    g.phase = 'reveal'; g.revealAt = now;
    g.last = { a: q.a, X: g.answers.X && { k: g.answers.X.k, pts: g.answers.X.pts }, O: g.answers.O && { k: g.answers.O.k, pts: g.answers.O.pts } };
  },
  move(g, sym, m) {
    if (g.winner || g.phase !== 'question') return bad('Aguarda a próxima pergunta.');
    const now = Date.now();
    if (now < g.qStart) return bad('A pergunta ainda não começou.');
    if (now >= g.qStart + g.qt * 1000) return bad('Tempo esgotado.');
    const k = m && m.answer;
    if (!Number.isInteger(k) || k < 0 || k > 3) return bad('Resposta inválida.');
    if (g.answers[sym]) return { ok: true, last: null };                       // já respondeste
    const q = g.qs[g.qi], w = now - g.qStart;
    const pts = k === q.a ? Math.round(500 + 500 * (1 - w / (g.qt * 1000))) : 0;   // quanto mais rápido, mais pontos
    g.answers[sym] = { k, ms: w, pts }; g.scores[sym] += pts; g.ms[sym] += w;
    if (g.answers.X && g.answers.O) quiz._reveal(g, now);
    return { ok: true, last: null };
  },
  tick(g, now, ctx) {
    if (g.winner) return false;
    if (!ctx || !ctx.ready) { if (!g.pausedAt && g.phase !== 'wait') g.pausedAt = now; return false; }   // adversário desligado: pausa
    let changed = false;
    if (g.pausedAt) { const d = now - g.pausedAt; g.pausedAt = null; if (g.qStart) g.qStart += d; if (g.revealAt) g.revealAt += d; changed = true; }
    if (g.phase === 'wait') { g.phase = 'question'; g.qi = 0; g.qStart = now + COUNTDOWN_MS; return true; }
    if (g.phase === 'question') {
      if (now >= g.qStart + g.qt * 1000 || (g.answers.X && g.answers.O)) { quiz._reveal(g, now); return true; }
    } else if (g.phase === 'reveal' && now >= g.revealAt + REVEAL_MS) {
      g.qi++; g.answers = { X: null, O: null };
      if (g.qi >= g.n) {
        g.qi = g.n - 1; g.phase = 'done';
        g.winner = g.scores.X !== g.scores.O ? decide(g.scores.X, g.scores.O) : (g.ms.X !== g.ms.O ? (g.ms.X < g.ms.O ? 'X' : 'O') : 'draw');
      } else { g.phase = 'question'; g.qStart = now; }
      return true;
    }
    return changed;
  },
  passTurn() {},
  view(g, sym) {
    const q = g.qs[Math.min(g.qi, g.n - 1)], live = g.phase === 'question' || g.phase === 'reveal';
    return {
      n: g.n, qt: g.qt, qi: g.qi, phase: g.phase, qStart: g.qStart, revealAt: g.revealAt, topics: g.topics, diff: g.diff,
      question: live ? { t: q.t, q: q.q, o: q.o } : null,
      reveal: g.phase === 'reveal' || g.phase === 'done' ? g.last : null,        // a resposta certa só aparece depois de revelada
      mine: (sym === 'X' || sym === 'O') && g.answers[sym] ? { k: g.answers[sym].k } : null,
      answered: { X: !!g.answers.X, O: !!g.answers.O },
      scores: g.scores
    };
  }
};

module.exports = { GAMES: { memory, words, quiz }, memory, words, quiz, BANK };
