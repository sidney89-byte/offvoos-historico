// Masmorra da Trairagem — interface (telas, cartas, folhas e efeitos).
import { C, TYPE, SLOT, ruleText, flavor, effText, UNIQUE } from './cards.js';
import { P, cur, totals, treasureCount, power, handLimit, has, cardActions, goldOf, EMOTES, AVATARS, WIN, MAXP } from './engine.js';
import { Session, cleanCode } from './net.js';
import { platform } from './platform.js';


const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const J = o => esc(JSON.stringify(o));
const sgn = n => (n > 0 ? '+' + n : '' + n);
const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};

const ui = {
  name: '', av: AVATARS[0], pid: null, S: null, m: {}, sheet: null, sel: null,
  seenFx: 0, fxKey: null, fxQ: [], fxBusy: false, seen: {}, flip: {}, bump: {},
  pending: null, overSeen: null, joinAt: 0,
};
let ses = null, raf = 0;

// ---------- cartas ----------
// Ilustrações: um desenho vetorial por carta, carregado de art.json (o emoji é só reserva).
let ART = {};
const artH = cid => { const d = C(cid), a = ART[d.id]; return a ? `<svg viewBox="0 0 200 160" aria-hidden="true">${a}</svg>` : d.e; };
const kind = d => (TYPE[d.t] ? d.t : 'special');
function cardH(cid, o = {}) {
  const d = C(cid);
  const badge = d.t === 'monster' ? 'Nv ' + d.lv : (d.t === 'item' || d.t === 'shot') ? '+' + d.b : d.t === 'mod' ? sgn(d.b) : d.t === 'levelup' ? '+1 Nv' : '';
  const type = d.t === 'item' ? SLOT[d.slot] + (d.hands === 2 ? ' · 2 mãos' : '') + (d.big ? ' · Grande' : '') : (TYPE[d.t] || 'Especial');
  let foot = '';
  if (o.big) {
    if (d.t === 'monster') foot = `${pl(d.tr, 'tesouro', 'tesouros')} · +${pl(d.up, 'nível', 'níveis')}`;
    else if (d.gold) foot = `Vale ${d.gold} moedas no Brechó`;
    const r = ruleText(d), f = flavor(d);
    foot = `${r ? `<span class="c-rule">${esc(r)}</span>` : ''}${f ? `<span class="c-flav">${esc(f)}</span>` : ''}${foot ? `<span class="c-foot">${foot}</span>` : ''}`;
  }
  const tag = o.ui === 'none' ? 'div' : 'button';
  return `<${tag} class="card t-${kind(d)} ${o.big ? 'big' : ''} ${o.cls || ''}"${o.ui === 'none' ? '' : ` data-ui="card" data-w="${o.w || 'view'}" data-c="${cid}" aria-label="${esc(d.n)}"`}><span class="c-top"><span class="c-type">${type}</span>${badge ? `<b class="c-badge">${badge}</b>` : ''}</span><span class="c-art">${artH(cid)}</span><span class="c-name">${esc(d.n)}</span>${foot}</${tag}>`;
}
// classe de animação que dura só alguns ms (para não reiniciar a cada redesenho)
function fresh(map, key, ms) { const now = Date.now(); if (!map[key]) map[key] = now; return now - map[key] < ms; }

// ---------- sessão ----------
function onState(S, m) { ui.S = S; ui.m = m; schedule(); }
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }
function newSession(net) {
  if (ses) ses.stop();
  ui.S = null; ui.m = {}; ui.sheet = null; ui.sel = null; ui.fxKey = null; ui.fxQ = []; ui.seen = {}; ui.overSeen = null;
  ses = new Session({ db: net ? net.db : null, room: net ? net.room : null, pid: ui.pid, onState });
}
const send = a => ses && ses.send(a);
function setHash(code) { try { const h = code ? 'sala-' + code : ''; if (location.hash.replace('#', '') !== h) location.hash = h; } catch (e) {} }
function needName() {
  const n = $('#name').value.trim();
  if (!n) { toast('Escolha um nome primeiro', 'err'); $('#name').focus(); return null; }
  ui.name = n; store.set('mt-name', n); store.set('mt-av', ui.av); return n;
}
async function createRoom() {
  if (!needName()) return;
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
  if (!needName()) { ui.pending = code; $('#code').value = code.toUpperCase(); return; }
  if (!platform.online) return toast('O multiplayer não está disponível aqui', 'err');
  let net;
  try { net = await platform.net(code); } catch (e) { return toast(platform.connFail, 'err', 4500); }
  newSession(net); ui.joinAt = Date.now(); ui.pending = null;
  ses.join(code, { name: ui.name, av: ui.av }); setHash(code); schedule();
}
function startLocal(state) {
  if (!state && !needName()) return;
  newSession(null); ses.startLocal({ name: ui.name, av: ui.av, bots: 3, state }); schedule();
}
function goHome() { if (ses) ses.stop(); ui.S = null; ui.m = {}; ui.sheet = null; ui.sel = null; setHash(''); schedule(); }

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
  const view = !ses || !ses.mode ? 'home' : (!S || S.phase === 'lobby') ? 'lobby' : 'game';
  for (const v of ['home', 'lobby', 'game']) $('#' + v).classList.toggle('on', v === view);
  renderBar(view);
  if (view === 'home') renderHome();
  if (view === 'lobby') renderLobby();
  if (view === 'game') renderGame();
  renderSheet(view);
  pumpFx();
}
function renderBar(view) {
  const m = ui.m;
  let h;
  const shr = $('#shr'); if (shr) shr.hidden = view === 'game';
  if (view === 'home') h = `<button class="ghost" data-ui="rules">Como jogar</button><span class="grow"></span>`;
  else {
    const chip = m.mode === 'online' ? `<button class="codechip" data-ui="copylink" aria-label="Copiar link da sala"><small>SALA</small>${esc((m.code || '').toUpperCase())}</button>` : `<b class="brand">Treino</b>`;
    h = `${chip}<span class="grow"></span>${view === 'game' ? '<button class="ghost" data-ui="log" aria-label="Histórico">📜</button><button class="ghost" data-ui="rules" aria-label="Como jogar">❓</button>' : ''}<button class="ghost" data-ui="leave">Sair</button>`;
  }
  put($('#barin'), h);
}
function renderHome() {
  put($('#avs'), AVATARS.map(a => `<button type="button" role="radio" aria-checked="${a === ui.av}" data-ui="av" data-a="${a}">${a}</button>`).join(''));
  const db = platform.online, msg = $('#netmsg');
  msg.textContent = !platform.ready ? 'Conectando ao multiplayer…' : db ? platform.hintOn : platform.hintOff;
  msg.classList.toggle('warn', platform.ready && !db);
  $('#b-create').disabled = !db;
  $('#joinf').querySelector('button').disabled = !db;
  $('#ncards').textContent = UNIQUE;
  put($('#fan'), ['m_boleto', 'i_chinelo', 'p_mauolhado'].map((c, i) => cardH(c, { ui: 'none', cls: 'f' + (i + 1) })).join(''));
}
function renderLobby() {
  const S = ui.S, m = ui.m, el = $('#lobby');
  if (!S) { put(el, `<div class="roomcode"><span>Procurando a sala</span><b>${esc((m.code || '').toUpperCase())}</b><span>${m.slow ? 'Está demorando. Confira a internet; continuo tentando.' : 'Só um instante…'}</span></div>`); return; }
  const me = P(S, ui.pid), host = S.host === ui.pid, online = m.mode === 'online';
  const rows = S.players.map(p => `<li><span class="av">${p.av}</span>${esc(p.name)}${p.id === S.host ? ' 👑' : ''}${p.id === ui.pid ? ' (você)' : ''}${host && p.id !== ui.pid ? `<button class="kick" data-j="${J({ k: 'kick', pid: p.id })}">tirar</button>` : `<span class="x">${p.bot ? 'bot' : ''}</span>`}</li>`).join('');
  const empty = S.players.length < MAXP ? `<li class="empty">${online ? 'Esperando amigos entrarem…' : 'Lugar vago'}</li>` : '';
  let warn = '';
  if (online && !me) {
    const late = Date.now() - ui.joinAt > 9000;
    warn = late && m.canWrite === false && !m.online.length
      ? `<p class="hint warn">${esc(platform.noPlay)}</p>`
      : `<p class="hint">Entrando na sala…</p>`;
  }
  put(el, `
    <div class="roomcode">${online ? `<span>Código da sala</span><b>${esc(S.code.toUpperCase())}</b>` : `<b style="font-size:44px;letter-spacing:2px">Treino</b><span>Você contra os bots</span>`}</div>
    ${online ? `<div class="row"><button class="btn gold sm" data-ui="copylink">Copiar link</button><button class="btn sm" data-ui="copycode">Copiar código</button></div>
    <p class="hint">${esc(platform.lobbyHint)}</p>` : ''}
    ${warn}
    <div class="panel"><ul class="plist">${rows}${empty}</ul>
    ${host ? `<div class="row"><button class="btn sm" data-j="${J({ k: 'addBot' })}" ${S.players.length >= MAXP ? 'disabled' : ''}>+ Bot</button><button class="btn gold" data-j="${J({ k: 'start' })}" ${S.players.length < 2 ? 'disabled' : ''}>Começar partida</button></div>` : me ? `<p class="hint">Aguardando ${esc((P(S, S.host) || {}).name || 'o anfitrião')} começar a partida…</p>` : ''}
    </div><button class="btn line sm" data-ui="rules">Como jogar</button>`);
}

function renderGame() {
  const S = ui.S, m = ui.m, me = P(S, ui.pid), c = S.combat, tp = cur(S);
  // seleção: doar (caridade) abre sozinha
  const mine = me && tp === me;
  if (mine && S.step === 'charity' && me.hand.length > handLimit(me)) { if (!ui.sel || ui.sel.mode !== 'give') ui.sel = { mode: 'give', set: new Set() }; }
  else if (ui.sel && ui.sel.mode === 'give') ui.sel = null;
  if (ui.sel && ui.sel.mode === 'sell' && (!mine || c)) ui.sel = null;
  if (ui.sel && me) for (const x of [...ui.sel.set]) if (!me.hand.includes(x) && !me.items.some(i => i.c === x)) ui.sel.set.delete(x);

  const dots = m.mode === 'online' && m.online && m.online.length;
  put($('#opps'), S.players.filter(p => p !== me).map(p => {
    const fight = c && (c.f === p.id || c.h === p.id), tags = [...p.cls, ...p.race].map(x => C(x).e).join('');
    return `<button class="opp ${tp === p ? 'turn' : ''} ${fight ? 'fight' : ''}" data-ui="player" data-p="${esc(p.id)}"><span class="o-av">${p.av}${dots && !p.bot ? `<i class="dot ${m.online.includes(p.id) ? 'on' : ''}"></i>` : ''}</span><span class="o-name">${esc(p.name)}</span><span class="o-stats"><b>Nv ${p.lvl}</b> ⚔️${power(p)} 🃏${p.hand.length} ${tags}</span><span class="lvbar"><i style="width:${p.lvl * 10}%"></i></span></button>`;
  }).join(''));

  put($('#stage'), c ? arenaH(S, me) : tableH(S, me, mine));
  const last = S.log[S.log.length - 1] || '';
  put($('#ticker'), `<span>${esc(m.mode === 'online' && platform.down() ? 'Sem conexão. Tentando reconectar…' : m.waiting ? 'Sem resposta de quem está cuidando da sala. O jogo volta quando essa pessoa reabrir o jogo.' : last)}</span>`);
  put($('#cta'), ctaH(S, me, mine));
  put($('#me'), me ? meH(S, me) : `<div class="spec">Você está assistindo.${S.players.some(p => p.bot) ? `<button class="btn sm" data-j="${J({ k: 'takeSeat', name: ui.name, av: ui.av })}">Entrar no lugar de um bot</button>` : ''}</div>`);
}

function tableH(S, me, mine) {
  const tp = cur(S);
  let spot;
  if (S.shown) spot = cardH(S.shown.c, { cls: fresh(ui.flip, S.shown.c + S.round, 700) ? 'flip' : '' });
  else {
    const t = mine
      ? { start: ['Sua vez!', 'Arrume seus itens e abra a porta.'], explored: ['Sala vazia', 'Cace encrenca ou vasculhe.'], end: ['Quase lá', 'Equipe, venda ou encerre o turno.'], charity: ['Mão cheia', 'Doe o excesso.'] }[S.step]
      : [`Vez de ${tp.name}`, { start: 'Vai abrir a porta…', explored: 'Decidindo o que fazer…', end: 'Arrumando a mochila…', charity: 'Doando cartas…' }[S.step]];
    spot = `<div class="msg">${esc(t ? t[0] : '')}<small>${esc(t ? t[1] || '' : '')}</small></div>`;
  }
  return `<div class="table"><div class="pile door"><span>🚪</span>Masmorra<i>${S.door.length}</i></div><div class="spot">${spot}</div><div class="pile loot"><span>💰</span>Butim<i>${S.loot.length}</i></div></div>`;
}
function arenaH(S, me) {
  const c = S.combat, T = totals(S), f = P(S, c.f), h = c.h && P(S, c.h);
  const tr = treasureCount(S), ups = c.ms.reduce((s, m) => s + C(m.c).up, 0), closing = c.stage === 'closing';
  const parts = T.hp.map(([l, v]) => `${esc(l)} ${sgn(v)}`).join(' · ');
  const key = T.hero + ':' + T.mon, bump = ui.bump.k !== key ? (ui.bump = { k: key, t: Date.now() }, true) : Date.now() - ui.bump.t < 400;
  const mons = c.ms.map(m => {
    const mods = [...m.mods.map(x => sgn(C(x).b)), ...(m.b ? [sgn(m.b)] : [])];
    return `<span class="mon">${cardH(m.c, { cls: 'sm' })}${mods.length ? `<span class="mods">${mods.map(x => `<b>${x}</b>`).join('')}</span>` : ''}</span>`;
  }).join('');
  let help = '';
  if (!c.h && c.ask) help += `<div class="helpbox">🆘 ${esc(f.name)} oferece ${pl(c.ask.share, 'tesouro', 'tesouros')} por ajuda${me && me.id !== c.f ? `<button class="btn green sm" data-j="${J({ k: 'acceptHelp' })}">Ajudar</button>` : ''}</div>`;
  if (!c.h) for (const id of Object.keys(c.offers)) { const q = P(S, id); if (q) help += `<div class="helpbox">🤝 ${esc(q.name)} (força ${power(q)}) ajuda por ${pl(c.offers[id], 'tesouro', 'tesouros')}${me && me.id === c.f ? `<button class="btn green sm" data-j="${J({ k: 'takeOffer', pid: id })}">Aceitar</button>` : ''}</div>`; }
  const bad = [...new Set(c.ms.map(m => effText(C(m.c).bad)))].join('; ');
  return `<div class="arena ${T.win ? 'win' : 'lose'} ${closing ? 'closing' : ''}">
    <div class="side h"><div class="who">${f.av} ${esc(f.name)}${h ? `<small>+ ${h.av} ${esc(h.name)} (leva ${c.share})</small>` : ''}</div><div class="total ${bump ? 'bump' : ''}">${T.hero}</div><div class="parts">${parts}</div></div>
    <div class="vs">${closing ? `<div class="ring" id="ring"><span>!</span></div>` : 'VS'}</div>
    <div class="side m"><div class="mons">${mons}</div><div class="total ${bump ? 'bump' : ''}">${T.mon}</div><div class="parts">${c.ms.map(m => esc(C(m.c).n)).join(' + ')}</div></div>
  </div>
  <div class="cinfo">${closing ? '<b>Atacando! Última chance de trair.</b> ' : ''}Prêmio: <b>${pl(tr, 'tesouro', 'tesouros')}</b> e <b>+${pl(ups, 'nível', 'níveis')}</b>${T.tie ? ' · empate vence' : ''}<br>Se fugir e falhar: ${esc(bad)}</div>${help}`;
}
function ctaH(S, me, mine) {
  const c = S.combat, tp = cur(S);
  const B = (l, j, cls = '') => `<button class="btn ${cls}" data-j="${J(j)}">${l}</button>`;
  const wait = t => `<div class="wait">${esc(t)}</div>`;
  if (!me) return '';
  const emo = `<button class="btn sq" data-ui="emotes" aria-label="Provocar">😜</button>`;
  if (ui.sel) {
    const n = ui.sel.set.size;
    if (ui.sel.mode === 'give') {
      const over = me.hand.length - handLimit(me);
      return `<div class="selinfo">Mão cheia: toque em ${pl(over, 'carta', 'cartas')} para doar a quem tem o menor nível (${n}/${over})</div><button class="btn gold" data-ui="selok" ${n === over ? '' : 'disabled'}>Doar e encerrar turno</button>`;
    }
    const tot = [...ui.sel.set].reduce((s, x) => s + goldOf(me, x), 0), lv = Math.min(Math.floor(tot / 1000), WIN - 1 - me.lvl);
    return `<div class="selinfo">Brechó: toque nos itens para vender. ${tot} moedas${tot >= 1000 ? (lv > 0 ? ` = +${pl(lv, 'nível', 'níveis')}` : ' (o nível 10 só matando monstro)') : ' (junte 1000 para subir 1 nível)'}</div><button class="btn gold" data-ui="selok" ${lv > 0 ? '' : 'disabled'}>Vender</button><button class="btn" data-ui="selcancel">Cancelar</button>`;
  }
  if (c) {
    const T = totals(S);
    if (c.f === me.id) {
      if (c.stage === 'closing') return wait('Atacando… segura a respiração.') + emo;
      const helpB = !c.h && S.players.length > 1 ? `<button class="btn green" data-ui="askhelp">🆘 Pedir ajuda</button>` : '';
      return (T.win ? B('⚔️ Atacar!', { k: 'attack' }, 'gold') : helpB) + (T.win ? '' : B('🏃 Fugir', { k: 'flee' }, 'red')) + emo;
    }
    if (c.h === me.id) return wait('Você está ajudando. Jogue cartas da mão se precisar.') + emo;
    let s = '';
    if (c.stage === 'closing') s += c.passed[me.id] ? wait('Você deixou passar.') : B('✋ Passar', { k: 'pass' });
    if (!c.h) s += `<button class="btn green" data-ui="offerhelp">🤝 Ajudar</button>`;
    return (s || wait('Toque numa carta da mão para ajudar ou atrapalhar.')) + emo;
  }
  if (mine) {
    const shop = `<button class="btn sq" data-ui="sellmode" aria-label="Brechó: vender itens">💰</button>`;
    if (S.step === 'start') return B('🚪 Abrir a porta', { k: 'explore' }, 'gold') + shop + emo;
    if (S.step === 'explored') return B('🔦 Vasculhar a sala', { k: 'loot' }, 'gold') + shop + emo;
    if (S.step === 'end' || S.step === 'charity') return B('✅ Encerrar turno', { k: 'endTurn' }, 'gold') + shop + emo;
  }
  const idle = !tp.bot && !tp.auto && Date.now() + (ui.m.offset || 0) - S.since > 45000;
  return wait(`Vez de ${tp.name}`) + (idle ? B('⏰ Acordar', { k: 'nudge' }, 'sm') : '') + emo;
}
function meH(S, me) {
  const sel = ui.sel, lim = handLimit(me);
  const tags = [...me.cls, ...me.race].map(x => `<button class="tagb" data-ui="card" data-w="tag" data-c="${x}" aria-label="${esc(C(x).n)}">${artH(x)}</button>`).join('') || `<span class="tagb none">—</span>`;
  const cls = (x, base, canSel) => `${base} ${sel ? (sel.set.has(x) ? 'sel' : canSel ? '' : 'dim') : ''} ${fresh(ui.seen, x, 500) ? 'deal' : ''}`;
  const sellable = x => sel && sel.mode === 'sell' && !!C(x).gold;
  const items = me.items.map(it => cardH(it.c, { w: 'item', cls: cls(it.c, 'sm' + (it.cheat ? ' cheat' : ''), sellable(it.c)) })).join('') || `<span class="none">Nada equipado. Toque num item da mão para vestir.</span>`;
  const hand = me.hand.map(x => cardH(x, { w: 'hand', cls: cls(x, '', sel && (sel.mode === 'give' || sellable(x))) })).join('') || `<span class="none">Mão vazia.</span>`;
  for (const k of Object.keys(ui.seen)) if (!me.hand.includes(k) && !me.items.some(i => i.c === k)) delete ui.seen[k];
  return `<div class="mehead"><button class="meid" data-ui="player" data-p="${esc(me.id)}"><span>${me.av}</span><b>${esc(me.name)}</b></button><span class="stat"><b>${me.lvl}</b>nível</span><span class="stat"><b>${power(me)}</b>força</span><span class="stat ${me.hand.length > lim ? 'over' : ''}"><b>${me.hand.length}</b>/${lim} mão</span>${me.deb.length ? '<span class="stat">🧿</span>' : ''}<span class="tags">${tags}</span></div>
  <div class="strip items">${items}</div><div class="strip hand">${hand}</div>`;
}

// ---------- folhas ----------
const RULES = `<div class="rules">
<p><b>Objetivo:</b> chegar primeiro ao nível 10. O último nível só vale matando monstro.</p>
<p><b>Seu turno:</b> 1) vista itens e jogue cartas; 2) <b>abra a porta</b>. Monstro: briga. Praga: pega em você. O resto vai para a mão. 3) Sem monstro, você pode <b>caçar encrenca</b> (lutar com um monstro da sua mão) ou <b>vasculhar</b> (comprar uma carta). 4) Encerre o turno. Passou do limite da mão (5 cartas)? O excesso vai de caridade para quem está em último.</p>
<p><b>Combate:</b> seu nível + itens + cartas contra a força do monstro. Precisa passar, empate perde. Ganhando, toque em <b>Atacar</b>: abre uma contagem em que qualquer um pode trair. Venceu: sobe de nível e compra tesouros.</p>
<p><b>Trairagem:</b> no combate dos outros, toque numa carta da sua mão. Cartas de uso único dão bônus para os heróis ou para o monstro. Modificadores deixam o monstro mais forte ou mais fraco. Pragas servem a qualquer hora.</p>
<p><b>Ajuda:</b> quem luta pode pedir ajuda oferecendo tesouros, e qualquer um pode se oferecer. Só um ajudante por briga.</p>
<p><b>Fuga:</b> perdendo, fuja. Role o dado para cada monstro: 5 ou 6 escapa. Falhou, sofre o Vexame escrito na carta. Morrer faz você perder tudo, menos nível, classe e raça.</p>
<p><b>Itens:</b> um na cabeça, um no corpo, um nos pés, duas mãos, acessórios à vontade e um item Grande. <b>Brechó (💰):</b> no seu turno, venda itens. Cada 1000 moedas viram 1 nível.</p>
<p><b>Classes e raças</b> dão poderes. Toque nelas para ler.</p></div>`;
function optsH(opts) {
  let h = '', g = null;
  for (const o of opts) {
    if (o.off) { h += `<div class="off">${esc(o.l)}</div>`; continue; }
    if ((o.g || null) !== g) { g = o.g || null; if (g) h += `<h3>${esc(g)}</h3>`; }
    h += `<button class="btn opt ${o.tone || ''}" data-j="${J(o.a)}">${esc(o.l)}</button>`;
  }
  return h;
}
function sheetH(view) {
  const S = ui.S, me = S && P(S, ui.pid), s = ui.sheet;
  if (view === 'game' && S.prompt && me && S.prompt.pid === me.id) {
    const d = C(S.prompt.c);
    return { lock: 1, h: `<h2>Rogaram uma praga em você!</h2>${cardH(S.prompt.c, { big: 1, ui: 'none' })}<button class="btn green" data-j="${J({ k: 'respond', use: true })}">🧂 Usar Banho de Sal Grosso</button><button class="btn" data-j="${J({ k: 'respond', use: false })}">Aceitar a praga (${esc(effText(d.fx))})</button>` };
  }
  if (view === 'game' && S.phase === 'over') {
    const w = P(S, S.winner), rank = [...S.players].sort((a, b) => b.lvl - a.lvl || power(b) - power(a));
    return { lock: 1, h: `<h2>🏆 ${esc(w ? w.name : '?')} venceu a masmorra!</h2><p>${w && w.id === ui.pid ? 'Você traiu melhor que todo mundo. Parabéns?' : 'Guarde o rancor para a próxima partida.'}</p><ol class="rank">${rank.map(p => `<li><span>${p.av}</span>${esc(p.name)}<span class="n">Nv ${p.lvl}</span></li>`).join('')}</ol>${S.host === ui.pid ? `<button class="btn gold" data-j="${J({ k: 'rematch' })}">Jogar de novo</button>` : '<p>Aguardando o anfitrião chamar a revanche…</p>'}<button class="btn" data-ui="leaveok">Sair da sala</button>` };
  }
  if (!s) return null;
  if (s.t === 'rules') return { h: `<h2>Como jogar</h2>${RULES}` };
  if (s.t === 'link') return { h: `<h2>Convide os amigos</h2><p>Copie e mande para eles:</p><div class="linkbox">${esc(s.text)}</div>` };
  if (s.t === 'leave') return { h: `<h2>Sair da partida?</h2><p>${ui.m.mode === 'online' ? 'Um bot assume o seu lugar. Dá para voltar com o mesmo código.' : 'O treino será encerrado.'}</p><button class="btn red" data-ui="leaveok">Sair</button><button class="btn" data-ui="close">Ficar</button>` };
  if (!S || view !== 'game') return null;
  if (s.t === 'log') return { h: `<h2>Histórico</h2><div class="loglist">${S.log.map(l => `<div>${esc(l)}</div>`).join('')}</div>` };
  if (s.t === 'emotes') return { h: `<h2>Provocar</h2><div class="emos">${EMOTES.map((e, i) => `<button class="${e.length <= 2 ? 'big' : ''}" data-j="${J({ k: 'emote', e: i })}">${e}</button>`).join('')}</div>` };
  if (s.t === 'share') {
    const c = S.combat; if (!c || c.h) return null;
    const tr = treasureCount(S), k = s.mode === 'ask' ? 'askHelp' : 'offerHelp';
    return { h: `<h2>${s.mode === 'ask' ? 'Pedir ajuda' : 'Oferecer ajuda'}</h2><p>${s.mode === 'ask' ? 'Quantos tesouros você oferece para quem ajudar?' : 'Quantos tesouros você quer para ajudar?'} A briga vale ${pl(tr, 'tesouro', 'tesouros')}.</p><div class="shares">${Array.from({ length: tr + 1 }, (_, i) => `<button class="btn ${i === 1 ? 'gold' : ''}" data-j="${J({ k, share: i })}">${i}</button>`).join('')}</div>` };
  }
  if (s.t === 'player') {
    const p = P(S, s.p); if (!p) return null;
    const ab = [...p.cls, ...p.race].map(x => `<div class="abil"><span class="mini">${artH(x)}</span><span><b>${esc(C(x).n)}:</b> ${esc(C(x).x)}</span></div>`).join('') || '<div class="abil">Humano sem classe. Sem poderes, sem frescura.</div>';
    const deb = p.deb.map(d => `<div class="abil">🧿 Azar: ${sgn(d.b)} ${d.k === 'flee' ? 'para fugir' : 'em combate'} na próxima briga</div>`).join('');
    return { h: `<div class="pcard"><span class="av">${p.av}</span><div><h2>${esc(p.name)}</h2><p>Nível ${p.lvl} · força ${power(p)} · ${pl(p.hand.length, 'carta', 'cartas')} na mão</p></div></div>${ab}${deb}<h3>Equipado</h3><div class="wrapc">${p.items.map(it => cardH(it.c, { cls: it.cheat ? 'cheat' : '' })).join('') || '<p>Nada. Um alvo fácil.</p>'}</div>` };
  }
  if (s.t === 'card') {
    const d = C(s.c); let h = cardH(s.c, { big: 1, ui: 'none' });
    if (s.w === 'hand' && me) {
      if (!me.hand.includes(s.c)) return null;
      h += optsH(cardActions(S, me.id, s.c)) || '<div class="off">Nada a fazer com esta carta agora.</div>';
    } else if (s.w === 'item' && me) {
      if (!me.items.some(i => i.c === s.c)) return null;
      h += `<button class="btn opt" data-j="${J({ k: 'unequip', c: s.c })}">Guardar na mão</button><div class="off">Para vender, use o Brechó (💰) no seu turno.</div>`;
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
  if (!r) { if (!el.hidden) { el.hidden = true; el._h = ''; el.innerHTML = ''; } ui.sheet = null; return; }
  el.hidden = false; el.dataset.lock = r.lock ? '1' : '';
  put(el, `<div class="in">${r.lock ? '' : '<button class="close" data-ui="close" aria-label="Fechar"></button>'}${r.h}</div>`);
}
const open = s => { ui.sheet = s; schedule(); };

// ---------- efeitos ----------
const fxl = () => $('#fxl');
function addFx(html, ms) { const d = document.createElement('div'); d.innerHTML = html; const n = d.firstElementChild; fxl().appendChild(n); setTimeout(() => n.remove(), ms); return n; }
function toast(t, cls = '', ms = 2600) { const n = addFx(`<div class="toast ${cls}">${esc(t)}</div>`, ms); n.style.animationDuration = ms + 'ms'; }
function banner(t, sub = '', cls = '') { addFx(`<div class="banner ${cls}">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>`, 1500); }
const vign = cls => addFx(`<div class="vign ${cls}"></div>`, 1000);
function pElem(pid) { if (pid === ui.pid) return $('#me .meid'); return [...document.querySelectorAll('.opp')].find(e => e.dataset.p === pid) || null; }
function floatAt(el, text, cls) {
  if (!el) return; const r = el.getBoundingClientRect();
  const n = addFx(`<div class="float ${cls}">${esc(text)}</div>`, 1600); n.style.left = (r.left + r.width / 2) + 'px'; n.style.top = (r.top + 4) + 'px';
}
function bubble(pid, text) {
  const el = pElem(pid); if (!el) return; const r = el.getBoundingClientRect();
  const n = addFx(`<div class="bubble ${text.length <= 2 ? 'big' : ''}">${esc(text)}</div>`, 2400);
  n.style.left = Math.min(window.innerWidth - 150, r.left + 18) + 'px'; n.style.top = (pid === ui.pid ? r.top - 44 : r.bottom - 6) + 'px';
}
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
async function dice(f, name, fast) {
  const n = addFx(`<div class="dice"><div class="why">${esc(f.why || 'Dado')}</div><div class="die roll">${Array.from({ length: 9 }, () => '<i></i>').join('')}</div><div class="who">${esc(name)}</div><div class="res">…</div></div>`, fast ? 1100 : 1900);
  const cells = n.querySelectorAll('.die i'), show = v => cells.forEach((c, i) => c.classList.toggle('on', PIPS[v].includes(i)));
  for (let i = 0; i < (fast ? 3 : 6); i++) { show(1 + Math.floor(Math.random() * 6)); await sleep(100); }
  show(f.r);
  const res = n.querySelector('.res'); res.textContent = `${f.r}${f.b ? ' ' + sgn(f.b) : ''} · ${f.ok ? 'Deu bom!' : 'Deu ruim!'}`; res.classList.add(f.ok ? 'ok' : 'no');
  await sleep(fast ? 500 : 1150);
}
let conf = null;
function confetti(n) {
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
function pumpFx() {
  const S = ui.S; if (!S || !ses || !ses.mode) return;
  const key = ses.mode + ':' + S.code + ':' + (S.epoch || '');
  if (ui.fxKey !== key) { ui.fxKey = key; ui.seenFx = S.fxn; return; }
  for (const f of S.fx) if (f.i > ui.seenFx) ui.fxQ.push(f);
  ui.seenFx = Math.max(ui.seenFx, S.fxn);
  runFx();
}
async function runFx() {
  if (ui.fxBusy) return; ui.fxBusy = true;
  while (ui.fxQ.length) { const f = ui.fxQ.shift(); try { await playFx(f, ui.fxQ.length > 5); } catch (e) {} }
  ui.fxBusy = false;
}
async function playFx(f, fast) {
  const S = ui.S; if (!S) return;
  const me = ui.pid, nm = id => (P(S, id) || {}).name || 'Alguém', mine = f.pid === me;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  switch (f.k) {
    case 'err': if (mine) toast(f.m, 'err'); return;
    case 'dice': return dice(f, nm(f.pid), fast || reduce);
    case 'fight': addFx(`<div class="pop">${cardH(f.c, { big: 1, ui: 'none' })}</div>`, 1250); vign('red'); return sleep(fast ? 500 : 1100);
    case 'curse': addFx(`<div class="pop">${cardH(f.c, { big: 1, ui: 'none' })}</div>`, 1250); vign('hex'); return sleep(fast ? 500 : 1100);
    case 'shot': { const el = $(f.side === 'h' ? '.side.h .total' : '.side.m .total'); floatAt(el, sgn(f.b), f.side === 'h' ? 'up' : 'down'); const a = $('.arena'); if (a) { a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); } return sleep(250); }
    case 'lvl': floatAt(pElem(f.pid), `${sgn(f.d)} ${Math.abs(f.d) === 1 ? 'nível' : 'níveis'}`, f.d > 0 ? 'up' : 'down'); if (mine && f.d > 0 && !reduce) confetti(50); if (mine && f.d < 0) vign('red'); return sleep(350);
    case 'win': banner('Vitória!', `${nm(f.pid)}${f.h ? ' e ' + nm(f.h) : ''} levou ${pl(f.cs.length + f.hs.length, 'tesouro', 'tesouros')}`); vign('gold'); if ((mine || f.h === me) && !reduce) confetti(70); return sleep(fast ? 600 : 1300);
    case 'die': banner('💀 Morreu!', `${nm(f.pid)} perdeu tudo. Os amigos fizeram a limpa.`, 'bad'); vign('red'); return sleep(1300);
    case 'over': banner('Fim de jogo!', `${nm(f.pid)} chegou ao nível ${WIN}`); if (!reduce) confetti(220); return sleep(1200);
    case 'emote': bubble(f.pid, EMOTES[f.e] || ''); return;
    case 'turn': if (mine) { banner('Sua vez!'); return sleep(800); } return;
    case 'closing': if (!mine) toast(`⚔️ ${nm(f.pid)} está atacando! Vai deixar?`); return;
    case 'ask': if (!mine) toast(`🆘 ${nm(f.pid)} pede ajuda por ${pl(f.share, 'tesouro', 'tesouros')}`); return;
    case 'offer': if (S.combat && S.combat.f === me) toast(`🤝 ${nm(f.pid)} oferece ajuda por ${pl(f.share, 'tesouro', 'tesouros')}`); return;
    case 'helper': toast(`🤝 ${nm(f.pid)} entrou na briga`); return;
    case 'interrupt': toast('Opa! O ataque foi interrompido.'); return;
    case 'lose': if (mine) { vign('red'); const el = $('#me'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } return;
    case 'gift': if (f.to === me) toast(`🎁 Você ganhou ${C(f.c).n}`); else if (mine) toast(`Você perdeu ${C(f.c).n}`, 'err'); return;
    case 'swap': if (mine || f.to === me) { toast('🎁 Sua mão foi trocada!'); vign('hex'); } return;
    case 'sal': toast(`🧂 ${nm(f.pid)} cancelou a praga`); return;
    case 'poof': vign('gold'); return;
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
  log() { open({ t: 'log' }); },
  emotes() { open({ t: 'emotes' }); },
  askhelp() { open({ t: 'share', mode: 'ask' }); },
  offerhelp() { open({ t: 'share', mode: 'offer' }); },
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
  if (t.dataset.j) { send(JSON.parse(t.dataset.j)); if (t.closest('#sheet')) ui.sheet = null; schedule(); return; }
  const h = UI[t.dataset.ui]; if (h) h(t, e);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.sheet) UI.close(); });
$('#who').addEventListener('submit', e => { e.preventDefault(); $('#name').blur(); });
$('#joinf').addEventListener('submit', e => { e.preventDefault(); joinRoom($('#code').value); });
$('#name').addEventListener('input', e => { ui.name = e.target.value.trim(); });
addEventListener('hashchange', () => {
  const h = cleanCode((location.hash.match(/^#sala-([a-z0-9]{4,8})$/i) || [])[1] || '');
  if (h && (!ses || !ses.mode)) { $('#code').value = h.toUpperCase(); if (ui.name && platform.online) joinRoom(h); }
});
setInterval(() => {
  const S = ui.S, c = S && S.combat, ring = $('#ring');
  if (ring && c && c.until) { const left = Math.max(0, c.until - (Date.now() + (ui.m.offset || 0))); ring.style.setProperty('--p', Math.min(100, left / 100) + '%'); ring.firstElementChild.textContent = Math.ceil(left / 1000); }
}, 200);
setInterval(() => { if (ses && ses.mode) schedule(); }, 4000);

// ---------- início ----------
function loadArt() {
  fetch('art.json').then(r => r.ok ? r.json() : {}).then(j => { if (j && typeof j === 'object') { ART = j; schedule(); } }).catch(() => {});
}
async function initNet() {
  await platform.init();
  if (ses && ses.mode) return;
  if (platform.pid) ui.pid = platform.pid;
  renderHome();
  if (platform.online && ui.pending && ui.name) joinRoom(ui.pending);
}
function start(hot) {
  hot = hot || {};
  ui.name = hot.name || store.get('mt-name') || '';
  ui.av = AVATARS.includes(hot.av || store.get('mt-av')) ? (hot.av || store.get('mt-av')) : AVATARS[0];
  const pk = 'mt-pid' + (new URLSearchParams(location.search).get('p') || '').replace(/[^a-z0-9]/gi, '').slice(0, 8);
  ui.pid = store.get(pk) || ('u' + Math.random().toString(36).slice(2, 12)); store.set(pk, ui.pid);
  $('#name').value = ui.name;
  ui.pending = hot.code || cleanCode((location.hash.match(/^#sala-([a-z0-9]{4,8})$/i) || [])[1] || '') || null;
  if (ui.pending) $('#code').value = ui.pending.toUpperCase();
  render(); loadArt();
  if (hot.local && hot.local.players) startLocal(hot.local);
  initNet();
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ name: ui.name, av: ui.av, code: ses && ses.mode === 'online' ? ses.code : null, local: ses && ses.mode === 'local' ? ses.S : null }));
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
