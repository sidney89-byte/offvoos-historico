// Masmorra da Trairagem — interface (telas, cartas, folhas e efeitos).
import { CARDS, C, TYPE, SLOT, ruleText, flavor, effText, UNIQUE } from './cards.js';
import { P, cur, totals, treasureCount, power, handLimit, has, inCombat, cardActions, goldOf, lvlCost, shotB, upgrade, EMOTES, AVATARS, WIN, MAXP } from './engine.js';
import { EVENTS } from './events.js';
import { Session, cleanCode } from './net.js';
import { platform } from './platform.js';
import { ava, AVN, doorH, CHEST, BACK, EVART, SCENE, ic } from './gfx.js';
import { sfx } from './sfx.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const J = o => esc(JSON.stringify(o));
const sgn = n => (n > 0 ? '+' + n : '' + n);
const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const plain = s => String(s).replace(/^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\s]+/u, '');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};

const ui = {
  name: '', av: AVATARS[0], pid: null, S: null, m: {}, sheet: null, sel: null, view: 'home',
  seenFx: 0, fxKey: null, fxQ: [], fxBusy: false, hold: false, seen: {}, flip: {}, bump: {},
  pending: null, joinAt: 0, opened: null, tick: 0, fan: null,
};
let ses = null, raf = 0;

// ---------- cartas ----------
// Ilustrações: um desenho vetorial por carta, carregado de art.json (o emoji é só reserva).
let ART = {};
const artH = cid => { const d = C(cid), a = ART[d.id]; return a ? `<svg viewBox="0 0 200 160" aria-hidden="true">${a}</svg>` : d.e; };
const kind = d => (TYPE[d.t] ? d.t : 'special');
const isRare = d => (d.t === 'monster' && d.lv >= 14) || (d.t === 'item' && d.b >= 4) || (d.t === 'shot' && d.b >= 5) || (d.t === 'mod' && d.b >= 10);
function cardH(cid, o = {}) {
  const d = C(cid);
  const badge = d.t === 'monster' ? d.lv : (d.t === 'item' || d.t === 'shot') ? '+' + d.b : d.t === 'mod' ? sgn(d.b) : d.t === 'levelup' ? '+1' : '';
  const type = d.t === 'item' ? SLOT[d.slot] + (d.hands === 2 ? ' · 2 mãos' : '') + (d.big ? ' · Grande' : '') : (TYPE[d.t] || 'Especial');
  let foot = '';
  if (o.big) {
    let end = '';
    if (d.t === 'monster') end = `${pl(d.tr, 'tesouro', 'tesouros')} · +${pl(d.up, 'nível', 'níveis')}`;
    else if (d.gold) end = `Vale ${d.gold} moedas no Brechó`;
    const r = ruleText(d), f = flavor(d);
    foot = `${r ? `<span class="c-rule">${esc(r)}</span>` : ''}${f ? `<span class="c-flav">${esc(f)}</span>` : ''}${end ? `<span class="c-foot">${end}</span>` : ''}`;
  }
  const tag = o.ui === 'none' ? 'div' : 'button';
  return `<${tag} class="card t-${kind(d)} ${isRare(d) ? 'rare' : ''} ${o.big ? 'big' : ''} ${o.cls || ''}"${o.ui === 'none' ? '' : ` data-ui="card" data-w="${o.w || 'view'}" data-c="${cid}" aria-label="${esc(d.n)}"`}><span class="c-top"><span class="c-type">${ic(kind(d))}<em>${type}</em></span>${badge !== '' ? `<b class="c-badge">${o.big && d.t === 'monster' ? 'Nível ' : ''}${badge}</b>` : ''}</span><span class="c-art">${artH(cid)}</span><span class="c-name">${esc(d.n)}</span>${foot}</${tag}>`;
}
// classe de animação que dura só alguns ms (para não reiniciar a cada redesenho)
function fresh(map, key, ms) { const now = Date.now(); if (!map[key]) map[key] = now; return now - map[key] < ms; }
const lvB = n => `<b class="lvb">${n}</b>`;

// ---------- sessão ----------
function onState(S, m) { ui.S = S; ui.m = m; schedule(); }
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }
function newSession(net) {
  if (ses) ses.stop();
  Object.assign(ui, { S: null, m: {}, sheet: null, sel: null, fxKey: null, fxQ: [], seen: {}, flip: {}, opened: null });
  ses = new Session({ db: net ? net.db : null, room: net ? net.room : null, pid: ui.pid, onState, busy: () => ui.fxBusy });
}
const send = a => ses && ses.send(a);
function setHash(code) { try { const h = code ? 'sala-' + code : ''; if (location.hash.replace('#', '') !== h) location.hash = h; } catch (e) {} }
function needName() { ui.name = $('#name').value.trim() || AVN[ui.av]; store.set('mt-name', $('#name').value.trim()); store.set('mt-av', ui.av); return ui.name; }
async function createRoom() {
  needName();
  if (!platform.online) return toast('O multiplayer não está disponível aqui', 'err');
  $('#b-create').disabled = true;
  let net;
  try { net = await platform.net(null); } catch (e) { $('#b-create').disabled = false; return toast(platform.connFail, 'err', 4500); }
  newSession(net);
  try { const code = await ses.create({ name: ui.name, av: ui.av }); setHash(code); }
  catch (e) { ses.stop(); toast(platform.denied, 'err', 5200); }
  $('#b-create').disabled = false; schedule();
}
async function joinRoom(raw) {
  const code = cleanCode(raw);
  if (code.length < 4) return toast('Digite o código da sala (4 letras)', 'err');
  needName();
  if (!platform.online) return toast('O multiplayer não está disponível aqui', 'err');
  let net;
  try { net = await platform.net(code); } catch (e) { return toast(platform.connFail, 'err', 4500); }
  newSession(net); ui.joinAt = Date.now(); ui.pending = null;
  ses.join(code, { name: ui.name, av: ui.av }); setHash(code); schedule();
}
function startLocal(state) {
  needName(); newSession(null); ses.startLocal({ name: ui.name, av: ui.av, bots: 3, state }); schedule();
}
function goHome() { if (ses) ses.stop(); Object.assign(ui, { S: null, m: {}, sheet: null, sel: null, fxQ: [] }); setHash(''); schedule(); }

// ---------- desenho ----------
function put(el, html) {
  if (el._h === html) return;
  const sc = [...el.querySelectorAll('.strip')].map(s => s.scrollLeft);
  el.innerHTML = html; el._h = html;
  el.querySelectorAll('.strip').forEach((s, i) => { if (sc[i]) s.scrollLeft = sc[i]; });
}
function render() {
  const S = ui.S, m = ui.m;
  if (m.error) {
    const msg = m.error === 'notfound' ? 'Sala não encontrada. Confira o código.' : m.error === 'nodb' ? 'O multiplayer não está disponível aqui.' : 'A conexão com a sala caiu.';
    goHome(); toast(msg, 'err', 4000); return;
  }
  const view = ui.view = !ses || !ses.mode ? 'home' : (!S || S.phase === 'lobby') ? 'lobby' : 'game';
  for (const v of ['home', 'lobby', 'game']) $('#' + v).classList.toggle('on', v === view);
  renderBar(view);
  if (view === 'home') renderHome();
  if (view === 'lobby') renderLobby();
  if (view === 'game' && !ui.hold) renderGame();
  renderSheet(view);
  pumpFx();
}
function renderBar(view) {
  const m = ui.m, shr = $('#shr'); if (shr) shr.hidden = view === 'game';
  const snd = `<button class="ghost i" data-ui="sound" aria-label="${sfx.on ? 'Desligar som' : 'Ligar som'}">${ic(sfx.on ? 'sound' : 'mute')}</button>`;
  let h;
  if (view === 'home') h = `<button class="ghost" data-ui="rules">Como jogar</button>${snd}<span class="grow"></span>`;
  else {
    const chip = m.mode === 'online' ? `<button class="codechip" data-ui="copylink" aria-label="Copiar link da sala">${ic('link')}${esc((m.code || '').toUpperCase())}</button>` : `<b class="brand">Treino</b>`;
    h = `${chip}<span class="grow"></span>${snd}${view === 'game' ? `<button class="ghost i" data-ui="log" aria-label="Histórico">${ic('scroll')}</button><button class="ghost i" data-ui="rules" aria-label="Como jogar">${ic('q')}</button>` : ''}<button class="ghost" data-ui="leave">Sair</button>`;
  }
  put($('#barin'), h);
}
function rollFan() {
  const by = t => { const l = Object.values(CARDS).filter(d => d.t === t); return l[Math.floor(Math.random() * l.length)].id; };
  ui.fan = ['monster', Math.random() < 0.5 ? 'item' : 'shot', 'praga'].map(by);
}
function renderHome() {
  put($('#avs'), AVATARS.map(a => `<button type="button" role="radio" aria-checked="${a === ui.av}" aria-label="${AVN[a]}" data-ui="av" data-a="${a}">${ava(a)}</button>`).join(''));
  put($('#bigav'), ava(ui.av));
  $('#name').placeholder = AVN[ui.av];
  const db = platform.online, msg = $('#netmsg');
  msg.textContent = !platform.ready ? 'Conectando ao multiplayer…' : db ? platform.hintOn : platform.hintOff;
  msg.classList.toggle('warn', platform.ready && !db);
  $('#b-create').disabled = !db;
  $('#joinf').querySelector('button').disabled = !db;
  $('#ncards').textContent = UNIQUE;
  if (!ui.fan) rollFan();
  put($('#fan'), ui.fan.map((c, i) => cardH(c, { ui: 'none', cls: 'f' + (i + 1) })).join(''));
}
function renderLobby() {
  const S = ui.S, m = ui.m, el = $('#lobby');
  if (!S) { put(el, `<div class="roomcode"><span>Procurando a sala</span><b>${esc((m.code || '').toUpperCase())}</b><span>${m.slow ? 'Está demorando. Confira a internet; continuo tentando.' : 'Só um instante…'}</span></div>`); return; }
  const me = P(S, ui.pid), host = S.host === ui.pid, online = m.mode === 'online';
  const seats = S.players.map(p => `<li class="seat ${p.id === ui.pid ? 'mine' : ''}">${ava(p.av)}${p.id === S.host ? `<i class="cr">${ic('crown')}</i>` : ''}<b>${esc(p.name)}</b><small>${p.id === ui.pid ? 'você' : p.bot ? 'bot' : 'pronto pra trair'}</small>${host && p.id !== ui.pid ? `<button class="kick" data-j="${J({ k: 'kick', pid: p.id })}" aria-label="Tirar ${esc(p.name)}">×</button>` : ''}</li>`).join('')
    + Array.from({ length: MAXP - S.players.length }, () => host ? `<li class="seat empty"><button data-j="${J({ k: 'addBot' })}">+<small>pôr bot</small></button></li>` : '<li class="seat empty"><span>?</span></li>').join('');
  let warn = '';
  if (online && !me) {
    const late = Date.now() - ui.joinAt > 9000;
    warn = late && m.canWrite === false && !m.online.length ? `<p class="hint warn">${esc(platform.noPlay)}</p>` : `<p class="hint">Entrando na sala…</p>`;
  }
  put(el, `
    <div class="roomcode">${online ? `<span>Código da sala</span><b>${esc(S.code.toUpperCase())}</b>` : `<b class="t">Treino</b><span>Você contra os bots</span>`}</div>
    ${online ? `<div class="row"><button class="btn gold sm" data-ui="copylink">${ic('link')}Copiar link</button><button class="btn sm" data-ui="copycode">Copiar código</button></div><p class="hint">${esc(platform.lobbyHint)}</p>` : ''}
    ${warn}
    <ul class="seats">${seats}</ul>
    ${host ? `<button class="btn gold big" data-j="${J({ k: 'start' })}" ${S.players.length < 2 ? 'disabled' : ''}>${ic('door')}Entrar na masmorra</button>` : me ? `<p class="hint c">Aguardando ${esc((P(S, S.host) || {}).name || 'o anfitrião')} começar a partida…</p>` : ''}
    <button class="btn line sm" data-ui="rules">Como jogar</button>`);
}

function renderGame() {
  const S = ui.S, m = ui.m, me = P(S, ui.pid), c = S.combat, tp = cur(S);
  // seleção: doar (caridade) abre sozinha
  const mine = me && tp === me;
  if (mine && S.step === 'charity' && me.hand.length > handLimit(me)) { if (!ui.sel || ui.sel.mode !== 'give') ui.sel = { mode: 'give', set: new Set() }; }
  else if (ui.sel && ui.sel.mode === 'give') ui.sel = null;
  if (ui.sel && ui.sel.mode === 'sell' && (!mine || c)) ui.sel = null;
  if (ui.sel && me) for (const x of [...ui.sel.set]) if (!me.hand.includes(x) && !me.items.some(i => i.c === x)) ui.sel.set.delete(x);

  if (!$('#scene').firstChild) $('#scene').innerHTML = SCENE;
  $('#scene').className = 'scene' + (c ? ' war' : ''); $('#game').classList.toggle('war', !!c);
  autoPass(S, me);
  const dots = m.mode === 'online' && m.online && m.online.length, others = S.players.filter(p => p !== me);
  $('#opps').dataset.n = others.length > 3 ? 'many' : others.length;
  put($('#opps'), others.map(p => {
    const fight = c && (c.f === p.id || c.h === p.id), tags = [...p.cls, ...p.race].map(x => `<i class="tg">${artH(x)}</i>`).join('');
    return `<button class="opp ${tp === p ? 'turn' : ''} ${fight ? 'fight' : ''}" data-ui="player" data-p="${esc(p.id)}" aria-label="${esc(p.name)}, nível ${p.lvl}"><span class="o-av">${ava(p.av)}${lvB(p.lvl)}${dots && !p.bot ? `<i class="dot ${m.online.includes(p.id) ? 'on' : ''}"></i>` : ''}${me && me.gr.includes(p.id) ? `<i class="gr">${ic('anger')}</i>` : ''}</span><span class="o-tx"><span class="o-name">${esc(p.name)}</span><span class="o-st">${ic('sword')}${power(p)} ${ic('cards')}${p.hand.length}${tags}</span></span></button>`;
  }).join(''));
  renderTrack(S);

  put($('#stage'), c ? arenaH(S, me) : tableH(S, me, mine));
  const last = plain(S.log[S.log.length - 1] || '');
  put($('#ticker'), `<span>${esc(m.mode === 'online' && platform.down() ? 'Sem conexão. Tentando reconectar…' : m.waiting ? 'Sem resposta de quem está cuidando da sala. O jogo volta quando essa pessoa reabrir o jogo.' : last)}</span>`);
  put($('#cta'), ctaH(S, me, mine));
  put($('#me'), me ? meH(S, me) : `<div class="spec">Você está assistindo.${S.players.some(p => p.bot) ? `<button class="btn sm" data-j="${J({ k: 'takeSeat', name: ui.name, av: ui.av })}">Entrar no lugar de um bot</button>` : ''}</div>`);
}
// Corrida até o nível 10: as fichas são reaproveitadas para deslizarem de verdade.
function renderTrack(S) {
  const el = $('#track');
  if (!el.firstChild) el.innerHTML = `<div class="rail">${Array.from({ length: WIN }, (_, i) => `<i style="left:${i / (WIN - 1) * 100}%">${i === WIN - 1 ? ic('crown') : i + 1}</i>`).join('')}<div class="toks"></div></div>`;
  const box = el.querySelector('.toks'), at = {};
  for (const t of [...box.children]) if (!P(S, t.dataset.p)) t.remove();
  for (const p of [...S.players].sort((a, b) => (a.id === ui.pid) - (b.id === ui.pid))) {
    let t = [...box.children].find(x => x.dataset.p === p.id);
    if (!t) { t = document.createElement('span'); t.dataset.p = p.id; box.appendChild(t); }
    if (t.dataset.a !== p.av) { t.innerHTML = ava(p.av); t.dataset.a = p.av; }
    const k = at[p.lvl] = (at[p.lvl] || 0) + 1;
    t.className = 'tok' + (p.id === ui.pid ? ' mine' : '');
    t.style.left = `calc(${(p.lvl - 1) / (WIN - 1) * 100}% + ${(k - 1) * 9}px)`; t.style.zIndex = k;
  }
}
const evStrip = S => (S.ev && !EVENTS[S.ev].now ? `<button class="evs" data-ui="event">${ic('special')}<b>${esc(EVENTS[S.ev].n)}</b> ${esc(EVENTS[S.ev].s)}</button>` : '');

function tableH(S, me, mine) {
  const tp = cur(S), pile = (k, n, l) => `<div class="pile"><span class="bk">${BACK[k]}</span><i>${l}<b>${n}</b></i></div>`;
  const [t, s] = mine
    ? { start: ['Sua vez!', 'Toque na porta para abrir'], explored: ['Sala vazia', me.hand.some(x => C(x).t === 'monster') ? 'Cace encrenca com um monstro da mão ou vasculhe' : 'Vasculhe para ganhar uma carta'], end: ['Quase lá', 'Vista, venda ou encerre o turno'], charity: ['Mão cheia', 'O excesso vai para o lanterna'] }[S.step] || ['', '']
    : [tp.name, { start: 'vai abrir a porta…', explored: 'está decidindo…', end: 'arruma a mochila…', charity: 'está doando cartas…' }[S.step] || ''];
  let mid;
  if (S.shown) mid = doorH('open', cardH(S.shown.c, { cls: fresh(ui.flip, S.shown.c + S.round, 700) ? 'flip' : '' }));
  else if (mine && S.step === 'start') mid = `<button class="knock" data-j="${J({ k: 'explore' })}" aria-label="Abrir a porta">${doorH('ready')}</button>`;
  else mid = doorH(S.step === 'start' ? '' : 'open');
  return `${evStrip(S)}<div class="sign"><b>${esc(t)}</b><span>${esc(s)}</span></div><div class="table">${pile('door', S.door.length, 'Masmorra')}<div class="spot">${mid}</div>${pile('loot', S.loot.length, 'Butim')}</div>`;
}
function arenaH(S, me) {
  const c = S.combat, T = totals(S), f = P(S, c.f), h = c.h && P(S, c.h), ev = S.ev && !EVENTS[S.ev].now;
  const tr = treasureCount(S), ups = c.ms.reduce((s, m) => s + C(m.c).up, 0), closing = c.stage === 'closing';
  const key = T.hero + ':' + T.mon, bump = ui.bump.k !== key ? (ui.bump = { k: key, t: Date.now() }, true) : Date.now() - ui.bump.t < 400;
  const enter = fresh(ui.flip, 'a' + c.f + c.ms[0].c + S.round, 700) ? 'enter' : '';
  const mons = c.ms.map((m, i) => {
    const mods = [...(S.ev === 'lua' ? ['+2'] : []), ...m.mods.map(x => sgn(C(x).b)), ...(m.b ? [sgn(m.b)] : [])];
    return `<button class="mon" style="--d:${i * -0.7}s" data-ui="card" data-w="view" data-c="${m.c}" aria-label="${esc(C(m.c).n)}"><span class="beast">${artH(m.c)}</span>${mods.length ? `<span class="mods">${mods.map(x => `<b class="${x[0] === '-' ? 'dn' : ''}">${x}</b>`).join('')}</span>` : ''}</button>`;
  }).join('');
  let help = '';
  if (!c.h && c.ask) help += `<div class="helpbox"><span><b>${esc(f.name)}</b> oferece ${pl(c.ask.share, 'tesouro', 'tesouros')} por ajuda</span>${me && me.id !== c.f ? `<button class="btn green sm" data-j="${J({ k: 'acceptHelp' })}">Topar</button>` : ''}</div>`;
  if (!c.h) for (const id of Object.keys(c.offers)) { const q = P(S, id); if (q) help += `<div class="helpbox"><span><b>${esc(q.name)}</b> (força ${power(q)}) ajuda por ${pl(c.offers[id], 'tesouro', 'tesouros')}</span>${me && me.id === c.f ? `<button class="btn green sm" data-j="${J({ k: 'takeOffer', pid: id })}">Topar</button>` : ''}</div>`; }
  const bad = [...new Set(c.ms.map(m => effText(C(m.c).bad)))].join('; ');
  const pct = Math.max(6, Math.min(94, Math.round(T.hero / Math.max(1, T.hero + T.mon) * 100)));
  // sozinho: de onde vem cada ponto; em dupla: força de cada um e o que sobrou de bônus
  const extra = h ? T.hero - power(f) - power(h) : 0;
  const parts = h ? `força ${power(f)} + ${power(h)}${extra ? `, bônus ${sgn(extra)}` : ''}` : T.hp.map(([l, v]) => `${esc(l)} ${v}`).join(' · ');
  const line = C(c.ms[c.ms.length - 1].c).x.replace(/^"|"$/g, '');
  return `<div class="arena ${T.win ? 'win' : 'lose'} ${closing ? 'closing' : ''} ${enter} n${c.ms.length} ${help ? 'hh2' : ''}">
    ${help ? '' : `<div class="taunt"><span>${esc(line)}</span></div>`}
    <div class="duel">
      <div class="side h"><button class="hero" data-ui="player" data-p="${esc(f.id)}" aria-label="${esc(f.name)}">${ava(f.av)}${h ? `<i class="hh">${ava(h.av)}</i>` : ''}</button><div class="total ${bump ? 'bump' : ''}">${T.hero}</div></div>
      <div class="vs">${closing ? `<div class="ring" id="ring"><span>!</span></div>` : 'x'}${ev && !closing ? `<button class="evb" data-ui="event" aria-label="${esc(EVENTS[S.ev].n)}">${ic('special')}</button>` : ''}</div>
      <div class="side m"><div class="mons">${mons}</div><div class="total ${bump ? 'bump' : ''}">${T.mon}</div></div>
    </div>
    <div class="tug"><i style="width:${pct}%"></i></div>
    <div class="names"><span>${esc(f.name)}${h ? ` + ${esc(h.name)}` : ''}<small>${parts}</small></span><span>${c.ms.map(m => esc(C(m.c).n)).join(' + ')}<small>${closing ? 'última chance de trair!' : T.win ? 'está perdendo' : 'está ganhando'}</small></span></div>
    <div class="stakes"><span class="g">${ic('chest')}${tr}</span><span class="g">${ic('up')}+${ups}</span>${T.tie ? '<span class="g">empate vence</span>' : ''}<span class="b">${ic('skull')}${esc(bad)}</span></div>
  </div>${help}`;
}
// Jogadas rápidas de combate: o que dá para fazer agora contra (bad) ou a favor (good) de quem luta.
function quick(S, me, tone) {
  const c = S.combat, out = []; if (!c || !me) return out;
  if (tone === 'bad' && me.gr.includes(c.f) && !inCombat(S, me)) out.push({ rv: 1, n: 'Cobrar rancor', l: `${P(S, c.f).name} te deve essa`, b: '+3', a: { k: 'revenge' } });
  const ok = tone === 'bad' ? ['shot', 'mod', 'primo', 'amarelo', 'giratoria', 'praga'] : ['shot', 'mod', 'francesa', 'dado', 'giratoria'];
  for (const cid of me.hand) {
    const d = C(cid); if (!ok.includes(d.t)) continue;
    for (const o of cardActions(S, me.id, cid)) {
      if (o.off || o.a.k !== 'play' || (o.tone && o.tone !== tone) || (d.t === 'praga' && o.a.to !== c.f)) continue;
      out.push({ c: cid, n: d.n, l: o.l, b: d.t === 'shot' ? '+' + shotB(S, d) : d.t === 'mod' ? sgn(d.b) : '', a: o.a });
    }
  }
  return out;
}
// Sem nada para trair, não faz sentido segurar a contagem de todo mundo.
function autoPass(S, me) {
  const c = S.combat; if (!c || c.stage !== 'closing' || !me || inCombat(S, me) || c.passed[me.id] || ui.passed === c.until) return;
  if (quick(S, me, 'bad').length || (has(me, 'feiticeiro') && !c.spell[me.id] && me.hand.length)) return;
  ui.passed = c.until; setTimeout(() => { if (ui.S && ui.S.combat && ui.S.combat.until === ui.passed) send({ k: 'pass' }); }, 700);
}
function ctaH(S, me, mine) {
  const c = S.combat, tp = cur(S);
  const B = (i, l, j, cls = '') => `<button class="btn ${cls}" data-j="${J(j)}">${ic(i)}<span>${l}</span></button>`;
  const U = (i, l, u, cls = '', n = 0) => `<button class="btn ${cls}" data-ui="${u}">${ic(i)}<span>${l}</span>${n ? `<b class="n">${n}</b>` : ''}</button>`;
  const wait = t => `<div class="wait">${esc(t)}</div>`;
  if (!me) return '';
  const emo = `<button class="btn sq" data-ui="emotes" aria-label="Provocar">${ic('face')}</button>`;
  if (ui.sel) {
    const n = ui.sel.set.size;
    if (ui.sel.mode === 'give') {
      const over = me.hand.length - handLimit(me);
      return `<div class="selinfo">Mão cheia: escolha ${pl(over, 'carta', 'cartas')} para quem está em último (${n}/${over})</div><button class="btn gold" data-ui="selok" ${n === over ? '' : 'disabled'}>Doar e encerrar turno</button>`;
    }
    const cost = lvlCost(S), tot = [...ui.sel.set].reduce((s, x) => s + goldOf(me, x), 0), lv = Math.min(Math.floor(tot / cost), WIN - 1 - me.lvl);
    return `<div class="selinfo">Brechó: toque no que vai vender. <b>${tot}/${cost}</b> moedas${tot >= cost ? (lv > 0 ? ` = +${pl(lv, 'nível', 'níveis')}` : ' (o nível 10 só matando monstro)') : ''}</div><button class="btn gold" data-ui="selok" ${lv > 0 ? '' : 'disabled'}>${ic('coin')}<span>Vender</span></button><button class="btn" data-ui="selcancel">Cancelar</button>`;
  }
  if (c) {
    const T = totals(S);
    if (c.f === me.id) {
      if (c.stage === 'closing') return wait('Atacando… segura a respiração.') + emo;
      const g = quick(S, me, 'good').length, boost = g ? U('boost', 'Reforço', 'boost', T.win ? '' : 'green', g) : '';
      if (T.win) return B('sword', 'Atacar!', { k: 'attack' }, 'gold glow') + boost + emo;
      return (!c.h && S.players.length > 1 ? U('help', 'Ajuda', 'askhelp', g ? '' : 'green') : '') + boost + B('run', 'Fugir', { k: 'flee' }, 'red') + emo;
    }
    if (c.h === me.id) { const g = quick(S, me, 'good').length; return (g ? U('boost', 'Reforço', 'boost', 'green', g) : wait('Você está ajudando nesta briga.')) + emo; }
    const b = quick(S, me, 'bad').length;
    let s = '';
    if (c.stage === 'closing') s += c.passed[me.id] ? wait('Você deixou passar.') : B('pass', 'Deixar', { k: 'pass' });
    if (b) s += U('dagger', 'Trair', 'betray', 'red' + (c.stage === 'closing' ? ' glow' : ''), b);
    if (!c.h) s += U('help', 'Ajudar', 'offerhelp', 'green');
    return (s || wait('Nada na mão para atrapalhar esta briga.')) + emo;
  }
  const up = me.hand.some(x => upgrade(me, x)), dress = up ? B('hanger', 'Vestir', { k: 'outfit' }, 'green') : '';
  if (mine) {
    const shop = `<button class="btn sq" data-ui="sellmode" aria-label="Brechó: vender itens">${ic('coin')}</button>`;
    if (S.step === 'start') return dress + B('door', 'Abrir a porta', { k: 'explore' }, 'gold wide') + shop + emo;
    if (S.step === 'explored') return B('torch', 'Vasculhar a sala', { k: 'loot' }, 'gold wide') + shop + emo;
    if (S.step === 'end' || S.step === 'charity') return dress + B('check', 'Encerrar turno', { k: 'endTurn' }, 'gold wide') + shop + emo;
  }
  const idle = !tp.bot && !tp.auto && Date.now() + (ui.m.offset || 0) - S.since > 30000;
  return dress + wait(`Vez de ${tp.name}`) + (idle ? B('clock', 'Acordar', { k: 'nudge' }, 'sm') : '') + emo;
}
function meH(S, me) {
  const sel = ui.sel, lim = handLimit(me), c = S.combat;
  const tags = [...me.cls, ...me.race].map(x => `<button class="tagb" data-ui="card" data-w="tag" data-c="${x}" aria-label="${esc(C(x).n)}">${artH(x)}</button>`).join('');
  const cls = (x, base, canSel) => `${base} ${sel ? (sel.set.has(x) ? 'sel' : canSel ? '' : 'dim') : ''} ${fresh(ui.seen, x, 500) ? 'deal' : ''}`;
  const sellable = x => sel && sel.mode === 'sell' && !!C(x).gold;
  // brilho: o que vale a pena jogar agora
  const lit = x => {
    if (sel) return '';
    const d = C(x), can = cardActions(S, me.id, x).some(o => !o.off);
    if (c) return !can ? 'off' : ['shot', 'mod', 'primo', 'giratoria', 'amarelo'].includes(d.t) || (inCombat(S, me) && ['francesa', 'dado', 'ilusao'].includes(d.t)) ? 'can' : '';
    return can && (upgrade(me, x) || d.t === 'levelup' || (d.t === 'class' && !me.cls.length) || (d.t === 'race' && !me.race.length) || (d.t === 'monster' && C(x).lv < power(me))) ? 'can' : '';
  };
  const items = me.items.map(it => cardH(it.c, { w: 'item', cls: cls(it.c, 'sm' + (it.cheat ? ' cheat' : ''), sellable(it.c)) })).join('') || `<span class="none">Nada equipado. Os itens que brilham na mão são para vestir.</span>`;
  const hand = me.hand.map(x => cardH(x, { w: 'hand', cls: cls(x, lit(x), sel && (sel.mode === 'give' || sellable(x))) })).join('') || `<span class="none">Mão vazia.</span>`;
  for (const k of Object.keys(ui.seen)) if (!me.hand.includes(k) && !me.items.some(i => i.c === k)) delete ui.seen[k];
  return `<div class="mehead"><button class="meid ${cur(S) === me ? 'turn' : ''}" data-ui="player" data-p="${esc(me.id)}" aria-label="Minha ficha">${ava(me.av)}${lvB(me.lvl)}</button>
    <div class="mebody"><div class="mestat"><b class="nm">${esc(me.name)}</b><span class="st">${ic('sword')}<b>${power(me)}</b></span><span class="st ${me.hand.length > lim ? 'over' : ''}">${ic('cards')}<b>${me.hand.length}</b>/${lim}</span>${me.deb.length ? `<span class="st over">${ic('praga')}azar</span>` : ''}<span class="tags">${tags}</span></div>
    <div class="strip items">${items}</div></div></div><div class="strip hand">${hand}</div>`;
}

// ---------- folhas ----------
const R = (i, t, x) => `<div class="abil"><span class="ric">${ic(i)}</span><span><b>${t}</b> ${x}</span></div>`;
const RULES = `<div class="rules">
<p class="lead">Chegue primeiro ao nível 10. O último nível só vale matando monstro.</p>
<h3>Seu turno</h3>
${R('hanger', 'Arrume-se.', 'Vista itens, vire uma classe, jogue o que quiser. O que brilha na mão vale a pena.')}
${R('door', 'Abra a porta.', 'Monstro: briga. Praga: pega em você. O resto vai para a mão.')}
${R('torch', 'Sala vazia?', 'Lute com um monstro da sua mão ou vasculhe para ganhar uma carta.')}
${R('check', 'Encerre.', 'Mais de 5 cartas na mão? O excesso vai para quem está em último.')}
<h3>Briga</h3>
${R('sword', 'Some tudo.', 'Nível, itens e cartas contra a força do monstro. Empate perde. Ganhando, toque em Atacar.')}
${R('dagger', 'Traia.', 'Quando alguém ataca, abre uma contagem. Quem está de fora pode fortalecer o monstro e estragar tudo.')}
${R('help', 'Ajude.', 'Só cabe um ajudante. Combine antes quantos tesouros ele leva.')}
${R('run', 'Fuja.', 'Com 5 ou 6 no dado você escapa. Um 6 cravado ainda rende um tesouro. Falhou, sofre o castigo da carta.')}
${R('anger', 'Guarde rancor.', 'Quem te trai ou te roga praga fica anotado: +3 no monstro dessa pessoa quando você quiser cobrar.')}
<h3>O resto</h3>
${R('item', 'Vestir:', 'um na cabeça, um no corpo, um nos pés, duas mãos, acessórios à vontade e um item Grande.')}
${R('coin', 'Brechó:', 'no seu turno, venda itens. Cada 1000 moedas viram 1 nível.')}
${R('special', 'Eventos:', 'a cada duas rodadas a masmorra apronta uma que vale para todo mundo.')}</div>`;
function optsH(opts) {
  let h = '', g = null;
  for (const o of opts) {
    if (o.off) { h += `<div class="off">${esc(o.l)}</div>`; continue; }
    if ((o.g || null) !== g) { g = o.g || null; if (g) h += `<h3>${esc(g)}</h3>`; }
    h += `<button class="btn opt ${o.tone || ''}" data-j="${J(o.a)}">${esc(o.l)}</button>`;
  }
  return h;
}
const AWARDS = [
  ['tr', 'dagger', 'Traíra do Ano', n => pl(n, 'facada nas costas', 'facadas nas costas')],
  ['mt', 'monster', 'Dedetizador Oficial', n => pl(n, 'monstro derrubado', 'monstros derrubados')],
  ['fg', 'run', 'Pernas pra Que Te Quero', n => pl(n, 'fuga', 'fugas')],
  ['pr', 'praga', 'Ímã de Praga', n => pl(n, 'praga no lombo', 'pragas no lombo')],
  ['aj', 'help', 'Coração Mole', n => pl(n, 'ajuda', 'ajudas')],
  ['au', 'coin', 'Rei do Brechó', n => `${n} moedas em cacareco`],
  ['mo', 'skull', 'Freguês do Cemitério', n => pl(n, 'morte', 'mortes')],
];
function overH(S) {
  const w = P(S, S.winner), rank = [...S.players].sort((a, b) => (b === w) - (a === w) || b.lvl - a.lvl || power(b) - power(a));
  const aw = AWARDS.map(([k, i, t, f]) => { const p = [...S.players].sort((a, b) => b.st[k] - a.st[k])[0]; return p && p.st[k] > 0 ? `<li>${ava(p.av)}<span><b>${t}</b><small>${esc(p.name)}: ${f(p.st[k])}</small></span>${ic(i)}</li>` : ''; }).join('');
  return `<div class="champ"><div class="rays"></div>${ava(w ? w.av : 'vo')}<i>${ic('crown')}</i></div><h2 class="c">${esc(w ? w.name : '?')} venceu a masmorra!</h2><p class="c">${w && w.id === ui.pid ? 'Você traiu melhor que todo mundo. Parabéns?' : 'Guarde o rancor para a próxima partida.'}</p>
    <ol class="rank">${rank.map((p, i) => `<li><b>${i + 1}º</b>${ava(p.av)}<span>${esc(p.name)}</span><span class="n">Nível ${p.lvl}</span></li>`).join('')}</ol>
    ${aw ? `<h3>Troféus da vergonha</h3><ul class="awards">${aw}</ul>` : ''}
    ${S.host === ui.pid ? `<button class="btn gold" data-j="${J({ k: 'rematch' })}">Jogar de novo</button>` : '<p class="c">Aguardando o anfitrião chamar a revanche…</p>'}<button class="btn" data-ui="leaveok">Sair</button>`;
}
const ALB = [['monster', 'Monstros'], ['item', 'Itens'], ['shot', 'Uso único'], ['praga', 'Pragas'], ['class', 'Classes'], ['race', 'Raças'], ['mod', 'Modificadores'], ['levelup', 'Níveis'], ['special', 'Especiais']];
function albumH(k) {
  const list = Object.values(CARDS).filter(d => kind(d) === k);
  return `<h2>Álbum de cartas</h2><div class="chips">${ALB.map(([t, n]) => `<button class="${t === k ? 'on' : ''}" data-ui="albtab" data-t="${t}">${ic(t)}${n}</button>`).join('')}</div><div class="album">${list.map(d => cardH(d.id, { w: 'album' })).join('')}</div>`;
}
function sheetH(view) {
  const S = ui.S, me = S && P(S, ui.pid), s = ui.sheet;
  if (view === 'game' && !ui.fxBusy && S.prompt && me && S.prompt.pid === me.id) {
    const d = C(S.prompt.c), by = S.prompt.by && P(S, S.prompt.by);
    return { lock: 1, h: `<h2>${by ? `${esc(by.name)} te rogou uma praga!` : 'Uma praga te pegou!'}</h2>${cardH(S.prompt.c, { big: 1, ui: 'none' })}<button class="btn green" data-j="${J({ k: 'respond', use: true })}">Usar Banho de Sal Grosso</button><button class="btn" data-j="${J({ k: 'respond', use: false })}">Aceitar: ${esc(effText(d.fx))}</button>` };
  }
  if (view === 'game' && S.phase === 'over' && !ui.fxBusy) return { lock: 1, h: overH(S) };
  if (!s) return null;
  if (s.t === 'rules') return { h: `<h2>Como jogar</h2>${RULES}` };
  if (s.t === 'album') return { h: albumH(s.k) };
  if (s.t === 'link') return { h: `<h2>Convide os amigos</h2><p>Copie e mande para eles:</p><div class="linkbox">${esc(s.text)}</div>` };
  if (s.t === 'leave') return { h: `<h2>Sair da partida?</h2><p>${ui.m.mode === 'online' ? 'Um bot assume o seu lugar. Dá para voltar com o mesmo código.' : 'O treino será encerrado.'}</p><button class="btn red" data-ui="leaveok">Sair</button><button class="btn" data-ui="close">Ficar</button>` };
  if (s.t === 'card' && s.w === 'album') return { h: cardH(s.c, { big: 1, ui: 'none' }) + `<button class="btn" data-ui="album">Voltar ao álbum</button>` };
  if (!S || view !== 'game') return null;
  if (s.t === 'log') return { h: `<h2>Histórico</h2><div class="loglist">${S.log.map(l => `<div>${esc(plain(l))}</div>`).join('')}</div>` };
  if (s.t === 'emotes') return { h: `<h2>Provocar</h2><div class="emos">${EMOTES.map((e, i) => `<button class="${e.length <= 2 ? 'big' : ''}" data-j="${J({ k: 'emote', e: i })}">${e}</button>`).join('')}</div>` };
  if (s.t === 'event') { const e = EVENTS[S.ev]; return e ? { h: evCard(S.ev) } : null; }
  if (s.t === 'quick') {
    const q = quick(S, me, s.tone); if (!q.length) return null;
    const f = P(S, S.combat.f), T = totals(S), gap = T.hero - T.mon + (T.tie ? 1 : 0);
    return { h: `<h2>${s.tone === 'bad' ? `Trair ${esc(f.name)}` : 'Reforçar os heróis'}</h2><p>${T.hero} contra ${T.mon}. ${s.tone === 'bad' ? (T.win ? `Faltam ${pl(gap, 'ponto', 'pontos')} para estragar tudo.` : 'Já está perdendo. Chutar também vale.') : (T.win ? 'Já está ganhando, mas garantia nunca é demais.' : `Faltam ${pl(T.mon - T.hero + (T.tie ? 0 : 1), 'ponto', 'pontos')} para vencer.`)}</p>${q.map(o => `<button class="qopt ${s.tone}" data-j="${J(o.a)}"><span class="mini">${o.rv ? ic('anger') : artH(o.c)}</span><span class="q-t"><b>${esc(o.n)}</b><small>${esc(o.l)}</small></span>${o.b ? `<b class="q-b">${o.b}</b>` : ''}</button>`).join('')}` };
  }
  if (s.t === 'share') {
    const c = S.combat; if (!c || c.h) return null;
    const tr = treasureCount(S), k = s.mode === 'ask' ? 'askHelp' : 'offerHelp';
    return { h: `<h2>${s.mode === 'ask' ? 'Pedir ajuda' : 'Oferecer ajuda'}</h2><p>${s.mode === 'ask' ? 'Quantos tesouros você oferece para quem ajudar?' : 'Quantos tesouros você quer para ajudar?'} A briga vale ${pl(tr, 'tesouro', 'tesouros')}.</p><div class="shares">${Array.from({ length: tr + 1 }, (_, i) => `<button class="btn ${i === 1 ? 'gold' : ''}" data-j="${J({ k, share: i })}">${i}</button>`).join('')}</div>` };
  }
  if (s.t === 'player') {
    const p = P(S, s.p); if (!p) return null;
    const ab = [...p.cls, ...p.race].map(x => `<div class="abil"><span class="mini">${artH(x)}</span><span><b>${esc(C(x).n)}:</b> ${esc(C(x).x)}</span></div>`).join('') || '<div class="abil">Humano sem classe. Sem poderes, sem frescura.</div>';
    const deb = p.deb.map(d => `<div class="abil"><span class="ric">${ic('praga')}</span><span>Azar: ${sgn(d.b)} ${d.k === 'flee' ? 'para fugir' : 'em combate'} na próxima briga</span></div>`).join('');
    const gr = p.gr.map(id => P(S, id)).filter(Boolean).map(q => `<div class="abil"><span class="ric r">${ic('anger')}</span><span>Guarda rancor de <b>${esc(q.name)}</b></span></div>`).join('');
    return { h: `<div class="pcard">${ava(p.av)}<div><h2>${esc(p.name)}</h2><p>Nível ${p.lvl} · força ${power(p)} · ${pl(p.hand.length, 'carta', 'cartas')} na mão</p></div></div>${ab}${gr}${deb}<h3>Equipado</h3><div class="wrapc">${p.items.map(it => cardH(it.c, { cls: it.cheat ? 'cheat' : '' })).join('') || '<p>Nada. Um alvo fácil.</p>'}</div>` };
  }
  if (s.t === 'card') {
    const d = C(s.c); let h = cardH(s.c, { big: 1, ui: 'none' });
    if (s.w === 'hand' && me) {
      if (!me.hand.includes(s.c)) return null;
      h += optsH(cardActions(S, me.id, s.c)) || '<div class="off">Nada a fazer com esta carta agora.</div>';
    } else if (s.w === 'item' && me) {
      if (!me.items.some(i => i.c === s.c)) return null;
      h += `<button class="btn opt" data-j="${J({ k: 'unequip', c: s.c })}">Guardar na mão</button><div class="off">Para vender, use o Brechó (botão da moeda) no seu turno.</div>`;
    } else if (s.w === 'tag' && me) {
      if (!me.cls.includes(s.c) && !me.race.includes(s.c)) return null;
      h += `<button class="btn opt bad" data-j="${J({ k: 'drop', c: s.c })}">Abandonar ${esc(d.n)}</button>`;
    }
    return { h };
  }
  return null;
}
function renderSheet(view) {
  const el = $('#sheet'), r = sheetH(view);
  if (!r) { if (!el.hidden) { el.hidden = true; el._h = ''; el.innerHTML = ''; } if (!ui.fxBusy) ui.sheet = null; return; }
  const was = el.hidden;
  el.hidden = false; el.dataset.lock = r.lock ? '1' : '';
  const top = !was && el.firstElementChild ? el.firstElementChild.scrollTop : 0, k = ui.sheet ? ui.sheet.t + (ui.sheet.k || '') : 'lock', keep = el.dataset.k === k;
  put(el, `<div class="in ${keep && !was ? 'still' : ''}">${r.lock ? '' : '<button class="close" data-ui="close" aria-label="Fechar"></button>'}${r.h}</div>`);
  el.dataset.k = k; if (keep && top) el.firstElementChild.scrollTop = top;
}
const open = s => { ui.sheet = s; schedule(); };

// ---------- efeitos ----------
const fxl = () => $('#fxl');
function addFx(html, ms) { const d = document.createElement('div'); d.innerHTML = html; const n = d.firstElementChild; fxl().appendChild(n); if (ms) setTimeout(() => n.remove(), ms); return n; }
function toastH(h, cls = '', ms = 2600) { for (const o of fxl().querySelectorAll('.toast')) o.remove(); const n = addFx(`<div class="toast ${cls}">${h}</div>`, ms); n.style.animationDuration = ms + 'ms'; }
const toast = (t, cls = '', ms = 2600) => { toastH(esc(t), cls, ms); if (cls === 'err') sfx.play('no'); };
function banner(t, sub = '', cls = '', ms = 1500) { const n = addFx(`<div class="banner ${cls}"><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`, ms); n.style.animationDuration = ms + 'ms'; }
const vign = cls => addFx(`<div class="vign ${cls}"></div>`, 900);
function pElem(pid) { if (pid === ui.pid) return $('#me .meid'); return [...document.querySelectorAll('.opp')].find(e => e.dataset.p === pid) || null; }
const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
function floatAt(el, text, cls) {
  if (!el) return; const [x, y] = mid(el), down = y < innerHeight * 0.3;
  const n = addFx(`<div class="float ${cls} ${down ? 'fall' : ''}">${esc(text)}</div>`, 1500);
  n.style.left = Math.max(50, Math.min(innerWidth - 50, x)) + 'px'; n.style.top = (down ? y + 18 : y - 30) + 'px';
}
function bubble(pid, text) {
  const el = pElem(pid); if (!el) return; const r = el.getBoundingClientRect(), low = pid === ui.pid;
  const n = addFx(`<div class="bubble ${text.length <= 2 ? 'big' : ''} ${low ? 'low' : ''}">${esc(text)}</div>`, 2400);
  n.style.left = Math.min(innerWidth - 130, r.left + 12) + 'px'; n.style.top = (low ? r.top - 46 : r.bottom + 2) + 'px';
}
// Uma carta voa de um lugar para outro.
async function fly(html, from, to, ms = 420) {
  if (!from || !to || calm()) return;
  const n = addFx(`<div class="flyc">${html}</div>`), [x1, y1] = mid(from), [x2, y2] = mid(to);
  const t = (x, y, r, s) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${r}deg) scale(${s})`;
  try { await n.animate([{ transform: t(x1, y1, -30, 0.4) }, { transform: t((x1 + x2) / 2, Math.min(y1, y2) - 20, 160, 1.15), offset: 0.55 }, { transform: t(x2, y2, 350, 0.5) }], { duration: ms, easing: 'ease-in' }).finished; } catch (e) {}
  n.remove();
}
const evCard = id => { const e = EVENTS[id]; return `<div class="card big evc"><span class="c-top"><span class="c-type">${ic('special')}<em>Evento da rodada</em></span></span><span class="c-art"><svg viewBox="0 0 200 160">${EVART[id]}</svg></span><span class="c-name">${esc(e.n)}</span><span class="c-rule">${esc(e.x)}</span><span class="c-flav">${esc(e.f)}</span></div>`; };
const pop = (html, ms) => { const n = addFx(`<div class="pop">${html}</div>`, ms); n.style.animationDuration = ms + 'ms'; return n; };
// Espera um toque na tela ou o tempo acabar.
const tapOr = (el, ms) => new Promise(r => { const t = setTimeout(r, ms); el.addEventListener('pointerdown', () => { clearTimeout(t); r(); }, { once: true }); });

async function openDoor(cid, name, k) {
  const n = addFx(`<div class="doorfx"><div class="who">${esc(name)}</div>${doorH()}</div>`), g = n.querySelector('.gate');
  sfx.play('door'); await sleep(420 * k); g.classList.add('open'); await sleep(260 * k);
  const d = C(cid); sfx.play(d.t === 'monster' ? 'monster' : d.t === 'praga' ? 'curse' : 'card');
  pop(cardH(cid, { big: 1, ui: 'none' }), 1500 * k); await sleep(1250 * k);
  n.classList.add('bye'); setTimeout(() => n.remove(), 260);
}
async function chest(cards, title) {
  const n = addFx(`<div class="loot"><h2>${esc(title)}</h2><div class="cbox">${CHEST}</div><div class="lc">${cards.map(c => cardH(c, { ui: 'none' })).join('')}</div><p>Toque para guardar</p></div>`);
  await sleep(520); n.querySelector('.chest').classList.add('open'); sfx.play('chest'); await sleep(260);
  for (const c of n.querySelectorAll('.lc .card')) { c.classList.add('out'); sfx.play('coin'); await sleep(190); }
  n.classList.add('done'); await tapOr(n, 1500 + cards.length * 420); n.remove(); sfx.play('card');
}
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
async function dice(f, p, fast) {
  const mine = f.pid === ui.pid, flee = f.b !== undefined, need = 5 - (f.b || 0);
  const n = addFx(`<div class="dwrap ${mine ? 'tap' : ''}"><div class="dice"><div class="dh">${ava(p ? p.av : 'vo')}<span><b>${esc(p ? p.name : '')}</b>${esc(f.why || '')}</span></div><div class="die"></div><div class="res">${mine ? 'Toque para rolar!' : flee ? (need <= 1 ? 'Já está no papo' : `Precisa de ${need} ou mais`) : '…'}</div></div></div>`);
  const die = n.querySelector('.die'), res = n.querySelector('.res');
  die.innerHTML = '<i></i>'.repeat(9);
  const show = v => [...die.children].forEach((c, i) => c.classList.toggle('on', PIPS[v].includes(i)));
  show(1 + Math.floor(Math.random() * 6));
  if (mine && !fast) { if (flee && need > 1) n.querySelector('.dh > span:last-child').insertAdjacentHTML('beforeend', `<em>Precisa de ${need} ou mais</em>`); await tapOr(n, 2600); }
  res.textContent = '…'; die.classList.add('roll'); sfx.play('dice');
  for (let i = 0; i < (fast ? 2 : mine ? 6 : 4); i++) { show(1 + Math.floor(Math.random() * 6)); await sleep(95); }
  show(f.r); die.classList.remove('roll'); die.classList.add(f.ok ? 'ok' : 'no');
  res.textContent = `${f.r}${f.b ? ' ' + sgn(f.b) : ''}: ${f.ok ? (flee && f.r === 6 ? 'fuga épica!' : 'deu bom!') : 'deu ruim!'}`; res.classList.add(f.ok ? 'ok' : 'no'); sfx.play(f.ok ? 'ok' : 'no');
  await sleep(fast ? 350 : mine ? 1000 : 700); n.remove();
}
let conf = null;
function confetti(n) {
  if (calm()) return;
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#ffc940', '#ff4d6d', '#57d98a', '#b58cff', '#f7ecd2'];
  const ps = Array.from({ length: n }, () => ({ x: cv.width / 2 + (Math.random() - .5) * 80, y: cv.height * .42, vx: (Math.random() - .5) * 14, vy: -Math.random() * 15 - 4, s: 5 + Math.random() * 6, c: cols[Math.floor(Math.random() * 5)], r: Math.random() * 6 }));
  cancelAnimationFrame(conf); let t = 0;
  const step = () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.vy += .42; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += .2; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); ctx.restore(); }
    if (++t < 130) conf = requestAnimationFrame(step); else ctx.clearRect(0, 0, cv.width, cv.height);
  };
  step();
}
const kick = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

function pumpFx() {
  const S = ui.S; if (!S || !ses || !ses.mode) return;
  const key = ses.mode + ':' + S.code + ':' + (S.epoch || '');
  if (ui.fxKey !== key) { ui.fxKey = key; ui.seenFx = S.fxn; return; }
  let add = false;
  for (const f of S.fx) if (f.i > ui.seenFx) {
    if (f.k === 'emote') { bubble(f.pid, EMOTES[f.e] || ''); sfx.play('emote'); }
    else if (f.k === 'err') { if (f.pid === ui.pid) toast(f.m, 'err'); }
    else { ui.fxQ.push({ ...f, at: Date.now() }); add = true; }
  }
  ui.seenFx = Math.max(ui.seenFx, S.fxn);
  if (add) runFx();
}
// Enquanto uma cena toca, a mesa fica parada (senão o resultado aparece antes da animação).
async function runFx() {
  if (ui.fxBusy) return; ui.fxBusy = true; ui.hold = true; $('#game').classList.add('hold');
  while (ui.fxQ.length) { 
    const f = ui.fxQ.shift(), late = Date.now() - f.at, own = !ses || ses.mode !== 'online' || f.pid === ui.pid || f.to === ui.pid || (f.k === 'win' && f.h === ui.pid);
    // Quem assiste não pode ficar para trás: atrasou um pouco, acelera; atrasou muito, pula a cena.
    if (document.hidden || (!own && late > 2200 && f.k !== 'over')) { if (f.k === 'reveal') ui.opened = f.c; continue; }
    try { await playFx(f, ui.fxQ.length > 6 || (!own && late > 700)); } catch (e) {}
  }
  ui.fxBusy = false; ui.hold = false; $('#game').classList.remove('hold'); schedule();
}
const flush = () => { if (ui.S && ui.view === 'game' && ui.S.phase !== 'lobby') renderGame(); };
async function playFx(f, fast) {
  const S = ui.S; if (!S) return;
  const me = ui.pid, pp = id => P(S, id), nm = id => (pp(id) || {}).name || 'Alguém', mine = f.pid === me, solo = ses && ses.mode === 'local', k = mine ? 1 : solo ? 0.8 : 0.55;
  const q = ms => mine || solo ? ms : Math.round(ms * 0.6);   // online, a cena dos outros é mais curta
  switch (f.k) {
    case 'reveal': ui.opened = f.c; if (fast) return; return openDoor(f.c, mine ? 'Você abriu a porta' : `${nm(f.pid)} abriu a porta`, k);
    case 'fight': {
      const seen = ui.opened === f.c && !f.add; ui.opened = null;
      if (!seen) { sfx.play('monster'); pop(cardH(f.c, { big: 1, ui: 'none' }), fast ? 700 : q(1300)); if (f.add) toast(`${nm(f.pid)} chamou reforço para o monstro!`); await sleep(fast ? 400 : q(1100)); }
      flush(); vign('red'); kick($('.arena'), 'shake'); return sleep(fast ? 60 : q(350));
    }
    case 'curse': {
      const seen = ui.opened === f.c && !f.by; ui.opened = null;
      if (!seen) { sfx.play('curse'); pop(cardH(f.c, { big: 1, ui: 'none' }) + `<div class="poptx">${esc(nm(f.by))} rogou em ${f.pid === me ? 'você' : esc(nm(f.pid))}</div>`, fast ? 800 : f.by === me ? 1700 : q(1700)); await sleep(fast ? 600 : f.by === me ? 1450 : q(1450)); }
      vign('hex'); kick(pElem(f.pid), 'shake'); return sleep(200);
    }
    case 'dice': return dice(f, pp(f.pid), fast);
    case 'shot': {
      const to = $(f.side === 'h' ? '.side.h .hero' : '.side.m .mons'), foe = f.side !== 'h' && f.b > 0;
      sfx.play('card'); await fly(f.c ? cardH(f.c, { ui: 'none' }) : `<span class="orb">${ic('anger')}</span>`, pElem(f.pid), to, fast ? 200 : q(430));
      sfx.play(foe ? 'hit' : 'boost'); kick($('.arena'), 'shake'); floatAt(to, sgn(f.b), f.side === 'h' || f.b < 0 ? 'up' : 'down'); flush(); return sleep(fast ? 60 : q(380));
    }
    case 'revenge': sfx.play('betray'); banner('Rancor cobrado!', `${nm(f.pid)} não esqueceu o que ${nm(f.to)} fez`, 'bad', 1300); return sleep(fast ? 300 : 950);
    case 'grudge': if (mine) toastH(`${ic('anger')} Rancor de ${esc(nm(f.to))}: +3 contra ele quando quiser`, 'err', 3000); else if (f.to === me) toastH(`${ic('anger')} ${esc(nm(f.pid))} guardou rancor de você`, 'err', 3000); return;
    case 'closing': sfx.play('hit'); flush(); if (!mine) toast(`${nm(f.pid)} está atacando! Vai deixar?`); return;
    case 'interrupt': sfx.play('betray'); flush(); banner('Trairagem!', 'O ataque foi interrompido', 'bad', 1200); return sleep(fast ? 200 : 700);
    case 'ask': flush(); if (!mine) { sfx.play('turn'); toast(`${nm(f.pid)} pede ajuda por ${pl(f.share, 'tesouro', 'tesouros')}`); } return;
    case 'offer': flush(); if (S.combat && S.combat.f === me) { sfx.play('turn'); toast(`${nm(f.pid)} oferece ajuda por ${pl(f.share, 'tesouro', 'tesouros')}`); } return;
    case 'helper': sfx.play('boost'); flush(); toast(`${nm(f.pid)} entrou na briga`); return sleep(200);
    case 'win': {
      const a = $('.arena'); if (a && !fast) { a.classList.add('ko'); await sleep(q(260)); sfx.play('hit'); await sleep(q(420)); }
      sfx.play('win'); vign('gold');
      const got = mine ? f.cs : f.h === me ? f.hs : null;
      if (got && got.length && !fast) { confetti(60); flush(); return chest(got, mine ? 'Vitória! Olha o que caiu' : 'A sua parte do butim'); }
      banner('Vitória!', `${nm(f.pid)}${f.h ? ' e ' + nm(f.h) : ''} levou ${pl(f.cs.length + f.hs.length, 'tesouro', 'tesouros')}`, '', 1300); return sleep(fast ? 150 : q(950));
    }
    case 'lvl': renderTrack(S); sfx.play(f.d > 0 ? 'level' : 'down'); floatAt(pElem(f.pid), `${sgn(f.d)} ${Math.abs(f.d) === 1 ? 'nível' : 'níveis'}`, f.d > 0 ? 'up' : 'down'); if (mine && f.d > 0) confetti(45); if (mine && f.d < 0) vign('red'); return sleep(fast ? 60 : q(500));
    case 'die': sfx.play('die'); vign('red'); banner('Morreu!', `${mine ? 'Você perdeu' : nm(f.pid) + ' perdeu'} tudo. Os amigos fizeram a limpa.`, 'bad', 1800); return sleep(1500);
    case 'over': sfx.play('over'); confetti(220); banner('Fim de jogo!', `${nm(f.pid)} chegou ao nível ${WIN}`, '', 2000); return sleep(1700);
    case 'event': sfx.play('event'); { const n = pop(evCard(f.id), 2300); await tapOr(n, fast ? 700 : 1900); n.remove(); } flush(); return;
    case 'turn': flush(); if (mine) { sfx.play('turn'); banner('Sua vez!', '', '', 1100); return sleep(650); } return;
    case 'draw': {
      if (!mine || !f.cs || !f.cs.length) return;
      if (f.epic) banner('Fuga épica!', 'E ainda catou um tesouro no caminho', '', 1300);
      const n = addFx(`<div class="gain">${f.cs.map(c => cardH(c, { ui: 'none' })).join('')}</div>`, 1150); sfx.play('card'); await sleep(fast ? 300 : 900); void n; return;
    }
    case 'equip': if (mine) sfx.play('card'); return;
    case 'become': toastH(`<span class="mini">${artH(f.c)}</span>${esc(mine ? 'Você virou' : nm(f.pid) + ' virou')} ${esc(C(f.c).n)}`); sfx.play('boost'); return sleep(fast ? 0 : 250);
    case 'sold': sfx.play('coin'); floatAt(pElem(f.pid), `${f.g} moedas`, 'gold'); return sleep(fast ? 0 : 450);
    case 'lose': kick(mine ? $('#me') : pElem(f.pid), 'shake'); if (mine) { sfx.play('no'); vign('red'); if (f.cs) toast(`Você perdeu ${f.cs.map(x => C(x).n).join(', ')}`, 'err', 3000); } return sleep(fast ? 0 : 250);
    case 'gift': sfx.play('card'); await fly(cardH(f.c, { ui: 'none' }), pElem(f.pid), pElem(f.to), q(600)); if (f.to === me) toast(`Você ganhou ${C(f.c).n}`); else if (mine) toast(`Você perdeu ${C(f.c).n}`, 'err'); return;
    case 'swap': sfx.play('poof'); if (mine || f.to === me) { toast('Sua mão foi trocada!'); vign('hex'); } return sleep(200);
    case 'sal': sfx.play('ok'); toast(`${nm(f.pid)} cancelou a praga`); return sleep(200);
    case 'poof': sfx.play('poof'); vign('gold'); flush(); return sleep(200);
  }
}

// ---------- eventos ----------
function copy(text, ok) {
  const fail = () => open({ t: 'link', text });
  try { navigator.clipboard.writeText(text).then(() => toast(ok), fail); } catch (e) { fail(); }
}
const UI = {
  av(t) { ui.av = t.dataset.a; store.set('mt-av', ui.av); renderHome(); },
  create: createRoom,
  local() { startLocal(); },
  rules() { open({ t: 'rules' }); },
  album() { open({ t: 'album', k: ui.alb || 'monster' }); },
  albtab(t) { ui.alb = t.dataset.t; open({ t: 'album', k: ui.alb }); },
  sound() { sfx.toggle(); schedule(); },
  log() { open({ t: 'log' }); },
  event() { open({ t: 'event' }); },
  emotes() { open({ t: 'emotes' }); },
  askhelp() { open({ t: 'share', mode: 'ask' }); },
  offerhelp() { open({ t: 'share', mode: 'offer' }); },
  betray() { open({ t: 'quick', tone: 'bad' }); },
  boost() { open({ t: 'quick', tone: 'good' }); },
  leave() { open({ t: 'leave' }); },
  leaveok() { send({ k: 'leave' }); const s = ses; setTimeout(() => { if (ses === s) goHome(); }, s && s.mode === 'online' && !s.isProc ? 700 : 0); ui.sheet = null; schedule(); },
  close() { ui.sheet = null; schedule(); },
  copylink() { copy(platform.link((ui.m.code || '').toLowerCase()), 'Link da sala copiado'); },
  copycode() { copy((ui.m.code || '').toUpperCase(), 'Código copiado'); },
  sellmode() { ui.sel = ui.sel ? null : { mode: 'sell', set: new Set() }; schedule(); },
  selcancel() { ui.sel = null; schedule(); },
  selok() { if (!ui.sel) return; send({ k: ui.sel.mode === 'give' ? 'give' : 'sell', cs: [...ui.sel.set] }); ui.sel = null; schedule(); },
  player(t) { open({ t: 'player', p: t.dataset.p }); },
  card(t) {
    const c = t.dataset.c, w = t.dataset.w, sel = ui.sel;
    if (sel && (w === 'hand' || w === 'item')) {
      const ok = sel.mode === 'give' ? w === 'hand' : !!C(c).gold;
      if (!ok) return toast(sel.mode === 'give' ? 'Escolha cartas da mão' : 'Essa carta não tem valor no Brechó', 'err');
      sel.set.has(c) ? sel.set.delete(c) : sel.set.add(c); schedule(); return;
    }
    open({ t: 'card', c, w });
  },
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-j],[data-ui]');
  if (!t) { if (e.target.id === 'sheet' && !e.target.dataset.lock) UI.close(); return; }
  sfx.play(t.classList.contains('card') ? 'card' : 'click');
  if (t.dataset.j) {
    const now = Date.now(), dup = ui.sent && ui.sent.j === t.dataset.j && now - ui.sent.t < 900 && !/emote|addBot/.test(t.dataset.j);
    if (dup) return;                                   // toque repetido enquanto a jogada viaja
    ui.sent = { j: t.dataset.j, t: now };
    if (ses && ses.mode === 'online' && !ses.isProc) { t.classList.add('sent'); setTimeout(() => t.classList.remove('sent'), 2500); }
    send(JSON.parse(t.dataset.j)); if (t.closest('#sheet')) ui.sheet = null; schedule(); return; }
  const h = UI[t.dataset.ui]; if (h) h(t, e);
});
// Tela apagada ou outro app na frente: outro celular da sala assume a partida sem esperar.
document.addEventListener('visibilitychange', () => { if (!ses) return; document.hidden ? ses.rest() : ses.wake(); });
addEventListener('pagehide', () => { if (ses) ses.rest(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.sheet) UI.close(); });
$('#who').addEventListener('submit', e => { e.preventDefault(); $('#name').blur(); });
$('#joinf').addEventListener('submit', e => { e.preventDefault(); joinRoom($('#code').value); });
$('#name').addEventListener('input', e => { ui.name = e.target.value.trim(); });
addEventListener('hashchange', () => {
  const h = cleanCode((location.hash.match(/^#sala-([a-z0-9]{4,8})$/i) || [])[1] || '');
  if (h && (!ses || !ses.mode)) { $('#code').value = h.toUpperCase(); if (store.get('mt-name') && platform.online) joinRoom(h); }
});
setInterval(() => {
  const S = ui.S, c = S && S.combat, ring = $('#ring');
  if (ring && c && c.until) {
    const left = Math.max(0, c.until - (Date.now() + (ui.m.offset || 0))), s = Math.ceil(left / 1000);
    ring.style.setProperty('--p', Math.min(100, left / 100) + '%'); ring.firstElementChild.textContent = s;
    if (s !== ui.tick && s > 0 && s <= 5) sfx.play('tick'); ui.tick = s;
  }
}, 200);
setInterval(() => { if (ses && ses.mode) schedule(); else if (!document.hidden && ui.view === 'home' && !ui.sheet) { rollFan(); renderHome(); } }, 4000);

// ---------- início ----------
function loadArt() {
  fetch(new URL('art.json', import.meta.url)).then(r => r.ok ? r.json() : {}).then(j => { if (j && typeof j === 'object') { ART = j; schedule(); } }).catch(() => {});
}
async function initNet() {
  await platform.init();
  if (ses && ses.mode) return;
  if (platform.pid) ui.pid = platform.pid;
  renderHome();
  if (platform.online && ui.pending && store.get('mt-name')) joinRoom(ui.pending);
}
function start(hot) {
  hot = hot || {};
  ui.name = hot.name || store.get('mt-name') || '';
  ui.av = AVATARS.includes(hot.av || store.get('mt-av')) ? (hot.av || store.get('mt-av')) : AVATARS[Math.floor(Math.random() * AVATARS.length)];
  const pk = 'mt-pid' + (new URLSearchParams(location.search).get('p') || '').replace(/[^a-z0-9]/gi, '').slice(0, 8);
  ui.pid = store.get(pk) || ('u' + Math.random().toString(36).slice(2, 12)); store.set(pk, ui.pid);
  $('#name').value = Object.values(AVN).includes(ui.name) ? '' : ui.name;
  ui.pending = hot.code || cleanCode((location.hash.match(/^#sala-([a-z0-9]{4,8})$/i) || [])[1] || '') || null;
  if (ui.pending) $('#code').value = ui.pending.toUpperCase();
  render(); loadArt();
  if (hot.local && hot.local.players) startLocal(hot.local);
  initNet();
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ name: ui.name, av: ui.av, code: ses && ses.mode === 'online' ? ses.code : null, local: ses && ses.mode === 'local' ? ses.S : null }));
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
