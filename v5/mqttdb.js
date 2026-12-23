// Um "banco de documentos" mínimo em cima de MQTT, num broker público.
// Usa mensagens retidas, mas não depende delas: há broker público que aceita e não entrega a quem
// chega depois. Por isso quem entra também pergunta (tópico "ask") e quem já está na sala responde.
// Imita só o que net.js usa: doc().get/set/acquire/onSnapshot e collection().onSnapshot.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
const match = (filter, topic) => {
  const f = filter.split('/'), t = topic.split('/');
  if (f.length !== t.length) return false;
  return f.every((x, i) => x === '+' || x === t[i]);
};

export function makeDb(client, o = {}) {
  const prefix = o.prefix || 'mdt1/', settle = o.settle || 650, first = o.first || 2500, patience = o.patience || 7000;
  const me = Math.random().toString(36).slice(2, 12);
  const cache = new Map();          // tópico -> objeto ou null
  const subs = new Map();           // filtro -> Set(fn)
  const snap = (topic) => { const d = cache.get(topic) || null; return { id: topic.split('/').pop(), exists: d !== null, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } }; };
  const mine = new Map();           // tópico -> últimos textos que eu publiquei nele (sou o autor atual)
  const heard = new Map();          // tópico -> hora da última mensagem
  const asks = new Set(), told = new Map();
  const roomOf = topic => topic.split('/').slice(0, 3).join('/');   // mdt1/rooms/<código>
  // Alguém chegou e perguntou: o autor de cada documento repete; se ele sumiu, outro repete a mesa.
  const answer = (askTopic, f) => {
    if (typeof f !== 'string' || f.length > 200) return;
    const base = roomOf(askTopic), now = Date.now();
    for (const [t, d] of cache) {
      if (!d || roomOf(t) !== base || !match(f, t) || now - (told.get(t) || 0) < 400) continue;
      const own = mine.get(t);
      if (own) { told.set(t, now); client.publish(t, own[own.length - 1], { qos: 1, retain: true }); }
      else if (t === base) setTimeout(() => {
        if ((heard.get(t) || 0) >= now || !client.connected) return;
        told.set(t, Date.now()); client.publish(t, JSON.stringify(cache.get(t)), { qos: 1, retain: true });
      }, 500 + Math.random() * 900);
    }
  };
  client.on('message', (topic, payload) => {
    let d = null;
    const s = typeof payload === 'string' ? payload : dec ? dec.decode(payload) : String(payload);
    if (s) { try { d = JSON.parse(s); } catch (e) { return; } }
    if (topic.endsWith('/ask')) { if (d && d.by !== me) answer(topic, d.f); return; }
    const own = mine.get(topic); if (own && !own.includes(s)) mine.delete(topic);
    heard.set(topic, Date.now());
    cache.set(topic, d && typeof d === 'object' ? d : null);
    for (const [f, set] of subs) if (match(f, topic)) for (const fn of [...set]) fn(topic);
  });
  const sub = (filter, fn) => {
    let set = subs.get(filter);
    if (!set) {
      set = new Set(); subs.set(filter, set);
      const ask = roomOf(filter) + '/ask';
      if (!asks.has(ask)) { asks.add(ask); client.subscribe(ask, { qos: 1 }); }
      client.subscribe(filter, { qos: 1 }, () => query(filter));
    }
    set.add(fn);
    return () => { set.delete(fn); };
  };
  const query = filter => { if (client.connected) client.publish(roomOf(filter) + '/ask', JSON.stringify({ f: filter, by: me }), { qos: 1 }); };
  const pub = (topic, data) => new Promise((res, rej) => {
    if (!client.connected) return rej({ code: 'unavailable', message: 'offline' });
    const txt = JSON.stringify(data), own = mine.get(topic) || []; own.push(txt); if (own.length > 8) own.shift(); mine.set(topic, own);
    client.publish(topic, txt, { qos: 1, retain: true }, err => err ? rej({ code: 'unavailable', message: String(err) }) : res());
  });
  const waitFirst = async (topic, ms = first) => {
    const t0 = Date.now(); let next = 1500;
    while (Date.now() - t0 < ms && !cache.has(topic)) { await sleep(50); if (Date.now() - t0 > next && !cache.has(topic)) { next += 1500; query(topic); } }
  };

  return {
    client, ordered: true,
    down: () => !client.connected,
    doc(path) {
      const topic = prefix + path;
      return {
        path, id: path.split('/').pop(),
        async get() { sub(topic, () => {}); await waitFirst(topic); return snap(topic); },
        async set(data) { await pub(topic, data); cache.set(topic, JSON.parse(JSON.stringify(data))); },
        onSnapshot(next) {
          let alive = true;
          const off = sub(topic, () => alive && next(snap(topic)));
          if (cache.has(topic)) Promise.resolve().then(() => alive && next(snap(topic)));
          else waitFirst(topic, patience).then(() => { if (alive && !cache.has(topic)) next(snap(topic)); });
          return () => { alive = false; off(); };
        },
        // Arrendamento cooperativo: quem publicou por último no tópico é o dono até "until".
        async acquire({ holder, ttlMs }) {
          sub(topic, () => {}); await waitFirst(topic);
          const now = Date.now(), cur = cache.get(topic);
          // Os relógios dos celulares não batem: conta o tempo desde que a mensagem chegou aqui.
          if (cur && cur.holder !== holder && now - (heard.get(topic) || 0) < (cur.ttl || ttlMs) + (cur.ttl > 1000 ? 1200 : 0)) return { acquired: false };
          const held = cur && cur.holder === holder;
          await pub(topic, { holder, until: now + ttlMs, ttl: ttlMs });
          if (held) return { acquired: true, holder };
          await sleep(settle + Math.random() * settle * 0.6);
          const c2 = cache.get(topic);
          return { acquired: !!c2 && c2.holder === holder, holder };
        },
      };
    },
    collection(path) {
      const base = prefix + path + '/';
      return {
        path,
        onSnapshot(next) {
          let alive = true;
          const fire = () => alive && next({ docs: [...cache.keys()].filter(k => k.startsWith(base) && !k.slice(base.length).includes('/') && cache.get(k)).map(snap) });
          const off = sub(base + '+', fire);
          return () => { alive = false; off(); };
        },
      };
    },
  };
}

export function openBroker(lib, url, timeout = 9000) {
  return new Promise((res, rej) => {
    if (!lib || !lib.connect) return rej(new Error('nolib'));
    let done = false;
    const client = lib.connect(url, { clientId: 'mdt_' + Math.random().toString(36).slice(2, 12), clean: true, keepalive: 30, reconnectPeriod: 2500, connectTimeout: 8000 });
    const t = setTimeout(() => { if (!done) { done = true; try { client.end(true); } catch (e) {} rej(new Error('timeout')); } }, timeout);
    client.on('error', () => {});
    client.once('connect', () => { if (done) return; done = true; clearTimeout(t); res(makeDb(client)); });
  });
}
