// Masmorra da Trairagem — sons sintetizados na hora (nenhum arquivo de áudio).
let ctx = null, out = null, on = true;
try { on = localStorage.getItem('mt-som') !== '0'; } catch (e) {}

function boot() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.32; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination); } catch (e) { ctx = null; }
}
for (const ev of ['pointerdown', 'touchend', 'click']) addEventListener(ev, boot, { passive: true });

// nota: de f até f2, com ataque curto e queda exponencial
function tone(t, f, dur, type = 'triangle', v = 0.4, f2 = f) {
  const o = ctx.createOscillator(), g = ctx.createGain(), T = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, T); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), T + dur);
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(v, T + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  o.connect(g); g.connect(out); o.start(T); o.stop(T + dur + 0.03);
}
let nb = null;
function noise(t, dur, v = 0.3, freq = 1200, type = 'lowpass', f2 = freq) {
  if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(), T = ctx.currentTime + t;
  s.buffer = nb; q.type = type; q.frequency.setValueAtTime(freq, T); if (f2 !== freq) q.frequency.exponentialRampToValueAtTime(f2, T + dur);
  g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  s.connect(q); q.connect(g); g.connect(out); s.start(T, Math.random() * 0.4); s.stop(T + dur + 0.03);
}

const S = {
  click() { tone(0, 420, 0.06, 'triangle', 0.18, 560); },
  card() { noise(0, 0.09, 0.22, 2600, 'highpass'); },
  door() { for (let i = 0; i < 5; i++) tone(i * 0.075, 88 + i * 13, 0.09, 'sawtooth', 0.12, 74 + i * 17); noise(0.4, 0.22, 0.4, 420); tone(0.4, 95, 0.25, 'sine', 0.5, 42); },
  monster() { tone(0, 120, 0.5, 'sawtooth', 0.28, 48); tone(0.03, 127, 0.45, 'sawtooth', 0.2, 51); noise(0, 0.4, 0.22, 500); },
  hit() { noise(0, 0.13, 0.5, 1400, 'lowpass', 300); tone(0, 190, 0.17, 'sine', 0.55, 55); },
  boost() { [392, 494, 659].forEach((f, i) => tone(i * 0.06, f, 0.16, 'triangle', 0.32)); },
  betray() { tone(0, 233, 0.16, 'sawtooth', 0.26); tone(0.17, 220, 0.16, 'sawtooth', 0.26); tone(0.34, 155, 0.5, 'sawtooth', 0.34, 110); noise(0.34, 0.5, 0.2, 3000, 'highpass'); },
  curse() { for (let i = 0; i < 7; i++) tone(i * 0.065, 620 - i * 62 + (i % 2) * 90, 0.1, 'sine', 0.28); },
  dice() { for (let i = 0; i < 6; i++) { noise(i * 0.095, 0.045, 0.32, 1500 + Math.random() * 1500, 'bandpass'); tone(i * 0.095, 300 + Math.random() * 180, 0.04, 'square', 0.08); } },
  ok() { tone(0, 587, 0.12, 'triangle', 0.36); tone(0.1, 784, 0.24, 'triangle', 0.36); },
  no() { tone(0, 330, 0.18, 'square', 0.16, 262); tone(0.17, 233, 0.36, 'square', 0.18, 130); },
  coin() { [1175, 1480, 1865].forEach((f, i) => tone(i * 0.045, f, 0.16, 'triangle', 0.2)); },
  chest() { for (let i = 0; i < 8; i++) tone(i * 0.045, 440 * Math.pow(2, i / 7), 0.18, 'triangle', 0.16); noise(0, 0.12, 0.35, 500); },
  win() { [[0, 392], [0.12, 494], [0.24, 587], [0.36, 740]].forEach(([t, f]) => { tone(t, f, 0.2, 'square', 0.12); tone(t, f, 0.26, 'triangle', 0.3); }); },
  level() { [494, 587, 740, 880, 1109].forEach((f, i) => tone(i * 0.055, f, 0.17, 'triangle', 0.26)); },
  down() { [440, 370, 294].forEach((f, i) => tone(i * 0.09, f, 0.2, 'triangle', 0.28)); },
  die() { tone(0, 330, 0.9, 'sawtooth', 0.26, 40); noise(0.75, 0.4, 0.5, 300); },
  turn() { tone(0, 880, 0.5, 'sine', 0.3); tone(0.1, 1319, 0.6, 'sine', 0.22); },
  tick() { tone(0, 960, 0.05, 'square', 0.1); },
  emote() { tone(0, 320, 0.09, 'sine', 0.3, 720); },
  poof() { noise(0, 0.35, 0.3, 3000, 'lowpass', 300); },
  event() { tone(0, 196, 0.7, 'sine', 0.42); tone(0, 294, 0.6, 'sine', 0.24); [659, 554, 740].forEach((f, i) => tone(0.22 + i * 0.12, f, 0.24, 'triangle', 0.24)); },
  over() { [[0, 392], [0.14, 494], [0.28, 587], [0.42, 494], [0.56, 740], [0.8, 988]].forEach(([t, f], i) => { tone(t, f, i === 5 ? 0.9 : 0.22, 'triangle', 0.34); tone(t, f / 2, 0.3, 'square', 0.09); }); },
};
export const sfx = {
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('mt-som', on ? '1' : '0'); } catch (e) {} boot(); if (on) this.play('ok'); return on; },
  play(n) { if (!on || !ctx || ctx.state !== 'running' || !S[n]) return; try { S[n](); } catch (e) {} },
};
