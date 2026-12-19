// Um "banco de documentos" mínimo em cima de MQTT (mensagens retidas num broker público).
// Imita só o que net.js usa: doc().get/set/acquire/onSnapshot e collection().onSnapshot.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
const match = (filter, topic) => {
  const f = filter.split('/'), t = topic.split('/');
  if (f.length !== t.length) return false;
  return f.every((x, i) => x === '+' || x === t[i]);
};

export function makeDb(client, o = {}) {
  const prefix = o.prefix || 'mdt1/', settle = o.settle || 650, first = o.first || 2500;
  const cache = new Map();          // tópico -> objeto ou null
  const subs = new Map();           // filtro -> Set(fn)
  const snap = (topic) => { const d = cache.get(topic) || null; return { id: topic.split('/').pop(), exists: d !== null, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } }; };
  client.on('message', (topic, payload) => {
    let d = null;
    const s = typeof payload === 'string' ? payload : dec ? dec.decode(payload) : String(payload);
    if (s) { try { d = JSON.parse(s); } catch (e) { return; } }
    cache.set(topic, d && typeof d === 'object' ? d : null);
    for (const [f, set] of subs) if (match(f, topic)) for (const fn of [...set]) fn(topic);
  });
  const sub = (filter, fn) => {
    let set = subs.get(filter);
    if (!set) { set = new Set(); subs.set(filter, set); client.subscribe(filter, { qos: 1 }); }
    set.add(fn);
    return () => { set.delete(fn); };
  };
  const pub = (topic, data) => new Promise((res, rej) => {
    if (!client.connected) return rej({ code: 'unavailable', message: 'offline' });
    client.publish(topic, JSON.stringify(data), { qos: 1, retain: true }, err => err ? rej({ code: 'unavailable', message: String(err) }) : res());
  });
  const waitFirst = async topic => { for (let t = 0; t < first && !cache.has(topic); t += 50) await sleep(50); };

  return {
    client,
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
          else waitFirst(topic).then(() => { if (alive && !cache.has(topic)) next(snap(topic)); });
          return () => { alive = false; off(); };
        },
        // Arrendamento cooperativo: quem publicou por último no tópico é o dono até "until".
        async acquire({ holder, ttlMs }) {
          sub(topic, () => {}); await waitFirst(topic);
          const now = Date.now(), cur = cache.get(topic);
          if (cur && cur.holder !== holder && cur.until + 3000 > now) return { acquired: false };
          const mine = cur && cur.holder === holder;
          await pub(topic, { holder, until: now + ttlMs });
          if (mine) return { acquired: true, holder };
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
