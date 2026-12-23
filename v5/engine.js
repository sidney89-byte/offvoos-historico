// Masmorra da Trairagem — motor de regras (sem DOM; roda no navegador e no Node).
import { CARDS, DECK, C, effText } from './cards.js';
import { EVENTS } from './events.js';

export const MAXP = 6, WIN = 10;
export const EMOTES = ['😂', '😈', '😭', '🙏', '👏', '🤡', '🔥', '💤', 'Confia!', 'Traíra!', 'Socorro!', 'Chora mais', 'Foi mal 😇', 'Vai dar ruim', 'Eu avisei', 'Boa!', 'Nem doeu', 'Era brincadeira', 'Anotado.', 'Cadê o VAR?', 'Respeita!', 'Aceito Pix'];
export const AVATARS = ['vo', 'panela', 'insonia', 'capi', 'ninja', 'micro', 'osso', 'ogra', 'gato', 'et', 'galinha', 'cacto'];
const BOT_NAMES = ['Zé da Masmorra', 'Dona Encrenca', 'Tonho Traíra', 'Bia Bugada', 'Seu Azarildo', 'Kika Caótica', 'Juca Pilhagem', 'Nina Ninja'];

const rnd = n => Math.floor(Math.random() * n);
const d6 = () => 1 + rnd(6);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[rnd(a.length)];
const sgn = n => (n > 0 ? '+' + n : '' + n);

export function newGame(code, host) {
  return {
    code, host, phase: 'lobby', v: 0, t: 0, players: [], turn: 0, step: 'start',
    door: [], loot: [], dDoor: [], dLoot: [], combat: null, prompt: null, shown: null,
    log: [], fx: [], fxn: 0, acks: {}, since: 0, botAt: 0, winner: null, round: 0, ev: null, lastEv: null,
  };
}

// Completa partidas salvas por uma versão anterior do jogo.
export function migrate(S) {
  for (const p of S.players) { p.gr = p.gr || []; p.st = p.st || newStats(); if (!AVATARS.includes(p.av)) p.av = pick(AVATARS); }
  if (S.combat) { S.combat.foes = S.combat.foes || {}; S.combat.rv = S.combat.rv || {}; }
  if (S.ev === undefined) S.ev = S.lastEv = null;
  return S;
}

// ---------- consultas ----------
export const P = (S, id) => S.players.find(p => p.id === id);
export const cur = S => S.players[S.turn];
export const isTurn = (S, p) => p && S.phase === 'play' && cur(S) === p;
export const has = (p, key) => p.cls.some(c => C(c).key === key) || p.race.some(c => C(c).key === key);
const isAuto = p => p.bot || p.auto;
export const inCombat = (S, p) => !!S.combat && (S.combat.f === p.id || S.combat.h === p.id);
export const handLimit = p => has(p, 'estagiario') ? 7 : has(p, 'anao') ? 6 : 5;
const manyBig = p => has(p, 'marombeiro') || has(p, 'anao');

export function itemBonus(p, it) {
  const d = C(it.c);
  return d.b + (d.bi && has(p, d.bi.key) ? d.bi.b : 0);
}
export const power = p => p.lvl + p.items.reduce((s, it) => s + itemBonus(p, it), 0);
// Bônus de uma carta de uso único agora (o Dia Nacional da Trairagem aumenta).
export const shotB = (S, d) => d.b + (S.ev === 'traira' ? 2 : 0);
// Moedas por nível no Brechó.
export const lvlCost = S => (S.ev === 'liquida' ? 700 : 1000);
// Vestir este item deixa o jogador mais forte?
export function upgrade(p, cid) {
  if (C(cid).t !== 'item') return false;
  const q = canEquip(p, cid, false);
  return q.ok && itemBonus(p, { c: cid }) > q.rep.reduce((s, it) => s + itemBonus(p, it), 0);
}
export const goldOf = (p, cid) => { const d = C(cid); return d.gold ? Math.round(d.gold * (has(p, 'goblin') ? 1.5 : 1)) : 0; };

function log(S, m) { S.log.push(m); if (S.log.length > 60) S.log.splice(0, S.log.length - 60); }
function fx(S, o) { o.i = ++S.fxn; S.fx.push(o); if (S.fx.length > 24) S.fx.splice(0, S.fx.length - 24); }

function draw(S, deck) {
  const pile = deck === 'door' ? 'door' : 'loot', dis = deck === 'door' ? 'dDoor' : 'dLoot';
  if (!S[pile].length && S[dis].length) { S[pile] = shuffle(S[dis]); S[dis] = []; log(S, '♻️ O descarte foi reembaralhado.'); }
  return S[pile].pop() || null;
}
function discard(S, cid) { if (cid) S[C(cid).d === 'door' ? 'dDoor' : 'dLoot'].push(cid); }
const take = (arr, v) => { const i = arr.indexOf(v); if (i < 0) return false; arr.splice(i, 1); return true; };

// ---------- rancor e falas ----------
// Quem te sacaneia fica anotado: +3 contra a pessoa no próximo combate dela.
function grudge(S, p, id) {
  if (!p || p.id === id || p.gr.includes(id) || !P(S, id)) return;
  p.gr.push(id); fx(S, { k: 'grudge', pid: p.id, to: id });
}
// Registra que p atrapalhou o combate de outra pessoa.
function foe(S, p) { const c = S.combat; if (c && p.id !== c.f && p.id !== c.h) { c.foes[p.id] = 1; p.st.tr++; } }
const say = (S, p, opts, prob = 0.5) => { if (p && p.bot && Math.random() < prob) fx(S, { k: 'emote', pid: p.id, e: pick(opts) }); };

// ---------- equipar ----------
export function canEquip(p, cid, cheat) {
  const d = C(cid);
  if (d.t !== 'item') return { ok: false, why: 'Não é um item' };
  if (cheat) return { ok: true, rep: [] };
  if (d.only && !has(p, d.only)) return { ok: false, why: `Só para ${CARDS['c_' + d.only].n}` };
  if (d.not && has(p, d.not)) return { ok: false, why: `${CARDS['c_' + d.not].n} não pode usar` };
  const live = p.items.filter(it => !it.cheat);
  const rep = [];
  if (d.slot === 'head' || d.slot === 'body' || d.slot === 'feet') {
    rep.push(...live.filter(it => C(it.c).slot === d.slot));
  } else if (d.slot === 'hand') {
    const hs = live.filter(it => C(it.c).slot === 'hand').sort((a, b) => itemBonus(p, a) - itemBonus(p, b));
    let used = hs.reduce((s, it) => s + C(it.c).hands, 0);
    while (used + d.hands > 2 && hs.length) { const out = hs.shift(); rep.push(out); used -= C(out.c).hands; }
  }
  if (d.big && !manyBig(p)) rep.push(...live.filter(it => C(it.c).big && !rep.includes(it)));
  return { ok: true, rep };
}
function equip(S, p, cid, cheat) {
  const q = canEquip(p, cid, cheat);
  if (!q.ok) return q.why;
  for (const it of q.rep) { take(p.items, it); p.hand.push(it.c); }
  p.items.push(cheat ? { c: cid, cheat: 1 } : { c: cid });
  fx(S, { k: 'equip', pid: p.id, c: cid });
}
// Depois de perder classe/raça: devolve à mão o que não pode mais usar.
function revalidate(S, p) {
  for (const it of [...p.items]) {
    if (it.cheat) continue;
    const d = C(it.c);
    if ((d.only && !has(p, d.only)) || (d.not && has(p, d.not))) { take(p.items, it); p.hand.push(it.c); log(S, `${p.name} não pode mais usar ${d.n}.`); }
  }
  if (!manyBig(p)) {
    const bigs = p.items.filter(it => !it.cheat && C(it.c).big).sort((a, b) => itemBonus(p, b) - itemBonus(p, a));
    for (const it of bigs.slice(1)) { take(p.items, it); p.hand.push(it.c); }
  }
  const capC = 1 + (p.x2c ? 1 : 0), capR = 1 + (p.x2r ? 1 : 0);
  while (p.cls.length > capC) discard(S, p.cls.shift());
  while (p.race.length > capR) discard(S, p.race.shift());
}

// ---------- efeitos (vexames e pragas) ----------
function loseItems(S, p, list) {
  if (!list.length) return;
  for (const it of list) { take(p.items, it); discard(S, it.c); }
  fx(S, { k: 'lose', pid: p.id, cs: list.map(it => it.c) });
  log(S, `${p.name} perdeu ${list.map(it => C(it.c).n).join(', ')}.`);
}
function loseHand(S, p, n) {
  const out = [];
  for (let i = 0; i < n && p.hand.length; i++) { const c = p.hand.splice(rnd(p.hand.length), 1)[0]; discard(S, c); out.push(c); }
  if (out.length) { log(S, `${p.name} descartou ${out.length} carta${out.length > 1 ? 's' : ''} da mão.`); fx(S, { k: 'lose', pid: p.id, n: out.length }); }
}
function die(S, p) {
  p.st.mo++;
  log(S, `💀 ${p.name} MORREU! Os amigos fazem a limpa no defunto.`);
  fx(S, { k: 'die', pid: p.id });
  const pool = shuffle([...p.items.map(it => it.c), ...p.hand]);
  p.items = []; p.hand = []; p.deb = [];
  const others = S.players.filter(q => q !== p);
  const start = S.players.indexOf(p);
  others.sort((a, b) => ((S.players.indexOf(a) - start + S.players.length) % S.players.length) - ((S.players.indexOf(b) - start + S.players.length) % S.players.length));
  for (const q of others) { const c = pool.pop(); if (!c) break; q.hand.push(c); }
  for (const c of pool) discard(S, c);
  for (let i = 0; i < 2; i++) { const a = draw(S, 'door'), b = draw(S, 'loot'); if (a) p.hand.push(a); if (b) p.hand.push(b); }
}
function doEff(S, p, eff) {
  const [k, n] = eff;
  switch (k) {
    case 'lvl': {
      if (p.lvl <= 1) break;
      if (has(p, 'estagiario')) {
        const r = d6(), ok = r >= 3;
        fx(S, { k: 'dice', pid: p.id, r, ok, why: 'Estagiário aguenta?' });
        if (ok) { log(S, `${p.name} já está acostumado a sofrer e não perde nível.`); break; }
      }
      const b = p.lvl; p.lvl = Math.max(1, p.lvl - n);
      fx(S, { k: 'lvl', pid: p.id, d: p.lvl - b });
      log(S, `${p.name} caiu para o nível ${p.lvl}.`);
      break;
    }
    case 'die': die(S, p); return 'dead';
    case 'slot': loseItems(S, p, p.items.filter(it => C(it.c).slot === n)); break;
    case 'best': { const s = [...p.items].sort((a, b) => itemBonus(p, b) - itemBonus(p, a)); loseItems(S, p, s.slice(0, 1)); break; }
    case 'hand': loseHand(S, p, n); break;
    case 'items': loseItems(S, p, shuffle([...p.items]).slice(0, n)); break;
    case 'class':
      if (p.cls.length || p.x2c) { for (const c of p.cls) discard(S, c); discard(S, p.x2c); p.cls = []; p.x2c = null; log(S, `${p.name} perdeu a classe.`); fx(S, { k: 'lose', pid: p.id, n: 1 }); revalidate(S, p); }
      break;
    case 'race':
      if (p.race.length || p.x2r) { for (const c of p.race) discard(S, c); discard(S, p.x2r); p.race = []; p.x2r = null; log(S, `${p.name} perdeu a raça e voltou a ser um humano sem graça.`); fx(S, { k: 'lose', pid: p.id, n: 1 }); revalidate(S, p); }
      break;
    case 'deb': p.deb.push({ k: n.k, b: n.b }); break;
    case 'giveBest': {
      const s = [...p.items].sort((a, b) => itemBonus(p, b) - itemBonus(p, a))[0];
      const others = S.players.filter(q => q !== p);
      if (!s || !others.length) break;
      const min = Math.min(...others.map(q => q.lvl));
      const to = pick(others.filter(q => q.lvl === min));
      take(p.items, s); to.hand.push(s.c);
      log(S, `${p.name} deu ${C(s.c).n} de presente para ${to.name}.`);
      fx(S, { k: 'gift', pid: p.id, to: to.id, c: s.c });
      break;
    }
    case 'giveNext': {
      if (!p.items.length || S.players.length < 2) break;
      const s = pick(p.items), to = S.players[(S.players.indexOf(p) + 1) % S.players.length];
      take(p.items, s); to.hand.push(s.c);
      log(S, `${C(s.c).n} de ${p.name} foi parar com ${to.name}.`);
      fx(S, { k: 'gift', pid: p.id, to: to.id, c: s.c });
      break;
    }
  }
}

function landCurse(S, tgt, cid, by) {
  const d = C(cid);
  tgt.st.pr++; if (by) grudge(S, tgt, by);
  log(S, `🧿 ${d.n} pegou em ${tgt.name}: ${effText(d.fx)}.`);
  for (const eff of d.fx) doEff(S, tgt, eff);
  discard(S, cid);
}
function curse(S, tgt, cid, src, now) {
  const d = C(cid);
  fx(S, { k: 'curse', c: cid, pid: tgt.id, by: src ? src.id : null });
  log(S, src ? `${src.name} rogou ${d.n} em ${tgt.name}!` : `${tgt.name} abriu a porta e deu de cara com ${d.n}.`);
  if (src && has(tgt, 'fada')) {
    const r = d6(), ok = r >= 5;
    fx(S, { k: 'dice', pid: tgt.id, r, ok, why: 'A Fada devolve?' });
    if (ok) { log(S, `🧚 ${tgt.name} devolveu a praga para ${src.name}!`); tgt = src; src = null; }
  }
  if (has(tgt, 'benzedeira')) {
    const r = d6(), ok = r >= 4;
    fx(S, { k: 'dice', pid: tgt.id, r, ok, why: 'Benzeu?' });
    if (ok) { log(S, `🌿 ${tgt.name} se benzeu e a praga não pegou.`); discard(S, cid); return; }
  }
  if (!S.prompt && tgt.hand.some(c => C(c).t === 'sal')) {
    S.prompt = { k: 'sal', pid: tgt.id, c: cid, by: src ? src.id : null, until: now + 14000 };
    return;
  }
  landCurse(S, tgt, cid, src && src.id);
  if (src) say(S, tgt, [2, 5, 18, 19], 0.6);
}

// ---------- combate ----------
function startCombat(S, p, cid, now) {
  S.combat = { f: p.id, h: null, share: 0, ms: [{ c: cid, mods: [], b: 0 }], hb: 0, shots: [], ask: null, offers: {}, passed: {}, until: null, min: 0, stage: 'fight', fb: 0, auto: false, spell: {}, foes: {}, rv: {}, bm: {}, n: 0 };
  S.step = 'combat'; S.shown = null;
  fx(S, { k: 'fight', pid: p.id, c: cid });
  log(S, `⚔️ ${p.name} encara ${C(cid).n} (nível ${C(cid).lv}).`);
}
const debSum = (p, k) => p.deb.filter(d => d.k === k).reduce((s, d) => s + d.b, 0);

export function totals(S) {
  const c = S.combat; if (!c) return null;
  const f = P(S, c.f), h = c.h ? P(S, c.h) : null;
  const heroes = [f, h].filter(Boolean);
  const hp = [], mp = [];
  let hero = 0, mon = 0;
  const H = (l, v) => { if (v) { hero += v; hp.push([l, v]); } };
  const anyUnd = c.ms.some(m => C(m.c).und);
  for (const p of heroes) {
    const who = h ? ` de ${p.name}` : '';
    H(`Nível${who}`, p.lvl);
    H(`Itens${who}`, power(p) - p.lvl);
    H(`Azar${who}`, debSum(p, 'combat'));
    if (anyUnd && has(p, 'benzedeira')) H('Benzedeira x Assombração', 3);
    if (anyUnd) H('Perfume de Alho', p.items.reduce((s, it) => s + (C(it.c).undB || 0), 0));
    if (h && has(p, 'bardo')) H('Bardo animando a dupla', 2);
  }
  if (!h && has(f, 'orc')) H('Orc Fofo sozinho', 2);
  H('Cartas a favor', c.hb);
  const msOut = c.ms.map(m => {
    const d = C(m.c);
    let v = d.lv + (S.ev === 'lua' ? 2 : 0) + m.b + m.mods.reduce((s, x) => s + C(x).b, 0);
    if (d.vs && heroes.some(p => has(p, d.vs.key))) v += d.vs.b;
    mon += v;
    return v;
  });
  const tie = heroes.some(p => has(p, 'marombeiro'));
  return { hero, mon, tie, win: hero > mon || (tie && hero === mon), hp, ms: msOut };
}
export function treasureCount(S) {
  const c = S.combat, f = P(S, c.f);
  return c.ms.reduce((s, m) => {
    const d = C(m.c);
    let t = d.tr + m.mods.reduce((a, x) => a + (C(x).tr || 0), 0);
    if (S.ev === 'lua') t++;
    if (has(f, 'elfo') && d.lv >= 10) t++;
    if (has(f, 'orc') && d.lv <= 4) t++;
    return s + Math.max(1, t);
  }, 0);
}
function interrupt(S) {
  const c = S.combat; if (!c) return;
  if (c.stage === 'closing') { c.stage = 'fight'; c.until = null; c.passed = {}; fx(S, { k: 'interrupt' }); }
  c.bm = {};
}
function endCombat(S, now) {
  const c = S.combat; if (!c) return;
  for (const m of c.ms) { discard(S, m.c); m.mods.forEach(x => discard(S, x)); }
  c.shots.forEach(x => discard(S, x));
  for (const id of [c.f, c.h]) { const p = id && P(S, id); if (p) p.deb = []; }
  S.combat = null; S.step = 'end'; S.since = now;
}
export function fleeBonus(S, p, md) {
  const c = S.combat;
  return (has(p, 'elfo') ? 1 : 0) + p.items.reduce((s, it) => s + (C(it.c).flee || 0), 0) + (c ? c.fb : 0) + debSum(p, 'flee') + (md.fleeMod || 0) + (S.ev === 'sexta' ? 2 : 0);
}
function resolveFlee(S, now) {
  const c = S.combat;
  const parts = [c.f, c.h].filter(Boolean).map(id => P(S, id));
  log(S, `🏃 ${parts.map(p => p.name).join(' e ')} ${parts.length > 1 ? 'tentam' : 'tenta'} fugir!`);
  for (const p of parts) {
    p.st.fg++;
    for (const id of Object.keys(c.foes)) grudge(S, p, id);
    for (const m of c.ms) {
      const md = C(m.c);
      if (c.auto) { continue; }
      if (md.chill && p.lvl <= md.chill) { log(S, `${md.n} nem repara em ${p.name}.`); continue; }
      if (has(p, 'capivarino') && md.lv <= 5) { log(S, `${p.name} sai de boa de ${md.n}.`); continue; }
      const r = d6(), b = fleeBonus(S, p, md), ok = r + b >= 5;
      fx(S, { k: 'dice', pid: p.id, r, b, ok, why: `Fuga de ${md.n}` });
      if (ok) {
        log(S, `${p.name} escapou de ${md.n} (dado ${r}${b ? sgn(b) : ''}).`);
        const x = r === 6 ? draw(S, 'loot') : null;   // 6 natural: fuga épica
        if (x) { p.hand.push(x); log(S, `Fuga épica! ${p.name} ainda catou um tesouro no caminho.`); fx(S, { k: 'draw', pid: p.id, deck: 'loot', cs: [x], epic: 1 }); }
        continue;
      }
      log(S, `${p.name} não escapou de ${md.n} (dado ${r}${b ? sgn(b) : ''}): ${effText(md.bad)}.`);
      let dead = false;
      for (const eff of md.bad) if (doEff(S, p, eff) === 'dead') { dead = true; break; }
      if (dead) break;
      say(S, p, [2, 6, 13, 16, 19], 0.35);
    }
  }
  if (c.auto) log(S, 'Saíram à francesa. Ninguém viu nada.');
  endCombat(S, now);
}
function gameOver(S, p) {
  S.phase = 'over'; S.winner = p.id; S.combat = null; S.prompt = null;
  log(S, `🏆 ${p.name} chegou ao nível ${WIN} e venceu a Masmorra da Trairagem!`);
  fx(S, { k: 'over', pid: p.id });
}
function resolveWin(S, now) {
  const c = S.combat, f = P(S, c.f), h = c.h ? P(S, c.h) : null;
  const ups = c.ms.reduce((s, m) => s + C(m.c).up, 0), tr = treasureCount(S);
  const drawn = [];
  for (let i = 0; i < tr; i++) { const x = draw(S, 'loot'); if (x) drawn.push(x); }
  const mine = [...drawn], theirs = [];
  if (h) for (let i = 0; i < c.share && mine.length; i++) theirs.push(mine.splice(rnd(mine.length), 1)[0]);
  if (h && has(h, 'bardo')) { const x = draw(S, 'loot'); if (x) theirs.push(x); }
  const b = f.lvl; f.lvl = Math.min(WIN, f.lvl + ups);
  f.st.mt += c.ms.length; if (h) h.st.aj++;
  log(S, `🎉 ${f.name}${h ? ' e ' + h.name : ''} venceu ${c.ms.map(m => C(m.c).n).join(' e ')}! +${f.lvl - b} nível e ${mine.length} tesouro${mine.length === 1 ? '' : 's'}${h ? ` (${h.name} leva ${theirs.length})` : ''}.`);
  fx(S, { k: 'win', pid: f.id, h: h ? h.id : null, cs: mine, hs: theirs });
  if (f.lvl !== b) fx(S, { k: 'lvl', pid: f.id, d: f.lvl - b });
  if (h && has(h, 'capivarino') && h.lvl < WIN) { h.lvl++; fx(S, { k: 'lvl', pid: h.id, d: 1 }); log(S, `${h.name} sobe 1 nível por ajudar.`); }
  for (const q of S.players) {
    if (q === f || q === h || !has(q, 'trambiqueiro') || !mine.length) continue;
    const r = d6(), ok = r >= 5;
    fx(S, { k: 'dice', pid: q.id, r, ok, why: 'Mão leve do Trambiqueiro' });
    if (ok) { const x = mine.splice(rnd(mine.length), 1)[0]; q.hand.push(x); log(S, `🃏 ${q.name} passou a mão em um tesouro de ${f.name}!`); }
  }
  f.hand.push(...mine); if (h) h.hand.push(...theirs);
  endCombat(S, now);
  say(S, f, [4, 6, 15, 16, 20], 0.35);
  if (f.lvl >= WIN) gameOver(S, f); else if (h && h.lvl >= WIN) gameOver(S, h);
}

// A cada duas rodadas a masmorra apronta uma.
function roundEvent(S) {
  S.ev = null;
  if (S.round % 2) return;
  const lv = S.players.map(p => p.lvl), min = Math.min(...lv), max = Math.max(...lv);
  const id = pick(Object.keys(EVENTS).filter(k => k !== S.lastEv && (min !== max || (k !== 'vaquinha' && k !== 'blitz'))));
  S.ev = S.lastEv = id;
  log(S, `${EVENTS[id].n}: ${EVENTS[id].x}`);
  fx(S, { k: 'event', id });
  const gain = (p, n) => { const cs = []; for (let i = 0; i < n; i++) { const x = draw(S, 'loot'); if (x) { p.hand.push(x); cs.push(x); } } fx(S, { k: 'draw', pid: p.id, deck: 'loot', cs }); };
  if (id === 'pagamento') S.players.forEach(p => gain(p, 1));
  if (id === 'vaquinha') S.players.filter(p => p.lvl === min).forEach(p => gain(p, 2));
  if (id === 'blitz') S.players.filter(p => p.lvl === max).forEach(p => loseHand(S, p, 2));
  if (id === 'apagao') {
    const out = S.players.map(p => p.hand.length ? p.hand.splice(rnd(p.hand.length), 1)[0] : null);
    out.forEach((x, i) => { if (!x) return; const to = S.players[(i + 1) % S.players.length]; to.hand.push(x); fx(S, { k: 'draw', pid: to.id, deck: C(x).d, cs: [x] }); });
  }
}
function nextTurn(S, now) {
  const p = cur(S); if (p) p.auto = false;
  S.turn = (S.turn + 1) % S.players.length;
  S.step = 'start'; S.since = now; S.shown = null;
  if (S.turn === 0) { S.round++; roundEvent(S); }
  fx(S, { k: 'turn', pid: cur(S).id });
}

// ---------- ações ----------
const need = (S, p) => (!p ? 'Você não está na partida' : S.phase !== 'play' ? 'A partida não está rolando' : null);
const freeStep = S => !S.combat && ['start', 'explored', 'end'].includes(S.step);
const str = v => typeof v === 'string';
const cleanName = n => (String(n || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14)) || 'Sem Nome';
const newStats = () => ({ tr: 0, fg: 0, pr: 0, aj: 0, mt: 0, au: 0, mo: 0 });
const mkPlayer = (id, name, av, bot) => ({ id, name: cleanName(name), av: AVATARS.includes(av) ? av : pick(AVATARS), bot: !!bot, lvl: 1, hand: [], items: [], cls: [], race: [], x2c: null, x2r: null, deb: [], auto: false, gr: [], st: newStats() });

const ACT = {
  join(S, p, a, now, pid) {
    if (p) { p.name = cleanName(a.name); if (AVATARS.includes(a.av)) p.av = a.av; return; }
    if (S.phase !== 'lobby') return 'A partida já começou';
    if (S.players.length >= MAXP) return 'Sala cheia';
    S.players.push(mkPlayer(pid, a.name, a.av));
    log(S, `${cleanName(a.name)} entrou na sala.`);
  },
  addBot(S, p, a, now, pid) {
    if (pid !== S.host || S.phase !== 'lobby') return 'Só o anfitrião, antes de começar';
    if (S.players.length >= MAXP) return 'Sala cheia';
    const used = S.players.map(q => q.name);
    const name = BOT_NAMES.find(n => !used.includes(n)) || 'Bot ' + S.players.length;
    S.players.push(mkPlayer('bot' + Math.random().toString(36).slice(2, 8), name, pick(AVATARS.filter(x => !S.players.some(q => q.av === x))), true));
  },
  kick(S, p, a, now, pid) {
    if (pid !== S.host || S.phase !== 'lobby' || a.pid === pid) return 'Não dá';
    S.players = S.players.filter(q => q.id !== a.pid);
  },
  start(S, p, a, now, pid) {
    if (pid !== S.host) return 'Só o anfitrião começa a partida';
    if (S.phase !== 'lobby') return 'Já começou';
    if (S.players.length < 2) return 'Precisa de pelo menos 2 jogadores (adicione um bot)';
    S.door = shuffle([...DECK.door]); S.loot = shuffle([...DECK.loot]); S.dDoor = []; S.dLoot = [];
    for (const q of S.players) {
      Object.assign(q, { lvl: 1, hand: [], items: [], cls: [], race: [], x2c: null, x2r: null, deb: [], auto: false, gr: [], st: newStats() });
      for (let i = 0; i < 4; i++) q.hand.push(S.door.pop(), S.loot.pop());
    }
    S.phase = 'play'; S.turn = rnd(S.players.length); S.step = 'start'; S.since = now; S.winner = null;
    S.combat = null; S.prompt = null; S.shown = null; S.round = 1; S.log = []; S.ev = null; S.lastEv = null;
    log(S, `A masmorra abriu! ${cur(S).name} começa.`);
    fx(S, { k: 'turn', pid: cur(S).id });
  },
  rematch(S, p, a, now, pid) {
    if (pid !== S.host || S.phase !== 'over') return 'Só o anfitrião, no fim da partida';
    S.phase = 'lobby'; S.winner = null; S.ev = null;
    for (const q of S.players) { q.lvl = 1; q.hand = []; q.items = []; q.cls = []; q.race = []; q.x2c = q.x2r = null; q.deb = []; }
  },
  leave(S, p) {
    if (!p) return;
    if (S.phase === 'lobby') {
      S.players = S.players.filter(q => q !== p);
      if (S.host === p.id) { const n = S.players.find(q => !q.bot); if (n) S.host = n.id; }
    } else { p.bot = true; p.gone = true; log(S, `${p.name} saiu. Um bot assumiu o lugar.`); }
  },
  takeSeat(S, p, a, now, pid) {
    if (p) return;
    if (S.phase === 'lobby') return ACT.join(S, p, a, now, pid);
    const seat = S.players.find(q => q.gone) || S.players.find(q => q.bot);
    if (!seat) return 'Não há lugar vago';
    const old = seat.id; seat.id = pid; seat.bot = false; seat.gone = false; seat.name = cleanName(a.name);
    if (AVATARS.includes(a.av)) seat.av = a.av;
    const c = S.combat;
    if (c) { if (c.f === old) c.f = pid; if (c.h === old) c.h = pid; }
    if (S.prompt && S.prompt.pid === old) S.prompt.pid = pid;
    if (c) for (const o of [c.foes, c.rv, c.passed, c.offers, c.spell]) if (old in o) { o[pid] = o[old]; delete o[old]; }
    for (const q of S.players) q.gr = q.gr.map(x => (x === old ? pid : x));
    log(S, `${seat.name} assumiu um lugar na mesa.`);
  },
  emote(S, p, a) {
    if (!p || !Number.isInteger(a.e) || !EMOTES[a.e]) return;
    fx(S, { k: 'emote', pid: p.id, e: a.e });
  },
  nudge(S, p, a, now) {
    const e = need(S, p); if (e) return e;
    const c = cur(S);
    if (c.bot || c.auto) return;
    if (now - S.since < 30000) return 'Calma, dê um tempinho pra pessoa pensar';
    c.auto = true; log(S, `${c.name} dormiu no ponto. O piloto automático assumiu este turno.`);
  },

  explore(S, p, a, now) {
    const e = need(S, p); if (e) return e;
    if (!isTurn(S, p) || S.step !== 'start') return 'Não é hora de abrir porta';
    const cid = draw(S, 'door'); if (!cid) return 'A masmorra acabou?!';
    const d = C(cid); S.since = now;
    fx(S, { k: 'reveal', c: cid, pid: p.id });
    if (d.t === 'monster') return void startCombat(S, p, cid, now);
    S.step = 'explored'; S.shown = { c: cid, by: p.id };
    if (d.t === 'praga') return void curse(S, p, cid, null, now);
    p.hand.push(cid);
    log(S, `${p.name} abriu a porta e achou ${d.n}.`);
  },
  trouble(S, p, a, now) {
    const e = need(S, p); if (e) return e;
    if (!isTurn(S, p) || S.step !== 'explored') return 'Agora não';
    if (!str(a.c) || !p.hand.includes(a.c) || C(a.c).t !== 'monster') return 'Escolha um monstro da sua mão';
    take(p.hand, a.c); startCombat(S, p, a.c, now);
  },
  loot(S, p, a, now) {
    const e = need(S, p); if (e) return e;
    if (!isTurn(S, p) || S.step !== 'explored') return 'Agora não';
    const cid = draw(S, 'door'); if (cid) p.hand.push(cid);
    S.step = 'end'; S.since = now; S.shown = null;
    fx(S, { k: 'draw', pid: p.id, deck: 'door', cs: cid ? [cid] : [] });
    log(S, `${p.name} vasculhou a sala e guardou uma carta.`);
  },
  endTurn(S, p, a, now) {
    const e = need(S, p); if (e) return e;
    if (!isTurn(S, p) || (S.step !== 'end' && S.step !== 'charity')) return 'Ainda não dá pra encerrar o turno';
    if (p.hand.length > handLimit(p)) { if (S.step === 'charity') return 'Sua mão passou do limite: escolha o que doar'; S.step = 'charity'; S.since = now; return; }
    nextTurn(S, now);
  },
  give(S, p, a, now) {
    const e = need(S, p); if (e) return e;
    if (!isTurn(S, p) || S.step !== 'charity') return 'Agora não';
    const over = p.hand.length - handLimit(p);
    if (over <= 0) return void nextTurn(S, now);
    const cs = Array.isArray(a.cs) ? [...new Set(a.cs)].filter(c => p.hand.includes(c)) : [];
    if (cs.length !== over) return `Escolha exatamente ${over} carta${over > 1 ? 's' : ''}`;
    const others = S.players.filter(q => q !== p);
    const min = Math.min(...others.map(q => q.lvl));
    const lows = others.filter(q => q.lvl === min);
    cs.forEach((c, i) => {
      take(p.hand, c);
      if (p.lvl <= min) discard(S, c); else lows[i % lows.length].hand.push(c);
    });
    log(S, p.lvl <= min ? `${p.name} descartou ${over} carta${over > 1 ? 's' : ''} em excesso.` : `🤲 Caridade: ${p.name} doou ${over} carta${over > 1 ? 's' : ''} para ${lows.map(q => q.name).join(' e ')}.`);
    nextTurn(S, now);
  },
  sell(S, p, a, now) {
    const e = need(S, p); if (e) return e;
    if (!isTurn(S, p) || !freeStep(S)) return 'O Brechó só abre no seu turno, fora de combate';
    const cs = Array.isArray(a.cs) ? [...new Set(a.cs)].filter(str) : [];
    const own = c => p.hand.includes(c) || p.items.some(it => it.c === c);
    if (!cs.length || !cs.every(c => own(c) && C(c).gold)) return 'Escolha itens com valor';
    const total = cs.reduce((s, c) => s + goldOf(p, c), 0);
    const lv = Math.min(Math.floor(total / lvlCost(S)), WIN - 1 - p.lvl);
    if (total < lvlCost(S)) return `Precisa juntar pelo menos ${lvlCost(S)} moedas`;
    if (lv < 1) return 'O último nível só matando monstro';
    for (const c of cs) { if (!take(p.hand, c)) { const it = p.items.find(i => i.c === c); take(p.items, it); } discard(S, c); }
    p.lvl += lv; p.st.au += total; S.since = now;
    fx(S, { k: 'sold', pid: p.id, g: total });
    fx(S, { k: 'lvl', pid: p.id, d: lv });
    log(S, `💰 ${p.name} vendeu ${cs.length} ite${cs.length > 1 ? 'ns' : 'm'} no Brechó por ${total} moedas e subiu ${lv} nível.`);
  },
  outfit(S, p) {
    const e = need(S, p); if (e) return e;
    if (inCombat(S, p)) return 'No meio da briga não dá';
    let n = 0;
    for (let i = 0; i < 30; i++) {
      const best = p.hand.filter(x => upgrade(p, x)).sort((a, b) => itemBonus(p, { c: b }) - itemBonus(p, { c: a }))[0];
      if (!best) break;
      take(p.hand, best); equip(S, p, best, false); n++;
    }
    if (!n) return 'Você já está com o melhor que tem';
    log(S, `${p.name} se equipou: força ${power(p)}.`);
  },
  unequip(S, p, a) {
    const e = need(S, p); if (e) return e;
    if (inCombat(S, p)) return 'No meio da briga não dá';
    const it = p.items.find(i => i.c === a.c); if (!it) return 'Item não encontrado';
    take(p.items, it); p.hand.push(it.c);
  },
  drop(S, p, a) {
    const e = need(S, p); if (e) return e;
    if (inCombat(S, p)) return 'No meio da briga não dá';
    if (take(p.cls, a.c) || take(p.race, a.c)) { discard(S, a.c); log(S, `${p.name} abandonou ${C(a.c).n}.`); revalidate(S, p); return; }
    return 'Só dá pra abandonar classe ou raça';
  },
  play(S, p, a, now) {
    const e = need(S, p); if (e) return e;
    if (!str(a.c) || !p.hand.includes(a.c)) return 'Essa carta não está na sua mão';
    const d = C(a.c), h = PLAY[d.t];
    if (!h) return 'Essa carta não se joga assim';
    const r = h(S, p, a, d, now);
    if (!r && isTurn(S, p)) S.since = now;
    return r;
  },

  attack(S, p, a, now) {
    const c = S.combat; if (!c || c.f !== p?.id) return 'Só quem está lutando ataca';
    if (c.stage === 'closing') return;
    if (!totals(S).win) return 'Você ainda está perdendo';
    const humans = S.players.filter(q => q.id !== c.f && q.id !== c.h && !isAuto(q)).length;
    c.stage = 'closing'; c.passed = {}; c.min = now + 2200; c.until = now + (humans ? 10000 : 2600); c.ask = null; c.bm = {};
    S.since = now;
    fx(S, { k: 'closing', pid: p.id });
  },
  pass(S, p) {
    const c = S.combat; if (!c || !p || c.stage !== 'closing' || p.id === c.f) return;
    c.passed[p.id] = 1;
  },
  askHelp(S, p, a, now) {
    const c = S.combat; if (!c || c.f !== p?.id) return 'Só quem está lutando pede ajuda';
    if (c.h) return 'Você já tem ajudante';
    if (S.players.length < 2) return;
    const max = treasureCount(S);
    c.ask = { share: Math.max(0, Math.min(max, a.share | 0)) }; S.since = now;
    if (c.stage === 'closing') interrupt(S);
    fx(S, { k: 'ask', pid: p.id, share: c.ask.share });
    log(S, `🆘 ${p.name} pede ajuda e oferece ${c.ask.share} tesouro${c.ask.share === 1 ? '' : 's'}.`);
  },
  acceptHelp(S, p) {
    const c = S.combat; if (!c || !p || !c.ask || c.h || p.id === c.f) return 'A oferta já era';
    c.h = p.id; c.share = c.ask.share; c.ask = null; c.offers = {};
    log(S, `🤝 ${p.name} entrou na briga para ajudar ${P(S, c.f).name}.`);
    fx(S, { k: 'helper', pid: p.id }); interrupt(S);
  },
  offerHelp(S, p, a) {
    const c = S.combat; if (!c || !p || c.h || p.id === c.f) return 'Agora não dá pra ajudar';
    c.offers[p.id] = Math.max(0, Math.min(treasureCount(S), a.share | 0));
    fx(S, { k: 'offer', pid: p.id, share: c.offers[p.id] });
  },
  takeOffer(S, p, a) {
    const c = S.combat; if (!c || c.f !== p?.id || c.h) return 'Agora não';
    if (!(a.pid in c.offers) || !P(S, a.pid)) return 'Essa oferta sumiu';
    c.h = a.pid; c.share = c.offers[a.pid]; c.offers = {}; c.ask = null;
    log(S, `🤝 ${P(S, a.pid).name} entrou na briga para ajudar ${p.name}.`);
    fx(S, { k: 'helper', pid: a.pid }); interrupt(S);
  },
  flee(S, p, a, now) {
    const c = S.combat; if (!c || c.f !== p?.id) return 'Só quem está lutando decide fugir';
    resolveFlee(S, now);
  },
  revenge(S, p) {
    const c = S.combat; if (!c || !p) return 'Só em combate';
    if (inCombat(S, p)) return 'Você está nessa briga';
    if (!p.gr.includes(c.f)) return 'Você não guarda rancor dessa pessoa';
    take(p.gr, c.f); c.ms[0].b += 3; c.rv[p.id] = 1; foe(S, p);
    log(S, `${p.name} cobrou o rancor de ${P(S, c.f).name}: +3 para o monstro.`);
    fx(S, { k: 'revenge', pid: p.id, to: c.f }); fx(S, { k: 'shot', pid: p.id, side: 'm', b: 3 }); interrupt(S);
  },
  spell(S, p, a) {
    const c = S.combat; if (!c || !p) return 'Só em combate';
    if (!has(p, 'feiticeiro')) return 'Só Feiticeiro';
    if (c.spell[p.id]) return 'Você já usou o feitiço neste combate';
    if (!str(a.c) || !p.hand.includes(a.c)) return 'Escolha uma carta da mão para descartar';
    take(p.hand, a.c); discard(S, a.c); c.spell[p.id] = 1;
    if (a.side === 'h') c.hb += 3; else { const m = c.ms[a.idx | 0] || c.ms[0]; m.b += 3; foe(S, p); }
    log(S, `📲 ${p.name} lançou um feitiço: +3 para ${a.side === 'h' ? 'os heróis' : 'o monstro'}.`);
    fx(S, { k: 'shot', pid: p.id, side: a.side === 'h' ? 'h' : 'm', b: 3 }); interrupt(S);
  },
  respond(S, p, a) {
    const pr = S.prompt; if (!pr || pr.pid !== p?.id) return;
    S.prompt = null;
    const sal = a.use && p.hand.find(c => C(c).t === 'sal');
    if (sal) { take(p.hand, sal); discard(S, sal); discard(S, pr.c); log(S, `🧂 ${p.name} tomou um banho de sal grosso e cancelou ${C(pr.c).n}.`); fx(S, { k: 'sal', pid: p.id }); }
    else landCurse(S, p, pr.c, pr.by);
  },
};

const useCard = (S, p, cid) => { take(p.hand, cid); discard(S, cid); };
const PLAY = {
  item(S, p, a) {
    if (inCombat(S, p)) return 'Não dá pra trocar de roupa no meio da briga';
    const q = canEquip(p, a.c, false); if (!q.ok) return q.why;
    take(p.hand, a.c); equip(S, p, a.c, false);
  },
  class(S, p, a, d) {
    if (inCombat(S, p)) return 'No meio da briga não dá';
    if (has(p, d.key)) return 'Você já é isso';
    take(p.hand, a.c);
    const arr = d.t === 'class' ? p.cls : p.race, cap = 1 + ((d.t === 'class' ? p.x2c : p.x2r) ? 1 : 0);
    while (arr.length >= cap) discard(S, arr.shift());
    arr.push(a.c); revalidate(S, p);
    log(S, `${p.name} agora é ${d.n}.`); fx(S, { k: 'become', pid: p.id, c: a.c });
  },
  race(S, p, a, d, now) { return PLAY.class(S, p, a, d, now); },
  faztudo(S, p, a) { if (p.x2c) return 'Você já é Faz-Tudo'; take(p.hand, a.c); p.x2c = a.c; fx(S, { k: 'become', pid: p.id, c: a.c }); },
  mestico(S, p, a) { if (p.x2r) return 'Você já é Mestiço'; take(p.hand, a.c); p.x2r = a.c; fx(S, { k: 'become', pid: p.id, c: a.c }); },
  shot(S, p, a, d) {
    const c = S.combat; if (!c) return 'Só durante um combate';
    take(p.hand, a.c); c.shots.push(a.c);
    const side = a.side === 'h' ? 'h' : 'm';
    const b = shotB(S, d);
    if (side === 'h') c.hb += b; else { (c.ms[a.idx | 0] || c.ms[0]).b += b; foe(S, p); }
    log(S, `${p.name} jogou ${d.n}: +${b} para ${side === 'h' ? 'os heróis' : 'o monstro'}.`);
    fx(S, { k: 'shot', pid: p.id, c: a.c, side, b }); interrupt(S);
  },
  mod(S, p, a, d) {
    const c = S.combat; if (!c) return 'Só durante um combate';
    const m = c.ms[a.idx | 0] || c.ms[0];
    take(p.hand, a.c); m.mods.push(a.c); if (d.b > 0) foe(S, p);
    log(S, `${p.name} deixou ${C(m.c).n} "${d.n}" (${sgn(d.b)}).`);
    fx(S, { k: 'shot', pid: p.id, c: a.c, side: 'm', b: d.b }); interrupt(S);
  },
  primo(S, p, a) {
    const c = S.combat; if (!c) return 'Só durante um combate';
    if (!str(a.m) || !p.hand.includes(a.m) || C(a.m).t !== 'monster') return 'Você precisa de um monstro na mão';
    useCard(S, p, a.c); take(p.hand, a.m); c.ms.push({ c: a.m, mods: [], b: 0 }); foe(S, p);
    log(S, `👋 ${p.name} chamou ${C(a.m).n} pra briga!`);
    fx(S, { k: 'fight', pid: p.id, c: a.m, add: 1 }); interrupt(S);
  },
  ilusao(S, p, a) {
    const c = S.combat; if (!c || c.f !== p.id) return 'Só no seu próprio combate';
    if (!str(a.m) || !p.hand.includes(a.m) || C(a.m).t !== 'monster') return 'Você precisa de um monstro na mão';
    useCard(S, p, a.c); take(p.hand, a.m);
    const old = c.ms[0]; discard(S, old.c); old.mods.forEach(x => discard(S, x));
    c.ms[0] = { c: a.m, mods: [], b: 0 };
    log(S, `🫣 Era ilusão! ${C(old.c).n} na verdade era ${C(a.m).n}.`);
    fx(S, { k: 'fight', pid: p.id, c: a.m }); interrupt(S);
  },
  giratoria(S, p, a, d, now) {
    if (!S.combat) return 'Só durante um combate';
    useCard(S, p, a.c);
    log(S, `♻️ ${p.name} girou a porta: a briga acabou sem vencedor.`);
    fx(S, { k: 'poof', pid: p.id }); endCombat(S, now);
  },
  jeitinho(S, p, a) {
    if (inCombat(S, p)) return 'No meio da briga não dá';
    if (!str(a.i) || !p.hand.includes(a.i) || C(a.i).t !== 'item') return 'Você precisa de um item na mão';
    useCard(S, p, a.c); take(p.hand, a.i); equip(S, p, a.i, true);
    log(S, `🤫 ${p.name} deu um jeitinho e equipou ${C(a.i).n}.`);
  },
  praga(S, p, a, d, now) {
    const t = P(S, a.to); if (!t || t === p) return 'Escolha outro jogador';
    if (S.prompt) return 'Espere a praga anterior resolver';
    take(p.hand, a.c); curse(S, t, a.c, p, now);
    if (S.combat) S.combat.bm = {};
  },
  levelup(S, p, a, d) {
    if (p.lvl >= WIN - 1) return 'O último nível só matando monstro';
    useCard(S, p, a.c); p.lvl++;
    log(S, `⬆️ ${p.name}: ${d.n}. Subiu para o nível ${p.lvl}.`); fx(S, { k: 'lvl', pid: p.id, d: 1 });
  },
  maoboba(S, p, a) {
    const t = P(S, a.to); if (!t || t === p) return 'Escolha outro jogador';
    if (inCombat(S, p) || inCombat(S, t)) return 'Ninguém rouba no meio da briga';
    const it = t.items.find(i => i.c === a.i); if (!it) return 'Escolha um item equipado';
    useCard(S, p, a.c); take(t.items, it); p.hand.push(it.c);
    log(S, `🫳 ${p.name} passou a mão boba em ${C(it.c).n} de ${t.name}!`);
    fx(S, { k: 'gift', pid: t.id, to: p.id, c: it.c });
  },
  amigo(S, p, a) {
    const t = P(S, a.to); if (!t || t === p) return 'Escolha outro jogador';
    if (S.prompt) return 'Espere a praga resolver';
    useCard(S, p, a.c);
    [p.hand, t.hand] = [t.hand, p.hand];
    log(S, `🎁 Amigo secreto! ${p.name} e ${t.name} trocaram de mão.`);
    fx(S, { k: 'swap', pid: p.id, to: t.id });
  },
  dado(S, p, a) {
    const c = S.combat; if (!c || !inCombat(S, p)) return 'Só no seu combate';
    useCard(S, p, a.c); c.fb += 2; log(S, `🎲 ${p.name} trocou o dado por um viciado: +2 para fugir.`);
  },
  vale(S, p, a) {
    if (!isTurn(S, p) || !freeStep(S)) return 'Só no seu turno, fora de combate';
    useCard(S, p, a.c);
    const cs = [draw(S, 'loot'), draw(S, 'loot')].filter(Boolean); p.hand.push(...cs);
    log(S, `🎟️ ${p.name} trocou um vale por 2 cartas do Butim.`); fx(S, { k: 'draw', pid: p.id, deck: 'loot', cs });
  },
  mapa(S, p, a) {
    if (!isTurn(S, p) || !freeStep(S)) return 'Só no seu turno, fora de combate';
    useCard(S, p, a.c);
    const cs = [draw(S, 'door'), draw(S, 'door')].filter(Boolean); p.hand.push(...cs);
    log(S, `🗺️ ${p.name} pegou um atalho e comprou 2 cartas da Masmorra.`); fx(S, { k: 'draw', pid: p.id, deck: 'door', cs });
  },
  despertador(S, p, a, d, now) {
    if (!isTurn(S, p) || S.step !== 'end') return 'Só no fim do seu turno';
    useCard(S, p, a.c); S.step = 'start'; S.since = now;
    log(S, `⏰ ${p.name} acordou cedo e vai abrir outra porta!`); fx(S, { k: 'turn', pid: p.id });
  },
  ima(S, p, a) {
    if (inCombat(S, p)) return 'No meio da briga não dá';
    if (!S.dLoot.length) return 'O descarte do Butim está vazio';
    const x = S.dLoot.pop(); useCard(S, p, a.c); p.hand.push(x);
    log(S, `🧲 ${p.name} puxou ${C(x).n} do descarte.`);
  },
  amarelo(S, p, a) {
    const c = S.combat; if (!c || !c.h) return 'Só em combate com ajudante';
    const h = P(S, c.h); useCard(S, p, a.c); c.h = null; c.share = 0;
    log(S, `🟨 ${p.name} deu cartão amarelo: ${h.name} foi expulso da briga.`);
    fx(S, { k: 'poof', pid: h.id }); interrupt(S);
  },
  francesa(S, p, a, d, now) {
    const c = S.combat; if (!c || !inCombat(S, p)) return 'Só no seu combate';
    useCard(S, p, a.c); c.auto = true; resolveFlee(S, now);
  },
  sal(S, p, a) {
    if (!p.deb.length) return 'Guarde para quando uma praga te atingir';
    useCard(S, p, a.c); p.deb = []; log(S, `🧂 ${p.name} tomou banho de sal grosso e limpou os azares.`);
  },
};

function afterAction(S, now) {
  const c = S.combat;
  if (!c || S.phase !== 'play') return;
  if (c.stage === 'closing') {
    if (!totals(S).win) { c.stage = 'fight'; c.until = null; c.passed = {}; say(S, P(S, c.f), [2, 5, 18, 19], 0.6); return; }
    const wait = S.players.filter(q => q.id !== c.f && q.id !== c.h && !isAuto(q));
    if (wait.every(q => c.passed[q.id])) c.until = Math.min(c.until, Math.max(now, c.min));
  }
}

export function apply(S, pid, a, now = Date.now()) {
  if (!a || typeof a.k !== 'string' || !Object.prototype.hasOwnProperty.call(ACT, a.k)) return false;
  const p = P(S, pid);
  if (p && S.prompt && S.prompt.pid === pid && !['respond', 'emote', 'leave'].includes(a.k)) {
    fx(S, { k: 'err', pid, m: 'Responda à praga primeiro' }); return true;
  }
  let r;
  try { r = ACT[a.k](S, p, a, now, pid); } catch (e) { r = 'Deu ruim nessa jogada'; if (typeof console !== 'undefined') console.error(e); }
  if (typeof r === 'string') fx(S, { k: 'err', pid, m: r });
  afterAction(S, now);
  return true;
}

// ---------- bots ----------
const act = (S, p, a, now) => { const n = S.fxn; apply(S, p.id, a, now); const last = S.fx[S.fx.length - 1]; if (S.fxn > n && last.k === 'err' && last.pid === p.id && last.i > n) { S.fx.pop(); return false; } return true; };
const maxLvl = S => Math.max(...S.players.map(p => p.lvl));

function botPrep(S, p, now, end) {
  for (const cid of [...p.hand]) {
    const d = C(cid);
    if (d.t === 'item') {
      if (upgrade(p, cid) && act(S, p, { k: 'outfit' }, now)) return true;
    } else if (d.t === 'class' || d.t === 'race') {
      const arr = d.t === 'class' ? p.cls : p.race, cap = 1 + ((d.t === 'class' ? p.x2c : p.x2r) ? 1 : 0);
      if (arr.length < cap && !has(p, d.key) && act(S, p, { k: 'play', c: cid }, now)) return true;
    } else if (d.t === 'faztudo' || d.t === 'mestico' || d.t === 'vale' || d.t === 'mapa') {
      if (act(S, p, { k: 'play', c: cid }, now)) return true;
    } else if (d.t === 'levelup') {
      if (p.lvl < WIN - 1 && act(S, p, { k: 'play', c: cid }, now)) return true;
    } else if (d.t === 'praga' && !S.prompt && Math.random() < 0.5) {
      const others = S.players.filter(q => q !== p).sort((a, b) => b.lvl - a.lvl);
      if (others[0] && others[0].lvl >= p.lvl && act(S, p, { k: 'play', c: cid, to: others[0].id }, now)) return true;
    } else if (d.t === 'maoboba' && Math.random() < 0.6) {
      const t = S.players.filter(q => q !== p && q.items.length).sort((a, b) => b.lvl - a.lvl)[0];
      if (t) { const it = [...t.items].sort((a, b) => C(b.c).b - C(a.c).b)[0]; if (act(S, p, { k: 'play', c: cid, to: t.id, i: it.c }, now)) return true; }
    } else if (d.t === 'sal' && p.deb.length) {
      if (act(S, p, { k: 'play', c: cid }, now)) return true;
    }
  }
  if (end && p.lvl < WIN - 1) {
    const junk = p.hand.filter(c => C(c).t === 'item');
    let tot = 0; const cs = [];
    for (const c of junk) { cs.push(c); tot += goldOf(p, c); if (tot >= lvlCost(S)) break; }
    if (tot >= lvlCost(S) && act(S, p, { k: 'sell', cs }, now)) return true;
  }
  return false;
}
function botTurn(S, p, now) {
  switch (S.step) {
    case 'start': if (botPrep(S, p, now)) return true; return act(S, p, { k: 'explore' }, now);
    case 'explored': {
      const pw = power(p);
      const m = p.hand.filter(c => C(c).t === 'monster' && C(c).lv <= pw - 2).sort((a, b) => C(b).lv - C(a).lv)[0];
      if (m && act(S, p, { k: 'trouble', c: m }, now)) return true;
      return act(S, p, { k: 'loot' }, now);
    }
    case 'end': if (botPrep(S, p, now, true)) return true; return act(S, p, { k: 'endTurn' }, now);
    case 'charity': {
      const over = Math.max(0, p.hand.length - handLimit(p));
      const cs = [...p.hand].sort((a, b) => (C(a).gold || 0) - (C(b).gold || 0)).slice(0, over);
      return act(S, p, { k: 'give', cs }, now);
    }
  }
  return false;
}
function botFight(S, f, now) {
  const c = S.combat, T = totals(S);
  if (c.stage === 'closing') return false;
  c.n++;
  if (T.win) return act(S, f, { k: 'attack' }, now);
  const need = T.mon - T.hero + (T.tie ? 0 : 1);
  const shots = f.hand.filter(x => C(x).t === 'shot').sort((a, b) => C(b).b - C(a).b);
  const weak = f.hand.filter(x => C(x).t === 'mod' && C(x).b < 0);
  const sum = shots.reduce((s, x) => s + shotB(S, C(x)), 0) + weak.reduce((s, x) => s - C(x).b, 0);
  if (sum >= need) {
    if (weak.length) return act(S, f, { k: 'play', c: weak[0], idx: 0 }, now);
    return act(S, f, { k: 'play', c: shots[0], side: 'h' }, now);
  }
  const offer = Object.keys(c.offers).filter(id => { const q = P(S, id); return q && T.hero + power(q) > T.mon && c.offers[id] <= 2; }).sort((a, b) => c.offers[a] - c.offers[b])[0];
  if (offer && !c.h) return act(S, f, { k: 'takeOffer', pid: offer }, now);
  if (!c.h && !c.asked && S.players.length > 1) { c.asked = 1; return act(S, f, { k: 'askHelp', share: 1 }, now); }
  if (c.ask && c.n < 6) return false;
  const esc = f.hand.find(x => C(x).t === 'francesa');
  if (esc && c.ms.some(m => C(m.c).bad.some(e => e[0] === 'die' || e[0] === 'lvl'))) return act(S, f, { k: 'play', c: esc }, now);
  return act(S, f, { k: 'flee' }, now);
}
function botStep(S, now) {
  if (S.prompt) {
    const p = P(S, S.prompt.pid);
    if (p && isAuto(p)) { const d = C(S.prompt.c); const bad = d.fx.some(e => ['lvl', 'best', 'class', 'race', 'items'].includes(e[0])); return act(S, p, { k: 'respond', use: bad }, now); }
    return false;
  }
  const c = S.combat;
  if (c) {
    const f = P(S, c.f);
    for (const b of shuffle(S.players.filter(isAuto))) {
      if (b.id === c.f || b.id === c.h) continue;
      const mem = c.bm[b.id] || (c.bm[b.id] = {});
      const T = totals(S);
      if (c.ask && !c.h && !mem.h) {
        mem.h = 1;
        if (f.lvl < 8 && T.hero + power(b) > T.mon && (c.ask.share > 0 || Math.random() < 0.3) && Math.random() < 0.8) return act(S, b, { k: 'acceptHelp' }, now);
      }
      if (c.stage === 'closing' && !mem.b) {
        mem.b = 1;
        const threat = f.lvl >= 6 || (f.lvl >= maxLvl(S) && f.lvl > b.lvl);
        if (Math.random() < (threat ? 0.85 : 0.25)) {
          const gap = T.hero - T.mon + (T.tie ? 1 : 0);
          if (b.gr.includes(c.f) && (gap <= 3 || Math.random() < 0.3)) { say(S, b, [1, 5, 18], 0.7); return act(S, b, { k: 'revenge' }, now); }
          const val = x => (C(x).t === 'shot' ? shotB(S, C(x)) : C(x).b);
          const cards = b.hand.filter(x => (C(x).t === 'shot') || (C(x).t === 'mod' && C(x).b > 0)).sort((x, y) => val(x) - val(y));
          const one = cards.find(x => val(x) >= gap) || (threat && f.lvl >= 8 ? cards[cards.length - 1] : null);
          if (one) { say(S, b, [1, 5, 11, 12, 13, 17], 0.6); return act(S, b, { k: 'play', c: one, side: 'm', idx: 0 }, now); }
        }
      }
    }
    if (isAuto(f)) return botFight(S, f, now);
    return false;
  }
  const p = cur(S);
  if (p && isAuto(p)) return botTurn(S, p, now);
  return false;
}

export function tick(S, now = Date.now()) {
  if (S.phase !== 'play') return false;
  let ch = false;
  if (S.prompt && now >= S.prompt.until) { const p = P(S, S.prompt.pid); if (p) apply(S, p.id, { k: 'respond', use: false }, now); else S.prompt = null; ch = true; }
  const c = S.combat;
  if (c && c.stage === 'closing' && now >= c.until) {
    if (totals(S).win) resolveWin(S, now); else { c.stage = 'fight'; c.until = null; }
    ch = true;
  }
  const tp = cur(S);
  if (S.phase === 'play' && tp && !tp.bot && !tp.auto && S.since && now - S.since > (tp.afk ? 8000 : 75000)) {
    tp.auto = true; tp.afk = true;   // sumiu uma vez: nas próximas ninguém espera tanto, até a pessoa mexer em algo ch = true;
    log(S, `${tp.name} sumiu por um tempo. O piloto automático joga este turno.`);
  }
  if (S.phase === 'play' && now >= S.botAt) {
    if (botStep(S, now)) { ch = true; afterAction(S, now); }
    // arrumar a mochila é rápido; briga e porta merecem suspense
    S.botAt = now + (!S.combat && (S.step === 'start' || S.step === 'end') ? 420 + rnd(350) : 850 + rnd(650));
  }
  return ch;
}

// ---------- opções de jogada de uma carta (para a interface) ----------
export function cardActions(S, pid, cid) {
  const p = P(S, pid), out = [];
  if (!p || S.phase !== 'play' || !p.hand.includes(cid)) return out;
  const d = C(cid), c = S.combat, mine = isTurn(S, p), inC = inCombat(S, p);
  const others = S.players.filter(q => q !== p);
  const go = (l, a, o = {}) => out.push({ l, a: { k: 'play', c: cid, ...a }, ...o });
  const no = l => out.push({ l, off: 1 });
  const monsters = p.hand.filter(x => C(x).t === 'monster');
  switch (d.t) {
    case 'monster':
      if (mine && S.step === 'explored') out.push({ l: 'Caçar encrenca: lutar com este monstro', a: { k: 'trouble', c: cid } });
      else if (c && p.hand.some(x => C(x).t === 'primo')) go('Chamar pra briga (usa Chama o Primo!)', { c: p.hand.find(x => C(x).t === 'primo'), m: cid }, { tone: 'bad' });
      else no('Lute com ele no seu turno, depois de abrir uma porta sem monstro');
      break;
    case 'item': {
      if (inC) { no('Não dá pra trocar de equipamento no meio da briga'); break; }
      const q = canEquip(p, cid, false);
      if (q.ok) go(q.rep.length ? `Equipar (guarda ${q.rep.map(it => C(it.c).n).join(', ')})` : 'Equipar');
      else no(q.why);
      break;
    }
    case 'class': case 'race':
      if (inC) no('No meio da briga não dá'); else if (has(p, d.key)) no('Você já é isso'); else go(`Virar ${d.n}`);
      break;
    case 'faztudo': case 'mestico': go('Usar'); break;
    case 'shot':
      if (!c) { no('Só durante um combate'); break; }
      go(`+${shotB(S, d)} para os heróis`, { side: 'h' }, { tone: 'good' });
      c.ms.forEach((m, i) => go(`+${shotB(S, d)} para ${C(m.c).n}`, { side: 'm', idx: i }, { tone: 'bad' }));
      break;
    case 'mod':
      if (!c) { no('Só durante um combate'); break; }
      c.ms.forEach((m, i) => go(`Aplicar em ${C(m.c).n} (${sgn(d.b)})`, { idx: i }, { tone: d.b > 0 ? 'bad' : 'good' }));
      break;
    case 'primo':
      if (!c) no('Só durante um combate'); else if (!monsters.length) no('Você precisa de um monstro na mão');
      else monsters.forEach(m => go(`Chamar ${C(m).n} (nível ${C(m).lv})`, { m }, { tone: 'bad' }));
      break;
    case 'ilusao':
      if (!c || c.f !== pid) no('Só no seu próprio combate'); else if (!monsters.length) no('Você precisa de um monstro na mão');
      else monsters.forEach(m => go(`Trocar por ${C(m).n} (nível ${C(m).lv})`, { m }));
      break;
    case 'giratoria': if (c) go('Acabar com a briga agora'); else no('Só durante um combate'); break;
    case 'jeitinho': {
      const items = p.hand.filter(x => C(x).t === 'item');
      if (inC) no('No meio da briga não dá'); else if (!items.length) no('Você precisa de um item na mão');
      else items.forEach(i => go(`Equipar ${C(i).n} (+${C(i).b})`, { i }));
      break;
    }
    case 'praga':
      if (S.prompt) no('Espere a praga anterior resolver');
      else others.forEach(q => go(`Rogar em ${q.name} (nível ${q.lvl})`, { to: q.id }, { tone: 'bad' }));
      break;
    case 'levelup': if (p.lvl >= WIN - 1) no('O último nível só matando monstro'); else go('Subir 1 nível', {}, { tone: 'good' }); break;
    case 'maoboba': {
      let any = false;
      for (const q of others) for (const it of q.items) { any = true; go(`${C(it.c).n} (+${C(it.c).b})`, { to: q.id, i: it.c }, { g: `Roubar de ${q.name}`, tone: 'bad' }); }
      if (!any) no('Ninguém tem item equipado');
      break;
    }
    case 'amigo': others.forEach(q => go(`Trocar de mão com ${q.name} (${q.hand.length} cartas)`, { to: q.id }, { tone: 'bad' })); break;
    case 'dado': if (inC) go('+2 nos dados de fuga'); else no('Só no seu combate'); break;
    case 'vale': case 'mapa': if (mine && freeStep(S)) go('Comprar 2 cartas'); else no('Só no seu turno, fora de combate'); break;
    case 'despertador': if (mine && S.step === 'end') go('Abrir outra porta'); else no('Só no fim do seu turno'); break;
    case 'ima': if (S.dLoot.length) go(`Pegar ${C(S.dLoot[S.dLoot.length - 1]).n} do descarte`); else no('O descarte do Butim está vazio'); break;
    case 'amarelo': if (c && c.h) go(`Expulsar ${P(S, c.h).name} da briga`, {}, { tone: 'bad' }); else no('Só em combate com ajudante'); break;
    case 'francesa': if (inC) go('Fugir sem rolar dado', {}, { tone: 'good' }); else no('Só no seu combate'); break;
    case 'sal': if (p.deb.length) go('Limpar meus azares'); else no('Guarde: ela aparece sozinha quando uma praga te atingir'); break;
  }
  if (c && has(p, 'feiticeiro') && !c.spell[pid]) {
    out.push({ l: 'Feitiço: descartar para +3 aos heróis', a: { k: 'spell', c: cid, side: 'h' }, g: 'Feiticeiro de Aplicativo', tone: 'good' });
    c.ms.forEach((m, i) => out.push({ l: `Feitiço: descartar para +3 em ${C(m.c).n}`, a: { k: 'spell', c: cid, side: 'm', idx: i }, g: 'Feiticeiro de Aplicativo', tone: 'bad' }));
  }
  return out;
}

// Contagem total de cartas em jogo (para testes de conservação).
export function countCards(S) {
  let n = S.door.length + S.loot.length + S.dDoor.length + S.dLoot.length;
  for (const p of S.players) n += p.hand.length + p.items.length + p.cls.length + p.race.length + (p.x2c ? 1 : 0) + (p.x2r ? 1 : 0);
  if (S.combat) n += S.combat.shots.length + S.combat.ms.reduce((s, m) => s + 1 + m.mods.length, 0);
  if (S.prompt) n += 1;
  return n;
}
