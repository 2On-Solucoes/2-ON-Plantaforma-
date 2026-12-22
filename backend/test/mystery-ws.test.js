'use strict';

/**
 * Integração real do mistério pelo servidor HTTP + WebSocket.
 * Executado no Node 22 (WebSocket nativo): node backend/test/mystery-ws.test.js
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = 5200 + Math.floor(Math.random() * 500);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), '2on-mystery-ws-'));
const BASE = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

class Client {
  constructor(name) {
    this.name = name;
    this.ws = null;
    this.messages = [];
    this.waiters = [];
  }

  receive(message) {
    const index = this.waiters.findIndex(waiter => waiter.match(message));
    if (index >= 0) {
      const waiter = this.waiters.splice(index, 1)[0];
      clearTimeout(waiter.timer);
      waiter.resolve(message);
    } else {
      this.messages.push(message);
    }
  }

  wait(type, predicate = () => true, timeoutMs = 6000) {
    const index = this.messages.findIndex(message => message.type === type && predicate(message));
    if (index >= 0) return Promise.resolve(this.messages.splice(index, 1)[0]);

    return new Promise((resolve, reject) => {
      const waiter = {
        match: message => message.type === type && predicate(message),
        resolve,
        timer: setTimeout(() => {
          this.waiters = this.waiters.filter(item => item !== waiter);
          reject(new Error(this.name + ': timeout à espera de ' + type));
        }, timeoutMs)
      };
      this.waiters.push(waiter);
    });
  }

  async open() {
    const response = await fetch(BASE + '/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: this.name })
    });
    assert.equal(response.status, 200, 'a sessão HTTP deve ser criada');
    const session = await response.json();
    assert.ok(session.token && session.playerId, 'a sessão deve devolver token e playerId');

    this.ws = new WebSocket('ws://127.0.0.1:' + PORT + '/');
    this.ws.addEventListener('message', event => {
      try { this.receive(JSON.parse(event.data)); } catch {}
    });
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', () => reject(new Error(this.name + ': WebSocket não abriu')), { once: true });
    });
    this.send({ type: 'session-auth', token: session.token });
    const ready = await this.wait('session-ready');
    assert.equal(ready.playerId, session.playerId, 'o WebSocket deve autenticar a mesma sessão HTTP');
    return session;
  }

  send(payload) {
    this.ws.send(JSON.stringify({
      actionId: this.name + '-' + Date.now() + '-' + Math.random().toString(36).slice(2),
      ...payload
    }));
  }

  close() {
    try { this.ws?.close(); } catch {}
  }
}

(async () => {
  const server = spawn('node', [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA, ADMIN_PASSWORD: 'SenhaForte123' },
    stdio: 'ignore'
  });
  const clients = [];

  try {
    let healthy = false;
    for (let i = 0; i < 60; i++) {
      try {
        const response = await fetch(BASE + '/health');
        if (response.ok) { healthy = true; break; }
      } catch {}
      await sleep(100);
    }
    assert.ok(healthy, 'o servidor deve iniciar e responder a /health');

    const owner = new Client('Detective A');
    const guest = new Client('Detective B');
    clients.push(owner, guest);
    await owner.open();
    await guest.open();

    owner.send({
      type: 'mystery-create',
      name: owner.name,
      caseId: 'livia-1121',
      mode: 'cooperative',
      teamA: 'Grupo de teste'
    });
    const created = await owner.wait('mystery-created');
    assert.match(created.roomCode, /^[A-HJ-NP-Z2-9]{6}$/, 'a sala deve devolver um código válido');
    assert.equal(created.state.status, 'lobby', 'a sala recém-criada deve ficar no lobby');
    assert.equal(created.state.players.length, 1, 'o criador deve entrar automaticamente');

    guest.send({ type: 'mystery-join', name: guest.name, roomCode: created.roomCode });
    const joined = await guest.wait('mystery-joined');
    assert.equal(joined.roomCode, created.roomCode, 'o segundo jogador deve entrar na sala certa');
    assert.equal(joined.state.players.length, 2, 'a sala deve conter os dois participantes');
    await owner.wait('mystery-state', message => message.state.players.length === 2);

    owner.send({ type: 'mystery-start' });
    const ownerStarted = await owner.wait('mystery-state', message => message.state.status === 'playing');
    const guestStarted = await guest.wait('mystery-state', message => message.state.status === 'playing');
    assert.equal(ownerStarted.state.status, 'playing');
    assert.equal(guestStarted.state.status, 'playing');
    assert.equal(ownerStarted.state.totalStages, 8, 'a investigação deve carregar os oito capítulos');

    owner.send({ type: 'mystery-chat', text: 'Teste de comunicação entre detectives' });
    const chat = await guest.wait('mystery-chat');
    assert.equal(chat.message.text, 'Teste de comunicação entre detectives');

    console.log('Mystery WebSocket integration: PASS (sessão, criar sala, entrar, iniciar, 8 capítulos e chat).');
  } catch (error) {
    console.error('Mystery WebSocket integration: FAIL');
    console.error(error && error.stack || error);
    process.exitCode = 1;
  } finally {
    clients.forEach(client => client.close());
    server.kill();
    fs.rmSync(DATA, { recursive: true, force: true });
  }
})();
