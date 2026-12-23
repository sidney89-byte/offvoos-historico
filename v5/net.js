// Masmorra da Trairagem — sessão de jogo: local (bots) ou online (sala com código).
// Online: um dos aparelhos com permissão de escrita "processa" a partida (guarda um
// arrendamento curto no banco); os outros mandam jogadas e recebem o estado ao vivo.
import { newGame, apply, tick, P, migrate } from './engine.js';

const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newCode = () => Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export const cleanCode = s => String(s || '').toLowerCase().replace(/^.*sala-/, '').replace(/[^a-z0-9]/g, '').slice(0, 8);
const clone = o => JSON.parse(JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bytes = s => new TextEncoder().encode(JSON.stringify(s)).length;
const denied = e => e && (e.code === 'invalid_argument' || e.code === 'not_granted' || e.code === 'revoked');

export class Session {
  constructor(o) {
    this.db = o.db || null; this.room = o.room || null; this.pid = o.pid;
    this.onState = o.onState || (() => {});
    this.busy = o.busy || (() => false);   // a tela ainda está animando? os bots esperam
    this.stepMs = o.stepMs || 350; this.leaseMs = o.leaseMs || 3000; this.ttlMs = o.ttlMs || 10000;
    this.tab = Math.random().toString(36).slice(2, 8);
    this.gen = 0; this.reset();
  }
  reset() {
    this.S = null; this.mode = null; this.code = null; this.isProc = false; this.canWrite = null;
    this.q = []; this.lastN = 0; this.inbox = {}; this.inboxP = {}; this.unsubs = []; this.timers = [];
    this.leaseUntil = 0; this.offset = 0; this.online = []; this.error = null; this.slow = false;
    this.want = null; this.joinSent = false; this.nr = null; this.loaded = false;
    this.parts = {}; this.fastAt = 0; this.fastOff = false; this.restAt = 0; this.freeSeen = null;
  }
  meta() {
    const waiting = this.mode === 'online' && !this.isProc && this.q.length && Date.now() - this.q[0].n > 9000;
    return { pid: this.pid, mode: this.mode, code: this.code, isProc: this.isProc, canWrite: this.canWrite, offset: this.offset, online: this.online, error: this.error, slow: this.slow, waiting: !!waiting, loaded: this.loaded };
  }
  emit() { this.onState(this.S, this.meta()); }
  now() { return Date.now() + this.offset; }

  stop() {
    this.gen++;
    this.timers.forEach(clearInterval); this.unsubs.forEach(u => { try { u(); } catch (e) {} });
    if (this.nr) this.nr.leave().catch(() => {});
    this.reset();
  }

  // ---------- local ----------
  startLocal({ name, av, bots = 3, state = null }) {
    this.stop(); this.mode = 'local'; this.code = 'local'; this.loaded = true;
    if (state) this.S = migrate(state);
    else {
      const S = this.S = newGame('local', this.pid), now = Date.now();
      apply(S, this.pid, { k: 'join', name, av }, now);
      for (let i = 0; i < bots; i++) apply(S, this.pid, { k: 'addBot' }, now);
    }
    this.timers.push(setInterval(() => this.step(), this.stepMs));
    this.emit();
  }

  // ---------- online ----------
  async create({ name, av }) {
    this.stop();
    if (!this.db) throw new Error('nodb');
    const gen = this.gen;
    let code, ref;
    for (let i = 0; i < 6; i++) {
      code = newCode() + (this.db.suffix || ''); ref = this.db.doc('rooms/' + code);
      const snap = await ref.get();
      if (!snap.exists) break;
    }
    const S = newGame(code, this.pid); S.epoch = Date.now();
    apply(S, this.pid, { k: 'join', name, av }, Date.now());
    S.v = 1; S.t = Date.now();
    await ref.set(clone(S));
    if (gen !== this.gen) return null;
    this.mode = 'online'; this.S = S; this.canWrite = true; this.want = { name, av }; this.joinSent = true; this.loaded = true;
    this.attach(code);
    await this.lease();
    this.emit();
    return code;
  }
  join(code, { name, av }) {
    this.stop();
    if (!this.db) { this.error = 'nodb'; this.emit(); return; }
    this.mode = 'online'; this.want = { name, av };
    this.attach(cleanCode(code));
    this.emit();
  }
  attach(code) {
    const gen = this.gen, db = this.db;
    this.code = code;
    this.roomRef = db.doc('rooms/' + code);
    this.lockRef = db.doc('rooms/' + code + '/sys/lock');
    this.inboxRef = db.doc('rooms/' + code + '/inbox/' + this.pid);
    const slowT = setTimeout(() => { if (gen === this.gen && !this.loaded) { this.slow = true; this.emit(); } }, 10000);
    this.unsubs.push(() => clearTimeout(slowT));
    this.unsubs.push(this.roomRef.onSnapshot(s => gen === this.gen && this.onRoom(s), e => { if (gen === this.gen) { this.error = 'conn'; this.emit(); } }));
    this.unsubs.push(db.collection('rooms/' + code + '/inbox').onSnapshot(s => {
      if (gen !== this.gen) return;
      for (const d of s.docs) { const x = d.data(); if (x && Array.isArray(x.q)) this.inbox[d.id] = x.q; }
      this.poke();
    }, () => {}));
    if (this.room) {
      this.room.join('mm-' + code).then(nr => {
        if (gen !== this.gen) { nr.leave().catch(() => {}); return; }
        this.nr = nr; this.pushPresence();
        if (nr.on) this.unsubs.push(nr.on('st', m => { if (gen === this.gen && !m.sameTab) this.onPart(m); }, () => {}));
        this.unsubs.push(nr.onPeers(ch => {
          if (gen !== this.gen) return;
          const on = [];
          for (const p of ch.peers) {
            const pr = p.presence || {};
            const id = (typeof pr.pid === 'string' && pr.pid.length < 80 && pr.pid) || p.by;
            if (typeof id !== 'string') continue;
            on.push(id);
            if (!p.isMe && Array.isArray(pr.q)) this.inboxP[id] = pr.q;
          }
          const same = on.length === this.online.length && on.every(x => this.online.includes(x));
          this.online = on; if (!same) { this.emit(); this.fastAt = 0; }   // chegou gente: manda a mesa já
          this.poke();
        }, () => {}));
      }).catch(() => {});
    }
    this.timers.push(setInterval(() => this.step(), this.stepMs));
    this.timers.push(setInterval(() => this.lease(), this.leaseMs));
    setTimeout(() => gen === this.gen && this.lease(), 400);
  }
  onRoom(snap) {
    if (!snap.exists) {
      if (!snap.metadata || !snap.metadata.fromCache) { if (!this.S) { this.error = 'notfound'; this.loaded = true; this.emit(); } }
      return;
    }
    this.take(snap.data());
  }
  // A mesa chega por dois caminhos: o banco (garantido, às vezes lento) e a sala ao vivo (rápido).
  take(d) {
    if (!d || typeof d.v !== 'number' || !Array.isArray(d.players) || !Array.isArray(d.fx)) return;
    if (this.S && d.epoch === this.S.epoch && d.v <= this.S.v) return;      // eco ou atraso
    if (this.isProc) { if (d.v > this.S.v + 1) this.isProc = false; else return; }
    this.S = clone(d); this.loaded = true; this.error = null; this.slow = false;
    if (this.freeSeen !== null && (d.free || 0) !== this.freeSeen) this.claim();
    this.freeSeen = d.free || 0;
    const off = d.t - Date.now(); this.offset = Math.abs(off) > 2500 ? off : 0;
    const ack = (this.S.acks && this.S.acks[this.pid]) || 0, len = this.q.length;
    this.q = this.q.filter(x => x.n > ack); this.lastN = Math.max(this.lastN, ack);
    if (len !== this.q.length) this.pushPresence();
    if (this.want && !this.joinSent && this.S.phase === 'lobby' && !P(this.S, this.pid)) { this.joinSent = true; this.send({ k: 'join', ...this.want }); }
    this.emit();
  }
  onPart(m) {
    const x = m.data; if (!x || typeof x.d !== 'string' || !(x.n > 0 && x.n < 60) || !(x.i >= 0 && x.i < x.n) || typeof x.v !== 'number') return;
    if (this.S && x.e === this.S.epoch && x.v <= this.S.v) return;
    let P0 = this.parts[m.peer]; if (!P0 || P0.v !== x.v || P0.n !== x.n) P0 = this.parts[m.peer] = { v: x.v, n: x.n, got: {} };
    P0.got[x.i] = x.d; if (Object.keys(P0.got).length < x.n) return;
    delete this.parts[m.peer];
    try { const d = JSON.parse(Array.from({ length: x.n }, (_, i) => P0.got[i]).join('')); if (d.code === this.code) this.take(d); } catch (e) {}
  }
  // Manda a mesa inteira pela sala ao vivo, em pedaços que cabem no limite de 4 KB.
  sendFast() {
    const nr = this.nr; this.fastAt = Date.now(); this.fastGap = this.fastV === this.S.v ? 2500 : 600; this.fastV = this.S.v;
    if (!nr || !nr.emit || this.fastOff || this.online.length < 2) return;
    const s = JSON.stringify(this.S), out = [];
    for (let at = 0; at < s.length;) { let n = 3000; while (bytes(s.slice(at, at + n)) > 3700) n = Math.floor(n * 0.8); out.push(s.slice(at, at + n)); at += n; }
    out.forEach((d, i) => nr.emit('st', { v: this.S.v, e: this.S.epoch, i, n: out.length, d }).catch(e => { if (e && e.code === 'not_permitted') this.fastOff = true; }));
  }
  poke() { if (this.mode === 'online' && this.isProc) this.step(); }   // chegou jogada: resolve na hora
  // A tela de quem processa apagou: passa o bastão antes de o celular congelar a página.
  rest() {
    if (this.mode !== 'online' || !this.isProc || !this.S) return;
    this.S.free = (this.S.free || 0) + 1; this.S.v++; this.S.t = Date.now(); this.freeSeen = this.S.free;
    this.isProc = false; this.leaseUntil = 0; this.restAt = Date.now();
    this.roomRef.set(clone(this.S)).catch(() => {}); this.sendFast();
    this.lockRef.acquire({ holder: this.pid + ':' + this.tab, ttlMs: 1000 }).catch(() => {});
    this.emit();
  }
  wake() { if (this.restAt) { this.restAt = 0; this.lease(); } }
  claim() { const gen = this.gen; for (const t of [1050, 1700, 2600]) setTimeout(() => { if (gen === this.gen && !this.isProc) this.lease(); }, t + Math.random() * 300); }
  pushPresence() {
    if (!this.nr) return;
    this.nr.presence({ pid: this.pid, q: clone(this.q.slice(-8)) }).catch(() => {});
  }
  async pumpInbox() {
    if (this.inboxBusy) return;
    this.inboxBusy = true; const gen = this.gen;
    while (this.inboxDirty && gen === this.gen) {
      this.inboxDirty = false;
      try { await this.inboxRef.set({ q: clone(this.q), at: Date.now() }); if (gen === this.gen && this.canWrite === null) this.canWrite = true; }
      catch (e) {
        if (gen !== this.gen) break;
        if (denied(e)) { this.canWrite = false; this.emit(); break; }
        await sleep(900); this.inboxDirty = this.q.length > 0;
      }
    }
    this.inboxBusy = false;
  }
  async lease() {
    if (this.mode !== 'online' || !this.S || this.canWrite === false || this.leasing) return;
    if (this.restAt && Date.now() - this.restAt < 9000) return;
    this.leasing = true; const gen = this.gen, t0 = Date.now();
    try {
      const r = await this.lockRef.acquire({ holder: this.pid + ':' + this.tab, ttlMs: this.ttlMs });
      if (gen !== this.gen) return;
      this.canWrite = true;
      if (this.restAt && Date.now() - this.restAt < 9000) return;
      if (r.acquired) { this.restAt = 0; this.leaseUntil = t0 + this.ttlMs; if (!this.isProc) await this.becomeProc(gen); }
      else if (this.isProc) { this.isProc = false; this.emit(); }
    } catch (e) {
      if (gen === this.gen && denied(e)) { this.canWrite = false; this.isProc = false; this.emit(); }
    } finally { this.leasing = false; }
  }
  async becomeProc(gen) {
    try {
      const snap = await this.roomRef.get();
      if (gen !== this.gen) return;
      if (snap.exists) { const d = snap.data(); if (d && (!this.S || d.epoch !== this.S.epoch || d.v >= this.S.v)) this.S = clone(d); }
    } catch (e) { return; }
    if (!this.S || gen !== this.gen) return;
    this.isProc = true; this.offset = 0; this.S.botAt = 0;
    this.emit();
  }
  async pumpPub() {
    if (this.pubBusy) return;
    this.pubBusy = true; const gen = this.gen; let fails = 0;
    while (this.pubDirty && this.isProc && gen === this.gen) {
      this.pubDirty = false;
      try {
        const w = this.roomRef.set(clone(this.S));
        // canal que entrega em ordem (MQTT): não espera a confirmação para mandar a próxima
        if (this.db.ordered) { w.catch(() => { this.pubDirty = true; setTimeout(() => gen === this.gen && this.pumpPub(), 600); }); await sleep(30); }
        else await w;
        fails = 0;
      } catch (e) {
        if (gen !== this.gen) break;
        if (denied(e) || ++fails > 8) { this.isProc = false; this.emit(); break; }
        await sleep(600); this.pubDirty = true;
      }
    }
    this.pubBusy = false;
  }

  // ---------- laço principal ----------
  step() {
    const S = this.S; if (!S) return;
    const now = Date.now();
    if ((this.mode === 'local' || this.isProc) && this.busy()) S.botAt = Math.max(S.botAt || 0, now + 450);
    if (this.mode === 'local') { if (tick(S, now)) this.emit(); return; }
    if (!this.isProc) { if (this.q.length && now - this.q[0].n > 9000 && !this._warned) { this._warned = true; this.emit(); } if (!this.q.length) this._warned = false; return; }
    if (now > this.leaseUntil - 3000) { this.isProc = false; this.emit(); this.lease(); return; }
    let ch = false;
    for (const src of [this.inbox, this.inboxP]) {
      for (const pid of Object.keys(src)) {
        const q = src[pid]; if (!Array.isArray(q) || pid === this.pid) continue;
        let ack = S.acks[pid] || 0;
        const items = q.filter(x => x && typeof x.n === 'number' && x.n > ack && x.a && typeof x.a === 'object').sort((a, b) => a.n - b.n).slice(0, 30);
        if (items.length) this.here(pid);
        for (const it of items) { apply(S, pid, it.a, now); ack = it.n; ch = true; }
        if (items.length) S.acks[pid] = ack;
      }
    }
    if (tick(S, now)) ch = true;
    if (ch) this.changed();
    else if (now - this.fastAt > (this.fastGap || 0)) this.sendFast();   // repete de vez em quando: a sala ao vivo pode perder mensagem
  }
  here(pid) { const p = P(this.S, pid); if (p) p.afk = false; }   // a pessoa está viva
  changed() {
    this.S.v++; this.S.t = Date.now();
    this.emit();
    if (this.mode === 'online') { this.sendFast(); this.pubDirty = true; this.pumpPub(); }
  }
  send(a) {
    if (!this.S) return;
    const now = Date.now();
    if (this.mode === 'local' || this.isProc) { this.here(this.pid); apply(this.S, this.pid, a, now); this.changed(); return; }
    const n = this.lastN = Math.max(now, this.lastN + 1);
    this.q.push({ n, a }); if (this.q.length > 20) this.q.shift();
    this.pushPresence();
    if (this.canWrite !== false) { this.inboxDirty = true; this.pumpInbox(); }
  }
}
