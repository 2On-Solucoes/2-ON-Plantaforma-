/**
 * 2-ON GAMES — Puzzle Duelo: os dois montam o mesmo quebra-cabeças ao mesmo tempo; ganha quem terminar primeiro.
 * Mesma interface dos outros jogos de game-engine.js (options · create · move · passTurn · view · tick).
 *
 * O arrastar das peças acontece no telemóvel de cada um. O servidor decide:
 *  - quando o jogo começa (os dois ligados + contagem), para ninguém começar antes;
 *  - que peças cada jogador já colocou (cada peça só conta uma vez, a um ritmo humano);
 *  - quem terminou primeiro. Cada jogador só vê o progresso do outro, nunca as peças.
 * A foto escolhida é enviada a cada jogador uma só vez (não vai em todas as atualizações).
 * No fim de cada ronda, QUEM GANHOU escolhe a imagem/tamanho da próxima (ou continua com a mesma).
 */
'use strict';
const crypto = require('crypto');

const TEST = process.env.ARCADE_TEST === '1';           // só nos testes automáticos: tempos curtos
const COUNTDOWN_MS = TEST ? 300 : 3000;                 // "Prepara-te…" antes de começar
const MIN_GAP_MS = TEST ? 0 : 250;                      // intervalo mínimo entre duas peças do mesmo jogador
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO = 150000;
const bad = error => ({ ok: false, error });
const inList = (v, list, d) => (list.includes(v) ? v : d);

const puzzle = {
  options(o) {
    o = o || {};
    const photo = typeof o.photo === 'string' && o.photo.length <= MAX_PHOTO && PHOTO_RE.test(o.photo) ? o.photo : '';
    return { theme: inList(Number(o.theme), [0, 1, 2, 3], 0), size: inList(Number(o.size), [2, 3, 4, 5, 6], 3), photo };
  },
  create(opts) {
    const o = puzzle.options(opts), n = o.size * o.size;
    return {
      type: 'puzzle', size: o.size, theme: o.theme, photo: o.photo, seed: crypto.randomInt(1e9),
      phase: 'wait', startedAt: 0, finishedAt: null,
      done: { X: Array(n).fill(false), O: Array(n).fill(false) }, placed: { X: 0, O: 0 }, last: { X: 0, O: 0 },
      photoSent: {}, roomOpts: opts || null, nextSet: false, turn: null, winner: null   // roomOpts: as opções da sala (a próxima ronda usa-as)
    };
  },
  move(g, sym, m) {
    if (g.winner) {
      // depois do fim, só o vencedor pode escolher a imagem da próxima ronda
      if (m && m.next && typeof m.next === 'object' && sym === g.winner && g.roomOpts && !g.nextSet) {
        const o = puzzle.options(m.next);
        if (m.next.keep) o.photo = g.roomOpts.photo || '';                       // continuar com a mesma foto
        Object.assign(g.roomOpts, o); g.nextSet = true;
        return { ok: true, last: null };
      }
      return bad('A partida já terminou.');
    }
    const now = Date.now();
    if (g.phase !== 'play' || now < g.startedAt) return bad('O puzzle ainda não começou.');
    const n = g.size * g.size, i = m && m.piece;
    if (!Number.isInteger(i) || i < 0 || i >= n) return bad('Peça inválida.');
    if (g.done[sym][i]) return { ok: true, last: null };                          // já contada
    if (now - g.last[sym] < MIN_GAP_MS) return { ok: true, last: null };          // depressa demais: o cliente volta a enviar
    g.last[sym] = now; g.done[sym][i] = true; g.placed[sym]++;
    if (g.placed[sym] === n) { g.winner = sym; g.finishedAt = now; g.turn = null; }
    return { ok: true, last: null };
  },
  tick(g, now, ctx) {
    if (g.winner || g.phase !== 'wait' || !ctx || !ctx.ready) return false;
    g.phase = 'play'; g.startedAt = now + COUNTDOWN_MS;
    return true;
  },
  passTurn() {},
  view(g, sym) {
    const player = sym === 'X' || sym === 'O';
    const out = {
      size: g.size, theme: g.theme, hasPhoto: !!g.photo, seed: g.seed, phase: g.phase, startedAt: g.startedAt, finishedAt: g.finishedAt,
      next: g.nextSet, placed: g.placed, mine: player ? g.done[sym].map((d, i) => (d ? i : -1)).filter(i => i >= 0) : []
    };
    if (g.photo && player && !g.photoSent[sym]) { g.photoSent[sym] = true; out.photo = g.photo; }   // a foto só vai uma vez a cada jogador
    return out;
  }
};

module.exports = { GAMES: { puzzle }, puzzle };
