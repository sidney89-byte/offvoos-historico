// Masmorra da Trairagem — desenhos da interface: avatares, porta, baú, versos, eventos e ícones.
const K = '#2a1e14';
const G = w => `<g stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" fill="none">`;
const eye = (x, y, r = 7, dx = 1, dy = 1, p = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="3"/><circle cx="${x + dx}" cy="${y + dy}" r="${p}" fill="${K}" stroke="none"/>`;

// ---------- avatares (100 x 100) ----------
const AV = {
  vo: ['Vó Arcana', '#b79bf0', `
    <path d="M10 104 C13 84 32 77 50 77 C68 77 87 84 90 104 Z" fill="#17999b"/><path d="M35 80 L50 93 L65 80" fill="#ffe9a3"/>
    <circle cx="25" cy="60" r="11" fill="#eef1f3"/><circle cx="75" cy="60" r="11" fill="#eef1f3"/>
    <ellipse cx="50" cy="59" rx="24" ry="22" fill="#f2c39b"/>
    <path d="M31 41 C35 23 47 8 71 9 C62 16 62 28 69 41 Z" fill="#7b4bd6"/><path d="M50 16 l2.500 5 5.500 .6 -4 3.800 1 5.500 -5 -2.700 -5 2.700 1 -5.500 -4 -3.800 5.500 -.6 z" fill="#ffc940" stroke-width="2"/>
    <path d="M12 46 C25 33 75 33 88 46 C79 53 66 48 50 48 C34 48 21 53 12 46 Z" fill="#5a2fb0"/>
    <circle cx="40" cy="60" r="9" fill="#fff" stroke-width="3.500"/><circle cx="61" cy="60" r="9" fill="#fff" stroke-width="3.500"/><path d="M49 59 h3" stroke-width="3.500"/>
    <circle cx="42" cy="61" r="3" fill="${K}" stroke="none"/><circle cx="63" cy="61" r="3" fill="${K}" stroke="none"/>
    <path d="M40 74 Q51 82 62 72" stroke-width="3.500"/>`],
  panela: ['Sir Panela', '#ffd97a', `
    <path d="M8 104 C10 86 30 80 50 80 C70 80 90 86 92 104 Z" fill="#9aa0a6"/><path d="M50 84 V104" stroke-width="3"/>
    <path d="M28 46 H72 V62 C72 78 61 86 50 86 C39 86 28 78 28 62 Z" fill="#f2c39b"/>
    ${eye(40, 58, 6.5, 2, 1)}${eye(60, 58, 6.5, 2, 1)}
    <path d="M50 70 C44 63 31 65 24 77 C35 83 46 80 50 74 C54 80 65 83 76 77 C69 65 56 63 50 70 Z" fill="#d9731c"/><ellipse cx="50" cy="67" rx="5" ry="4" fill="#ff8fa3" stroke-width="3"/>
    <path d="M23 32 H10 V42 H23" stroke-width="5"/><path d="M77 32 H90 V42 H77" stroke-width="5"/>
    <path d="M23 47 V27 C23 14 77 14 77 27 V47 Z" fill="#cfd6db"/><path d="M33 26 V37" stroke="#fff" stroke-width="5"/>
    <rect x="17" y="43" width="66" height="10" rx="5" fill="#9aa0a6"/><path d="M58 20 l7 6 -5 5" stroke-width="3"/>`],
  insonia: ['Dona Insônia', '#5b49a3', `
    <path d="M22 74 C12 30 34 13 50 13 C66 13 88 30 78 74 Z" fill="#3b2350"/>
    <path d="M6 104 L20 66 L42 86 L58 86 L80 66 L94 104 Z" fill="#d9344f"/>
    <path d="M29 46 C29 34 41 37 50 45 C59 37 71 34 71 46 V60 C71 75 59 84 50 84 C41 84 29 75 29 60 Z" fill="#eadff7"/>
    <ellipse cx="40" cy="66" rx="8" ry="4.500" fill="#b58cff" stroke="none"/><ellipse cx="61" cy="66" rx="8" ry="4.500" fill="#b58cff" stroke="none"/>
    ${eye(40, 59, 7.5, 1, 3)}${eye(61, 59, 7.5, 1, 3)}
    <path d="M32.500 59 A7.500 7.500 0 0 1 47.500 59 Z" fill="#c9b3ff" stroke-width="3"/><path d="M53.500 59 A7.500 7.500 0 0 1 68.500 59 Z" fill="#c9b3ff" stroke-width="3"/>
    <path d="M41 77 Q50 73 60 77" stroke-width="3.500"/><path d="M45 76 l2.500 6 2.500 -7 z" fill="#fff" stroke-width="2.500"/>
    <path d="M24 33 C34 24 66 24 76 33 C77 45 60 47 50 40 C40 47 23 45 24 33 Z" fill="#17999b"/><path d="M33 34 q5 5 10 0 M57 34 q5 5 10 0" stroke="#fff" stroke-width="3"/>`],
  capi: ['Capitã Ivara', '#8fcdf7', `
    <path d="M10 104 C13 88 32 82 50 82 C68 82 87 88 90 104 Z" fill="#8a5a3c"/>
    <circle cx="28" cy="29" r="9" fill="#8a5a3c"/><circle cx="72" cy="29" r="9" fill="#8a5a3c"/>
    <path d="M25 42 C25 22 75 22 75 42 L81 66 C81 85 66 88 50 88 C34 88 19 85 19 66 Z" fill="#b27b50"/>
    <path d="M27 68 C27 57 73 57 73 68 C73 81 62 84 50 84 C38 84 27 81 27 68 Z" fill="#dcaa74"/>
    <ellipse cx="42" cy="67" rx="3.500" ry="4.500" fill="${K}" stroke="none"/><ellipse cx="58" cy="67" rx="3.500" ry="4.500" fill="${K}" stroke="none"/><path d="M50 72 V77 M41 78 Q50 75 59 78" stroke-width="3.500"/>
    ${eye(63, 50, 7.5, 1, 2)}<path d="M55.500 50 A7.500 7.500 0 0 1 70.500 50 Z" fill="#8a5a3c" stroke-width="3"/>
    <path d="M22 44 L78 55" stroke-width="3.500"/><ellipse cx="38" cy="50" rx="10" ry="9" fill="${K}"/>
    <path d="M77 39 L92 32 L88 46 Z" fill="#d9344f"/><path d="M23 42 C27 17 73 17 77 42 C62 34 38 34 23 42 Z" fill="#d9344f"/>
    <circle cx="40" cy="29" r="3" fill="#fff" stroke="none"/><circle cx="55" cy="25" r="3" fill="#fff" stroke="none"/><circle cx="66" cy="33" r="3" fill="#fff" stroke="none"/>`],
  ninja: ['Ninja Toalha', '#43c07b', `
    <g transform="rotate(38 78 26)"><rect x="74" y="-6" width="8" height="66" rx="4" fill="#9fd3ff"/><rect x="65" y="-4" width="9" height="19" rx="2" fill="#fff"/><path d="M65 2 h9 M65 8 h9" stroke-width="2"/></g>
    <path d="M12 104 C14 90 30 84 50 84 C70 84 86 90 88 104 Z" fill="#2f7fd6"/>
    <path d="M38 19 C32 5 58 -1 64 15 Z" fill="#ff8fa3"/>
    <path d="M19 60 C15 26 35 14 50 14 C66 14 85 26 81 60 C81 84 66 91 50 91 C34 91 19 84 19 60 Z" fill="#ff8fa3"/>
    <path d="M24 38 C38 29 62 29 76 38 M27 77 C40 85 60 85 73 77" stroke="#fff" stroke-width="5"/>
    <path d="M24 55 C34 45 66 45 76 55 C77 67 66 70 50 70 C34 70 23 67 24 55 Z" fill="#c98a5c"/>
    ${eye(40, 59, 6.5, 2, 0)}${eye(61, 59, 6.5, -2, 0)}<path d="M30 49 L47 55 M71 49 L54 55" stroke-width="5.500"/>`],
  micro: ['Micro 3000', '#f49a3f', `
    <rect x="33" y="76" width="34" height="30" fill="#7c858c"/><path d="M42 86 h16 M42 94 h16" stroke-width="3"/>
    <path d="M50 24 V13"/><circle cx="50" cy="9" r="5.500" fill="#d9344f"/>
    <path d="M22 17 q5 -5 0 -10 M78 17 q-5 -5 0 -10" stroke="#fff" stroke-width="3.500"/>
    <rect x="8" y="24" width="84" height="55" rx="9" fill="#e4e8eb"/><rect x="16" y="32" width="52" height="39" rx="6" fill="#2b2347"/>
    <ellipse cx="32" cy="47" rx="6.500" ry="8" fill="#7dffb0" stroke="none"/><ellipse cx="52" cy="47" rx="6.500" ry="8" fill="#7dffb0" stroke="none"/><circle cx="34" cy="48" r="3" fill="#2b2347" stroke="none"/><circle cx="54" cy="48" r="3" fill="#2b2347" stroke="none"/>
    <path d="M27 62 l5 4 5 -4 5 4 5 -4 5 4 5 -4" stroke="#7dffb0" stroke-width="3.500"/>
    <circle cx="80" cy="42" r="7" fill="#ffc940" stroke-width="3.500"/><path d="M80 42 l3 -4" stroke-width="3"/><rect x="74" y="55" width="12" height="6" rx="2" fill="#d9344f" stroke-width="3"/><rect x="74" y="65" width="12" height="6" rx="2" fill="#17999b" stroke-width="3"/>`],
  osso: ['Ossada', '#ea6178', `
    <path d="M14 104 C16 92 32 88 50 88 C68 88 84 92 86 104 Z" fill="#17999b"/>
    <path d="M21 52 C19 28 35 20 50 20 C66 20 81 28 79 52 C79 65 72 67 70 71 V84 C70 91 30 91 30 84 V71 C28 67 21 65 21 52 Z" fill="#fbf7ea"/>
    <ellipse cx="38" cy="56" rx="9.500" ry="10.500" fill="${K}"/><ellipse cx="62" cy="56" rx="9.500" ry="10.500" fill="${K}"/><circle cx="41" cy="57" r="3.500" fill="#fff" stroke="none"/><circle cx="60" cy="54" r="3.500" fill="#fff" stroke="none"/>
    <path d="M50 64 l-4 7 h8 z" fill="${K}" stroke-width="2"/><path d="M33 79 H67" stroke-width="3.500"/><path d="M41 74 V86 M50 75 V87 M59 74 V86" stroke-width="3"/>
    <path d="M24 41 C10 38 2 44 1 51 C12 55 24 51 32 43 Z" fill="#e0a500"/><path d="M19 43 C17 13 83 13 81 43 C64 34 36 34 19 43 Z" fill="#ffc940"/><circle cx="50" cy="20" r="4" fill="#e0a500" stroke-width="3"/><path d="M50 24 V36" stroke-width="3"/>`],
  ogra: ['Ogra Chique', '#ffcf55', `
    <path d="M8 104 C11 88 31 82 50 82 C69 82 89 88 92 104 Z" fill="#d9344f"/>
    <path d="M23 50 L3 42 L20 68 Z" fill="#4fae62"/><path d="M77 50 L97 42 L80 68 Z" fill="#4fae62"/>
    <circle cx="50" cy="16" r="13" fill="#7b4bd6"/><path d="M42 12 q8 -6 15 1" stroke="#b58cff" stroke-width="3"/>
    <path d="M21 52 C21 28 79 28 79 52 C81 76 70 90 50 90 C30 90 19 76 21 52 Z" fill="#6fd182"/>
    <path d="M22 46 C22 22 40 26 50 26 C60 26 78 22 78 46 C68 35 32 35 22 46 Z" fill="#7b4bd6"/>
    ${eye(38, 55, 8, 2, 2)}${eye(62, 55, 8, 2, 2)}<path d="M30 55 A8 8 0 0 1 46 55 Z" fill="#b58cff" stroke-width="3"/><path d="M54 55 A8 8 0 0 1 70 55 Z" fill="#b58cff" stroke-width="3"/><path d="M29 50 l-5 -4 M71 50 l5 -4" stroke-width="3"/>
    <path d="M37 72 Q44 67 50 71 Q56 67 63 72 Q50 85 37 72 Z" fill="#ff4d8d" stroke-width="3.500"/><path d="M39 72 l-1 -9 6 6 z" fill="#fff" stroke-width="2.500"/><path d="M61 72 l1 -9 -6 6 z" fill="#fff" stroke-width="2.500"/>
    <g fill="#fff" stroke-width="2.500"><circle cx="32" cy="90" r="4.500"/><circle cx="41" cy="94" r="4.500"/><circle cx="50" cy="95" r="4.500"/><circle cx="59" cy="94" r="4.500"/><circle cx="68" cy="90" r="4.500"/></g><circle cx="14" cy="70" r="4.500" fill="#fff" stroke-width="3"/><circle cx="86" cy="70" r="4.500" fill="#fff" stroke-width="3"/>`],
  gato: ['Gato Gatuno', '#1fb0b2', `
    <path d="M10 104 C13 90 32 84 50 84 C68 84 87 90 90 104 Z" fill="#fff"/><path d="M16 96 H84" stroke-width="6"/>
    <path d="M22 46 L17 12 L44 29 Z" fill="#756b96"/><path d="M78 46 L83 12 L56 29 Z" fill="#756b96"/><path d="M26 33 L24 22 L34 28 Z" fill="#ff8fa3" stroke="none"/><path d="M74 33 L76 22 L66 28 Z" fill="#ff8fa3" stroke="none"/>
    <ellipse cx="50" cy="56" rx="32" ry="29" fill="#756b96"/><ellipse cx="50" cy="69" rx="16" ry="11" fill="#b6aed0" stroke="none"/>
    <path d="M57 35 Q67 28 76 37" stroke-width="4.500"/><path d="M20 46 H80" stroke-width="5"/>
    <path d="M23 47 H47 C48 62 38 64 34 63 C27 62 23 56 23 47 Z" fill="${K}"/><path d="M77 47 H53 C52 62 62 64 66 63 C73 62 77 56 77 47 Z" fill="${K}"/><path d="M29 52 l6 -3 M60 52 l6 -3" stroke="#9fd3ff" stroke-width="3"/>
    <path d="M45 63 h10 l-5 5.500 z" fill="#ff8fa3" stroke-width="3"/><path d="M50 69 C50 76 60 78 65 70" stroke-width="3.500"/>
    <path d="M30 70 L10 65 M30 75 L12 79 M70 70 L90 65 M70 75 L88 79" stroke-width="3"/>`],
  et: ['ET Caipira', '#ffa9b8', `
    <path d="M10 104 C13 90 32 85 50 85 C68 85 87 90 90 104 Z" fill="#d9344f"/><path d="M30 89 V104 M50 87 V104 M70 89 V104 M14 97 H86" stroke="#ffe9a3" stroke-width="3"/>
    <path d="M50 92 C35 92 18 67 18 50 C18 32 34 28 50 28 C66 28 82 32 82 50 C82 67 65 92 50 92 Z" fill="#a4e86c"/>
    <ellipse cx="35" cy="58" rx="10" ry="14" fill="${K}" transform="rotate(-22 35 58)"/><ellipse cx="65" cy="58" rx="10" ry="14" fill="${K}" transform="rotate(22 65 58)"/><circle cx="33" cy="52" r="3.500" fill="#fff" stroke="none"/><circle cx="63" cy="52" r="3.500" fill="#fff" stroke="none"/>
    <path d="M43 79 Q50 83 57 78" stroke-width="3.500"/><path d="M57 78 L81 69" stroke="#24966a" stroke-width="3.500"/><path d="M79 73 l8 -7 -10 0 z" fill="#ffc940" stroke-width="2.500"/>
    <path d="M4 37 C20 25 80 25 96 37 C84 46 70 40 50 42 C30 40 16 46 4 37 Z" fill="#eebb45"/><path d="M29 33 C29 7 71 7 71 33 C60 38 40 38 29 33 Z" fill="#ffdc85"/><path d="M29 30 C42 36 58 36 71 30" stroke="#d9344f" stroke-width="6"/><path d="M40 15 l5 7 M56 13 l-3 8" stroke-width="2.500"/>`],
  galinha: ['Galinha Viking', '#4a94e6', `
    <path d="M8 104 C8 86 30 80 50 80 C70 80 92 86 92 104 Z" fill="#fff"/><path d="M26 94 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0" stroke-width="3"/>
    <path d="M25 56 C23 34 37 27 50 27 C63 27 77 34 75 56 C75 77 66 88 50 88 C34 88 25 77 25 56 Z" fill="#fff"/>
    <path d="M43 76 C37 90 47 95 50 86 C53 95 63 90 57 76 Z" fill="#d9344f" stroke-width="3.500"/>
    <path d="M36 65 L50 57 L64 65 L50 78 Z" fill="#f08a24"/><path d="M37 65 H63" stroke-width="3.500"/>
    ${eye(36, 54, 7, 2, 1)}${eye(64, 54, 7, -2, 1)}<path d="M25 43 L43 50 M75 43 L57 50" stroke-width="5.500"/>
    <path d="M27 33 C10 31 3 17 9 4 C15 16 25 18 35 21 Z" fill="#f7ecd2"/><path d="M73 33 C90 31 97 17 91 4 C85 16 75 18 65 21 Z" fill="#f7ecd2"/>
    <path d="M22 43 C22 14 78 14 78 43 C62 35 38 35 22 43 Z" fill="#a8b0b6"/><path d="M50 17 V36" stroke-width="3.500"/><circle cx="35" cy="31" r="3" fill="#ffc940" stroke-width="2.500"/><circle cx="65" cy="31" r="3" fill="#ffc940" stroke-width="2.500"/>`],
  cacto: ['Cacto Bravo', '#f5cf95', `
    <path d="M29 66 H18 C5 66 5 42 13 42 C20 42 18 53 24 53 H30 Z" fill="#24966a"/><path d="M71 58 H82 C95 58 95 28 87 28 C80 28 82 45 76 45 H70 Z" fill="#24966a"/>
    <path d="M27 84 V42 C27 13 73 13 73 42 V84 Z" fill="#43bd7c"/><path d="M38 25 V35 M62 27 V35 M50 22 V30" stroke="#a9efc6" stroke-width="3.500"/>
    <path d="M27 48 l-5 -2 M27 74 l-5 2 M73 72 l5 2" stroke-width="3"/>
    <g fill="#ff8fa3" stroke-width="3"><circle cx="49" cy="12" r="5"/><circle cx="63" cy="12" r="5"/><circle cx="51" cy="4" r="5"/><circle cx="61" cy="4" r="5"/><circle cx="56" cy="17" r="5"/></g><circle cx="56" cy="10" r="4.500" fill="#ffc940" stroke-width="3"/>
    ${eye(40, 52, 7, 2, 1)}${eye(60, 52, 7, -2, 1)}<path d="M29 41 L46 48 M71 41 L54 48" stroke-width="5.500"/>
    <rect x="37" y="65" width="26" height="11" rx="4" fill="#fff" stroke-width="3.500"/><path d="M45.500 65 V76 M54.500 65 V76" stroke-width="2.500"/>
    <path d="M25 88 H75 L71 106 H29 Z" fill="#d9731c"/><rect x="20" y="82" width="60" height="10" rx="4" fill="#f08a24"/>`],
};
export const AVN = Object.fromEntries(Object.entries(AV).map(([k, v]) => [k, v[0]]));
const AVS = Object.fromEntries(Object.entries(AV).map(([k, v]) => [k, `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${v[1]}"/>${G(4)}${v[2]}</g></svg>`]));
export const ava = (k, cls = '') => `<span class="ava ${cls}">${AVS[k] || AVS.vo}</span>`;

// ---------- porta ----------
const LEAF = `<svg viewBox="0 0 42 144" preserveAspectRatio="none">${G(4)}<path d="M2 142 V50 C2 20 18 3 40 2 V142 Z" fill="#9a6440"/><path d="M15 142 V18 M28 142 V6" stroke-width="2.500"/><path d="M2 52 L40 42 V54 L2 64 Z" fill="#6d6590" stroke-width="3"/><path d="M2 108 H40 V120 H2 Z" fill="#6d6590" stroke-width="3"/></g><g fill="#c9c3e0"><circle cx="9" cy="57" r="2.200"/><circle cx="22" cy="53.500" r="2.200"/><circle cx="9" cy="114" r="2.200"/><circle cx="22" cy="114" r="2.200"/></g>${G(4)}<circle cx="33" cy="86" r="6.500" stroke="#2a1e14" stroke-width="6.500"/><circle cx="33" cy="86" r="6.500" stroke="#ffc940" stroke-width="3"/></g></svg>`;
const FRAME = `<svg viewBox="0 0 140 172"><path d="M26 172 V76 C26 44 46 24 70 24 C94 24 114 44 114 76 V172 Z" fill="#0f0822"/><g class="peek"><circle cx="54" cy="98" r="7" fill="#ffe9a3"/><circle cx="72" cy="98" r="7" fill="#ffe9a3"/><circle cx="56" cy="99" r="3" fill="#0f0822"/><circle cx="74" cy="99" r="3" fill="#0f0822"/></g></svg>`;
const ARCH = `<svg viewBox="0 0 140 172">${G(4)}<path d="M6 170 V74 C6 30 36 5 70 5 C104 5 134 30 134 74 V170 H112 V76 C112 46 94 27 70 27 C46 27 28 46 28 76 V170 Z" fill="#8f88b0"/><path d="M6 100 H28 M6 134 H28 M112 100 H134 M112 134 H134 M9 60 L30 66 M131 60 L110 66 M24 30 L40 42 M116 30 L100 42" stroke-width="3"/><path d="M52 2 H88 L82 34 H58 Z" fill="#b2acd0"/><path d="M60 13 l8 3 M80 13 l-8 3" stroke-width="3.500"/><path d="M64 25 q6 -5 12 0" stroke-width="3"/></g><circle cx="65" cy="18.500" r="1.800" fill="${K}"/><circle cx="75" cy="18.500" r="1.800" fill="${K}"/></svg>`;
export const doorH = (cls = '', inside = '') => `<div class="gate ${cls}"><div class="g-in">${FRAME}</div>${inside ? `<div class="g-card">${inside}</div>` : ''}<div class="leaf l">${LEAF}</div><div class="leaf r">${LEAF}</div><div class="g-arch">${ARCH}</div></div>`;

// ---------- baú ----------
export const CHEST = `<svg class="chest" viewBox="0 0 160 134"><ellipse cx="80" cy="124" rx="70" ry="8" fill="#0006"/>${G(5)}<path class="ch-glow" d="M22 66 L4 6 M50 60 L42 -6 M80 58 V-12 M110 60 L118 -6 M138 66 L156 6" stroke="#ffe9a3" stroke-width="7"/><path d="M14 60 H146 V114 C146 121 142 124 136 124 H24 C18 124 14 121 14 114 Z" fill="#9a6440"/><path d="M14 60 H146 V74 H14 Z" fill="#3b2411"/><path d="M34 60 V124 M126 60 V124" stroke="#ffc940" stroke-width="9"/><path d="M29 60 V124 M39 60 V124 M121 60 V124 M131 60 V124" stroke-width="3"/><g class="ch-lid"><path d="M10 62 C8 24 34 12 80 12 C126 12 152 24 150 62 Z" fill="#b27748"/><path d="M34 62 C32 36 36 24 42 17 M126 62 C128 36 124 24 118 17" stroke="#ffc940" stroke-width="9"/><path d="M30 38 q3 -2 6 0" stroke-width="3"/>${eye(66, 42, 9, 2, 2, 4)}${eye(94, 42, 9, -2, 2, 4)}<path d="M54 27 L72 31 M106 27 L88 31" stroke-width="5"/></g><rect x="66" y="58" width="28" height="30" rx="6" fill="#ffc940"/><circle cx="80" cy="69" r="4.500" fill="${K}"/><path d="M80 70 V79" stroke-width="5"/></g></svg>`;

// ---------- versos do baralho ----------
export const BACK = {
  door: `<svg viewBox="0 0 80 108"><rect width="80" height="108" fill="#7c2f48"/><path d="M0 20 L20 0 M0 60 L60 0 M0 100 L80 20 M12 128 L80 60 M52 128 L80 100" stroke="#8f3b56" stroke-width="9"/>${G(3.5)}<rect x="7" y="7" width="66" height="94" rx="8" stroke="#ffc940" stroke-width="2.500"/><path d="M22 84 V48 C22 34 30 25 40 25 C50 25 58 34 58 48 V84 Z" fill="#9a6440"/><path d="M40 25 V84 M22 58 H58 M22 72 H58" stroke-width="2.500"/><circle cx="35" cy="65" r="2" fill="#ffc940" stroke-width="2"/><circle cx="45" cy="65" r="2" fill="#ffc940" stroke-width="2"/>${eye(33, 45, 4.5, 1, 1, 2)}${eye(47, 45, 4.5, 1, 1, 2)}</g></svg>`,
  loot: `<svg viewBox="0 0 80 108"><rect width="80" height="108" fill="#8a6a12"/><path d="M0 20 L20 0 M0 60 L60 0 M0 100 L80 20 M12 128 L80 60 M52 128 L80 100" stroke="#a07d1d" stroke-width="9"/>${G(3.5)}<rect x="7" y="7" width="66" height="94" rx="8" stroke="#ffe9a3" stroke-width="2.500"/><path d="M18 54 H62 V78 H18 Z" fill="#9a6440"/><path d="M18 54 C18 38 26 34 40 34 C54 34 62 38 62 54 Z" fill="#b27748"/><rect x="34" y="50" width="12" height="13" rx="3" fill="#ffc940"/><path d="M40 55 V59" stroke-width="3"/><path d="M40 28 V20 M26 31 L21 24 M54 31 L59 24" stroke="#ffe9a3"/></g></svg>`,
};

// ---------- eventos (200 x 160) ----------
export const EVART = {
  lua: `<ellipse cx="100" cy="82" rx="90" ry="70" fill="#4a3a86"/>${G(5)}<circle cx="112" cy="62" r="42" fill="#ffe9a3"/><circle cx="96" cy="48" r="7" fill="#f2c14e" stroke-width="3"/><circle cx="130" cy="78" r="9" fill="#f2c14e" stroke-width="3"/><circle cx="126" cy="44" r="4" fill="#f2c14e" stroke-width="3"/><path d="M30 146 C44 122 58 128 62 108 C58 92 50 84 46 70 L60 78 C64 72 74 72 78 78 L94 64 C92 80 92 92 86 104 C84 116 92 126 96 146 Z" fill="#756b96"/><path d="M58 90 l8 4 M84 86 l-7 6" stroke-width="4"/><path d="M66 104 Q74 98 84 100 L78 108 Z" fill="#d9344f" stroke-width="3.500"/><path d="M14 146 H186"/><path d="M150 146 V122 M142 130 L150 122 L158 130" stroke-width="4"/><path d="M26 34 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" fill="#fff" stroke-width="3"/></g>`,
  liquida: `<ellipse cx="100" cy="82" rx="90" ry="70" fill="#ffc940" opacity=".35"/>${G(5)}<path d="M52 28 H148"/><path d="M100 28 V16"/><path d="M64 28 L58 44 L42 52 L50 72 L60 68 V118 H104 V68 L114 72 L122 52 L106 44 L100 28 C94 40 70 40 64 28 Z" fill="#2f7fd6"/><path d="M72 88 l20 -20" stroke="#fff"/><circle cx="73" cy="71" r="4" stroke="#fff" stroke-width="4"/><circle cx="91" cy="86" r="4" stroke="#fff" stroke-width="4"/><path d="M112 88 L142 70 L176 96 L166 134 L122 136 Z" fill="#d9344f"/><circle cx="141" cy="84" r="5" fill="#f7ecd2" stroke-width="4"/><path d="M130 104 h10 l-7 20 M150 104 q9 0 9 10 q0 10 -8 10 q-7 0 -7 -10 q0 -10 6 -10" stroke="#fff"/><path d="M24 116 l5 9 10 1 -7 7 2 10 -10 -5 -9 5 2 -10 -7 -7 10 -1 z" fill="#ffc940" stroke-width="4"/></g>`,
  sexta: `<ellipse cx="100" cy="82" rx="90" ry="70" fill="#17999b" opacity=".3"/>${G(5)}<circle cx="66" cy="70" r="42" fill="#fff"/><path d="M66 70 L66 40 M66 70 L63 98" stroke-width="6"/><path d="M66 34 V30 M102 70 H106 M66 106 V110 M30 70 H26" stroke-width="4"/><circle cx="66" cy="70" r="4" fill="${K}"/><path d="M118 74 H160 L154 140 H124 Z" fill="#ffc940"/><path d="M160 86 C180 84 180 116 156 116" /><path d="M112 76 C108 60 124 54 130 60 C136 48 154 52 154 62 C168 60 170 76 160 80 C146 86 124 84 112 76 Z" fill="#fff"/>${eye(132, 102, 7, 2, -1)}${eye(149, 102, 7, 2, -1)}<path d="M130 118 Q141 128 150 117" stroke-width="4"/><path d="M20 134 q8 -8 16 0 t16 0 t16 0" stroke-width="4"/></g>`,
  traira: `<ellipse cx="100" cy="82" rx="90" ry="70" fill="#d9344f" opacity=".28"/>${G(5)}<path d="M26 98 C40 60 90 54 122 80 L156 56 C152 78 152 92 160 116 L124 102 C92 124 44 124 26 98 Z" fill="#9aa0a6"/><path d="M70 68 C78 50 98 48 106 66" fill="#6b7278"/><path d="M26 98 L52 92 L48 98 L56 100 L50 105 Z" fill="#fff" stroke-width="3.500"/>${eye(60, 84, 9, 2, 1, 4)}<path d="M48 70 L70 77" stroke-width="6"/><path d="M88 84 q6 10 0 20 M102 86 q5 9 0 16" stroke-width="3.500"/><g transform="rotate(28 134 40)"><path d="M130 8 H140 L142 50 L135 60 L128 50 Z" fill="#dfe3e6" transform="rotate(180 135 34)"/><path d="M122 54 H148" stroke-width="7"/><path d="M135 56 V74" stroke-width="9"/><path d="M135 58 V72" stroke="#7b4bd6" stroke-width="4"/></g><path d="M30 40 L42 50 M54 26 L58 40 M22 128 q10 8 20 0" stroke-width="4"/></g>`,
  pagamento: `<ellipse cx="100" cy="82" rx="90" ry="70" fill="#57d98a" opacity=".35"/>${G(5)}<path d="M36 62 L100 96 L164 62 V128 C164 134 160 138 154 138 H46 C40 138 36 134 36 128 Z" fill="#dcaa74"/><g transform="rotate(-9 78 56)"><rect x="48" y="28" width="66" height="50" rx="4" fill="#57d98a"/><circle cx="81" cy="50" r="12" fill="#a9efc6" stroke-width="4"/></g><g transform="rotate(10 122 54)"><rect x="92" y="28" width="60" height="50" rx="4" fill="#24966a"/><circle cx="122" cy="50" r="11" fill="#57d98a" stroke-width="4"/></g><path d="M36 64 L100 104 L164 64 V128 C164 134 160 138 154 138 H46 C40 138 36 134 36 128 Z" fill="#f2c98a"/>${eye(82, 112, 7, 1, -2)}${eye(118, 112, 7, 1, -2)}<path d="M90 124 Q100 132 110 124" stroke-width="4"/><path d="M22 52 C8 44 8 30 18 24 M178 52 C192 44 192 30 182 24" stroke-width="4"/><circle cx="34" cy="26" r="9" fill="#ffc940" stroke-width="4"/><circle cx="168" cy="22" r="9" fill="#ffc940" stroke-width="4"/></g>`,
  vaquinha: `<ellipse cx="100" cy="82" rx="90" ry="70" fill="#ff8fa3" opacity=".35"/>${G(5)}<path d="M40 96 C36 62 70 52 104 54 C142 54 166 70 162 100 C160 118 146 126 140 126 L138 142 H122 V130 H82 V142 H66 L62 126 C50 122 42 112 40 96 Z" fill="#fff"/><path d="M96 54 C92 74 112 82 124 72 C130 66 128 58 122 55 Z" fill="${K}"/><path d="M146 116 C132 112 134 94 150 92" fill="#6b5a4c"/><path d="M162 84 C176 80 178 92 170 98" /><path d="M44 74 L30 66 L34 82 Z" fill="#ff8fa3"/><path d="M42 84 C28 84 22 94 26 108 C30 118 52 118 58 108 C62 96 56 86 42 84 Z" fill="#ff8fa3"/><circle cx="36" cy="100" r="2.500" fill="${K}" stroke-width="2"/><circle cx="48" cy="100" r="2.500" fill="${K}" stroke-width="2"/>${eye(54, 78, 7, -2, 1)}<path d="M80 60 H98" stroke-width="7"/><circle cx="92" cy="30" r="14" fill="#ffc940"/><path d="M92 23 V37" stroke-width="4"/><path d="M118 22 q8 -6 14 2 M66 30 q-6 -8 -14 -2" stroke-width="4"/></g>`,
  apagao: `<ellipse cx="100" cy="82" rx="92" ry="72" fill="#1c1533"/>${G(5)}<path d="M100 4 V34" stroke="#9aa0a6"/><path d="M88 34 H112 V46 H88 Z" fill="#9aa0a6"/><path d="M88 46 C68 58 70 88 100 90 C130 88 132 58 112 46 Z" fill="#5b5470"/><path d="M94 58 l12 12 M106 58 l-12 12" stroke="#fff" stroke-width="4"/></g><g><circle cx="34" cy="108" r="9" fill="#fff"/><circle cx="56" cy="108" r="9" fill="#fff"/><circle cx="37" cy="110" r="4" fill="${K}"/><circle cx="59" cy="110" r="4" fill="${K}"/><circle cx="96" cy="122" r="7" fill="#ffe9a3"/><circle cx="113" cy="122" r="7" fill="#ffe9a3"/><circle cx="94" cy="121" r="3" fill="${K}"/><circle cx="111" cy="121" r="3" fill="${K}"/><circle cx="146" cy="104" r="10" fill="#fff"/><circle cx="170" cy="104" r="10" fill="#fff"/><circle cx="142" cy="106" r="4" fill="${K}"/><circle cx="166" cy="106" r="4" fill="${K}"/></g>${G(4)}<g transform="rotate(-16 80 134)"><rect x="68" y="118" width="22" height="30" rx="3" fill="#f7ecd2"/></g><path d="M96 142 q14 6 26 -4 m-7 -2 l8 1 -2 8" stroke="#ffc940"/></g>`,
  blitz: `<ellipse cx="100" cy="82" rx="90" ry="70" fill="#2f7fd6" opacity=".3"/>${G(5)}<path d="M24 104 L176 84 V108 L24 128 Z" fill="#fff"/><path d="M40 102 L54 124 M76 97 L90 119 M112 92 L126 114 M148 88 L162 110" stroke="#d9344f" stroke-width="11"/><path d="M24 104 L176 84 V108 L24 128 Z"/><path d="M44 126 V146 M158 112 V146"/><path d="M72 66 C72 34 128 34 128 66 V84 L72 92 Z" fill="#f2c39b"/><path d="M62 56 C62 22 138 22 138 56 C120 46 80 46 62 56 Z" fill="#3a2d6b"/><path d="M58 58 C74 46 126 46 142 58 C130 64 70 64 58 58 Z" fill="${K}"/><path d="M100 28 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z" fill="#ffc940" stroke-width="3"/>${eye(88, 70, 6, 1, 1)}${eye(112, 70, 6, 1, 1)}<path d="M84 84 C92 76 108 76 116 80" stroke-width="7"/><path d="M34 44 a14 14 0 0 1 28 0 z" fill="#d9344f"/><path d="M30 44 H66"/><path d="M48 22 V16 M30 28 L24 24 M66 28 L72 24" stroke="#d9344f" stroke-width="4"/></g>`,
};

// ---------- ícones (24 x 24, uma cor) ----------
const P = {
  door: '<path d="M4 21V10a8 8 0 0 1 16 0v11zM12 2v19" fill="none" stroke="currentColor" stroke-width="2.600"/><circle cx="9" cy="13" r="1.500"/><circle cx="15" cy="13" r="1.500"/>',
  chest: '<path d="M3 11h18v9H3zM3 10c0-5 3-6 9-6s9 1 9 6z" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/><path d="M10 9h4v6h-4z"/>',
  sword: '<path d="M21 2l-1 6-9 9-4-4 9-9zM3.500 12.500l8 8-2 2-3-3-3 3-2-2 3-3-3-3z"/>',
  cards: '<rect x="3" y="6" width="11" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M9 3h9a3 3 0 0 1 3 3v11" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  help: '<path d="M8 13V5.500a1.700 1.700 0 0 1 3.400 0V11 4a1.700 1.700 0 0 1 3.400 0v7-5a1.700 1.700 0 0 1 3.400 0v9c0 4-2.500 7-6.500 7S6 20 4.500 17L2.800 13.300a1.600 1.600 0 0 1 2.700-1.600z"/>',
  run: '<circle cx="15" cy="4" r="2.600"/><path d="M4 11l4-4 5 1 2 4 4 1M12 9l-3 5 4 3-1 5M9 14l-2 3-4 1" fill="none" stroke="currentColor" stroke-width="2.700" stroke-linecap="round" stroke-linejoin="round"/>',
  boost: '<path d="M12 2l8 9h-5v4H9v-4H4zM9 17h6v2H9zM9 20.500h6V22H9z"/>',
  dagger: '<path d="M12 1l3 4v8h4v3h-5v6h-4v-6H5v-3h4V5z"/>',
  pass: '<path d="M6 21V9a1.700 1.700 0 0 1 3.400 0V4.500a1.700 1.700 0 0 1 3.400 0V9 5a1.700 1.700 0 0 1 3.400 0v4-2a1.700 1.700 0 0 1 3.300 0v8c0 4-3 7-6.500 7z"/>',
  coin: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.800"/><path d="M15 8.500c-1-1.200-6-1.500-6 1s6 2 6 4.500-5 2.500-6.200 1M12 5.500v13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  face: '<circle cx="12" cy="12" r="9.500" fill="none" stroke="currentColor" stroke-width="2.600"/><circle cx="8.500" cy="10" r="1.700"/><path d="M13.500 10h4" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><path d="M7.500 14.500h9c0 5-9 5-9 0z"/>',
  scroll: '<path d="M6 3h12v15a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h11M6 3v14M9.500 8h5M9.500 12h5" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>',
  q: '<path d="M7.500 8.500C7.500 2.500 17 3 17 8.500c0 4-5 3.500-5 7.500" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/><circle cx="12" cy="20.500" r="2.200"/>',
  sound: '<path d="M2 9h4l6-5v16l-6-5H2z"/><path d="M15.500 8.500q3 3.500 0 7M18.500 5.500q6 6.500 0 13" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/>',
  mute: '<path d="M2 9h4l6-5v16l-6-5H2z"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.700" stroke-linecap="round"/>',
  check: '<path d="M4 13l5.500 5.500L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  torch: '<path d="M12 1c4 4 5 6 5 8a5 5 0 0 1-10 0c0-2 2-3 2-5 1 1 2 1 3-3zM9 15h6l-1.500 8h-3z"/>',
  clock: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2.700"/><path d="M12 8.500V13l3 2M3 5l3-3M21 5l-3-3" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  up: '<path d="M12 2l9 10h-5v9H8v-9H3z"/>',
  skull: '<path d="M12 2c6 0 9 4 9 8.500 0 3-1.500 4.500-3 5.500v4c0 1-1 2-2 2H8c-1 0-2-1-2-2v-4c-1.500-1-3-2.500-3-5.500C3 6 6 2 12 2zM8.500 9A2.300 2.300 0 1 0 8.500 13.600 2.300 2.300 0 0 0 8.500 9zM15.500 9A2.300 2.300 0 1 0 15.500 13.600 2.300 2.300 0 0 0 15.500 9zM12 14l-1.500 2.500h3z" fill-rule="evenodd"/>',
  crown: '<path d="M2 6l5 5 5-8 5 8 5-5-2 14H4z"/>',
  link: '<path d="M10 14a4.500 4.500 0 0 0 6.500 0l3-3A4.600 4.600 0 0 0 13 4.500L11.500 6M14 10a4.500 4.500 0 0 0-6.500 0l-3 3A4.600 4.600 0 0 0 11 19.500l1.500-1.500" fill="none" stroke="currentColor" stroke-width="2.900" stroke-linecap="round"/>',
  hanger: '<path d="M12 9V7.500a2.700 2.700 0 1 0-2.700-2.700M12 9L2.500 16.500c-1 .8-.5 2.500 1 2.500h17c1.500 0 2-1.700 1-2.500z" fill="none" stroke="currentColor" stroke-width="2.700" stroke-linecap="round" stroke-linejoin="round"/>',
  book: '<path d="M12 6c-3-2.500-6-2.500-9-2v14c3-.5 6-.5 9 2 3-2.500 6-2.500 9-2V4c-3-.5-6-.5-9 2zM12 6v14" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/>',
  anger: '<path d="M3 10c4 0 6-2 6-6M15 4c0 4 2 6 6 6M21 14c-4 0-6 2-6 6M9 20c0-4-2-6-6-6" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"/>',
  // tipos de carta
  monster: '<path d="M4 3c0 3 1 4 3 5 3-1.500 7-1.500 10 0 2-1 3-2 3-5 3 4 3 7 1 10-.5 5-4 8-9 8s-8.500-3-9-8C1 10 1 7 4 3zM7 11l4 2-1.500 2.500C8 15 7 13.500 7 11zM17 11l-4 2 1.500 2.500C16 15 17 13.500 17 11z" fill-rule="evenodd"/>',
  praga: '<path d="M1 12C5 5 19 5 23 12 19 19 5 19 1 12zM12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2.200"/>',
  class: '<path d="M12 1l5 14c3 .4 5 1.200 5 2.500 0 2-4.500 3.500-10 3.500S2 19.500 2 17.500C2 16.200 4 15.400 7 15z"/>',
  race: '<circle cx="12" cy="8" r="5.500"/><path d="M2 22c0-5 4-8 10-8s10 3 10 8z"/>',
  mod: '<path d="M14 1L4 14h6l-2 9 11-14h-7z"/>',
  item: '<path d="M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4z"/>',
  shot: '<circle cx="10.500" cy="14.500" r="8.500"/><path d="M15.500 8.500l3-3M18 3l1.500-2M20.500 5.500L23 5M20 8l2 1.500" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  levelup: '<path d="M12 2l9 10h-5v9H8v-9H3z"/>',
  special: '<path d="M12 1l3.300 7 7.700.9-5.700 5.200 1.600 7.700L12 18l-6.900 3.800 1.600-7.700L1 8.900 8.700 8z"/>',
};
export const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${P[n] || P.special}</svg>`;

// ---------- cenário da mesa ----------
const brick = (x, y, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="19" rx="4" fill="${c}"/>`;
const torch = x => `<g transform="translate(${x} 0)"><circle class="t-glow" cx="0" cy="66" r="78" fill="url(#mt-glow)"/><path d="M-7 84 H7 L4 118 H-4 Z" fill="#6b4530" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M-13 78 H13 L9 90 H-9 Z" fill="#6d6590" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><g class="t-fire"><path d="M0 34 C12 48 14 58 11 68 C9 78 -9 78 -11 68 C-14 58 -6 54 -5 44 C-2 48 2 46 0 34 Z" fill="#f08a24" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M1 54 C6 61 7 66 5 71 C3 75 -4 75 -5 70 C-6 65 -1 63 1 54 Z" fill="#ffe08a"/></g></g>`;
export const SCENE = `<svg viewBox="0 0 390 270" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="mt-glow"><stop offset="0" stop-color="#ffb347" stop-opacity=".5"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs><rect width="390" height="270" fill="#33275f"/>${
  brick(14, 18, 48, '#3d2f70') + brick(70, 18, 38, '#2c2154') + brick(248, 14, 52, '#3d2f70') + brick(318, 22, 44, '#2c2154') + brick(-12, 44, 38, '#2c2154') + brick(92, 48, 52, '#3b2e6c') + brick(214, 44, 40, '#2b2052') + brick(288, 52, 46, '#3d2f70') + brick(352, 48, 50, '#2c2154') + brick(12, 92, 46, '#3b2e6c') + brick(66, 118, 40, '#2c2154') + brick(300, 112, 52, '#2c2154') + brick(-14, 142, 50, '#2c2154') + brick(46, 158, 44, '#3d2f70') + brick(282, 150, 40, '#3b2e6c') + brick(334, 144, 58, '#3d2f70') + brick(10, 184, 52, '#2b2052') + brick(306, 184, 46, '#2b2052')
}<path d="M0 0 H60 C34 14 14 34 0 60 Z M0 26 C14 22 26 12 32 0 M0 44 C22 36 40 20 48 0 M0 0 L42 26" fill="none" stroke="#7a6cb0" stroke-width="1.600" opacity=".7"/><path d="M0 214 H390 V270 H0 Z" fill="#1f1645"/><path d="M0 214 H390" stroke="#150d33" stroke-width="5"/><path d="M60 214 L30 270 M136 214 L124 270 M254 214 L266 270 M330 214 L360 270 M0 238 H390" stroke="#2f2462" stroke-width="3"/>${torch(40)}${torch(350)}</svg>`;
