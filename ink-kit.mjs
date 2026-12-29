// The drawing kit for story pictures and tokens. Every shape gets the same treatment: flat colour, a shadow
// on its lower right, a light upper left edge and a thick ink line. Units are pixels on a 900 by 720 card.
export const ink = '#2b1a1e'
export const c = {
  cream: '#fdeccb', white: '#fffaf0', red: '#e5514c', coral: '#f08a78', gold: '#f5b93a', teal: '#5fb5a0', blue: '#4d93c4', sky: '#9fd6ec',
  navy: '#34466e', green: '#7ab65a', leaf: '#4f8f4a', brown: '#a8683f', dark: '#6f4230', purple: '#8a67a8', grey: '#b9b2c4', steel: '#7f8aa0',
  night: '#3a2a4a', pink: '#f4b3c0', orange: '#ee8a3c', sand: '#ecd09a', black: '#3b3038', mint: '#bfe3cf', lilac: '#cdbbe6',
}
export const skin = ['#f9d4b2', '#ecb88e', '#c98a5c', '#8d5a3b']
let uid = 0
export const S = (d, fill, { w = 5, k = 7, hi = true, sh = true } = {}) => {
  const id = `s${uid++}`
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${
    sh ? `<path d="${d}" fill="#3a1230" opacity=".2"/><path d="${d}" fill="${fill}" transform="translate(${-k} ${-k * 0.9})"/>` : ''}${
    hi ? `<path d="${d}" fill="none" stroke="#fff" stroke-width="${k}" opacity=".3" transform="translate(${k * 0.55} ${k * 0.55})"/>` : ''}</g>${
    w ? `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>` : ''}`
}
const rrd = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}z` }
const soft = (w, h) => Math.max(1.5, Math.min(9, Math.min(w, h) * 0.12))
export const R = (x, y, w, h, r, f, o = {}) => S(rrd(x, y, w, h, r), f, { k: soft(w, h), w: Math.min(w, h) < 14 ? 3 : 5, ...o })
export const E = (x, y, rx, ry, f, o = {}) => S(`M${x - rx} ${y}a${rx} ${ry} 0 0 1 ${2 * rx} 0a${rx} ${ry} 0 0 1 ${-2 * rx} 0z`, f, { k: soft(rx * 2, ry * 2), w: Math.min(rx, ry) < 8 ? 3 : 5, ...o })
export const C = (x, y, r, f, o) => E(x, y, r, r, f, o)
export const flat = (x, y, w, h, f, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" opacity="${o}"/>`
export const dot = (x, y, r, f, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" opacity="${o}"/>`
export const P = (d, f, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`
export const L = (d, col = ink, w = 5, o = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`
// A thick line with an ink edge: arms, legs, pipes, cables.
export const T = (d, col, w = 20) => L(d, ink, w + 9) + L(d, col, w) + L(d, '#fff', w * 0.22, 0.28)
export const G = (x, y, s, b, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${Array.isArray(s) ? s.join(' ') : s})">${b}</g>`
export const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
export const text = (x, y, t, s, f = ink) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Rounded MT Bold, Helvetica, Arial" font-weight="800" font-size="${s}" fill="${f}">${t}</text>`
let seed = 5
export const reseed = (n) => { seed = n * 7919 % 2147483646 + 1 }
export const rnd = (a, b) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a)
const pick = (a) => a[Math.floor(rnd(0, a.length - 0.001))]

// People. The origin is the ground between the feet and an adult is 300 tall.
const hats = {
  chef: () => S('M-40 -276Q-74 -290 -66 -322Q-56 -350 -26 -342Q-8 -370 20 -350Q50 -360 62 -332Q72 -300 42 -278V-262H-40Z', c.white) + L('M-14 -290v-22M16 -290v-24', '#d9c9b0', 4),
  cap: (f = c.red) => S('M-53 -262Q-52 -304 0 -304Q52 -304 53 -262Z', f) + S('M20 -268Q70 -274 88 -254Q60 -250 16 -254Z', f) + C(0, -304, 5, f),
  hard: (f = c.gold) => S('M-56 -262Q-54 -308 0 -310Q54 -308 56 -262Z', f) + S('M-14 -308Q0 -320 14 -308V-264H-14Z', f) + R(-68, -268, 136, 13, 6, f),
  pilot: (f = c.navy) => S('M-60 -282Q-66 -318 0 -318Q66 -318 60 -282L52 -262H-52Z', f) + R(-53, -276, 106, 14, 3, c.black) + S('M-54 -262Q0 -276 54 -262Q34 -246 0 -246Q-34 -246 -54 -262Z', c.black) + S('M-24 -296L0 -290L24 -296L8 -282H-8Z', c.gold, { w: 3, k: 2 }) + C(0, -291, 8, c.gold),
  flat: (f = c.dark) => S('M-58 -262Q-66 -300 -4 -302Q58 -300 64 -264Q30 -274 -58 -262Z', f) + L('M-30 -290Q0 -276 20 -270', ink, 3, 0.5),
  straw: () => E(0, -262, 86, 17, c.sand) + S('M-44 -264Q-44 -312 0 -312Q44 -312 44 -264Z', c.sand) + S('M-45 -274H45V-262H-45Z', c.red, { w: 3 }),
  beanie: (f = c.red) => S('M-54 -256Q-56 -308 0 -308Q56 -308 54 -256Z', f) + R(-58, -268, 116, 20, 9, c.cream) + C(0, -312, 12, c.cream),
  band: (f = c.gold) => S('M-52 -266Q0 -290 52 -266L50 -250Q0 -274 -50 -250Z', f, { w: 4 }),
  headset: () => L('M-54 -236Q-54 -300 0 -300Q54 -300 54 -236', ink, 13) + L('M-54 -236Q-54 -300 0 -300Q54 -300 54 -236', c.steel, 5) + R(-66, -248, 20, 34, 9, c.black) + R(46, -248, 20, 34, 9, c.black) + L('M-56 -216Q-50 -194 -22 -196', ink, 5) + C(-20, -196, 6, c.black),
  party: () => S('M-26 -272L2 -340L30 -272Z', c.teal) + dot(0, -298, 5, c.gold) + dot(10, -282, 5, c.red) + C(2, -342, 8, c.gold),
  top: () => S('M-34 -270V-338H34V-270Z', c.black) + R(-56, -276, 112, 14, 6, c.black) + flat(-32, -290, 64, 10, c.red),
}
const hairs = {
  short: (h) => S('M-54 -232Q-62 -300 0 -300Q62 -300 54 -232Q48 -262 30 -268Q-6 -258 -34 -270Q-50 -258 -54 -232Z', h),
  side: (h) => S('M-54 -226Q-64 -304 6 -302Q64 -298 54 -230Q46 -262 20 -274Q-20 -254 -46 -264Q-52 -246 -54 -226Z', h),
  spiky: (h) => S('M-54 -234L-66 -272L-46 -272L-48 -302L-22 -290L-8 -316L12 -292L36 -306L40 -280L64 -280L54 -234Q46 -262 24 -266L4 -256L-16 -268L-36 -260Q-50 -254 -54 -234Z', h),
  bob: (h) => S('M-50 -200Q-70 -206 -62 -250Q-54 -304 2 -304Q60 -302 62 -248Q68 -206 50 -200Q48 -250 30 -270Q-10 -248 -44 -258Q-46 -226 -50 -200Z', h),
  long: (h) => S('M-54 -226Q-64 -304 6 -302Q64 -298 54 -230Q46 -262 20 -274Q-20 -254 -46 -264Q-52 -246 -54 -226Z', h) + S('M-52 -240Q-72 -200 -62 -150Q-44 -150 -44 -176Q-42 -206 -46 -240Z', h) + S('M52 -240Q72 -200 62 -150Q44 -150 44 -176Q42 -206 46 -240Z', h),
  curly: (h) => [[-52, -232, 19], [-50, -262, 20], [-30, -288, 21], [0, -298, 22], [30, -288, 21], [51, -262, 20], [53, -232, 18], [-14, -276, 17], [16, -276, 17]].map(([x, y, r]) => C(x, y, r, h, { k: 4 })).join(''),
  bald: (h) => S('M-54 -226Q-62 -254 -46 -262L-42 -234Z', h) + S('M54 -226Q62 -254 46 -262L42 -234Z', h) + L('M-22 -276q12 -8 26 -6', '#fff', 6, 0.6),
  buzz: (h) => S('M-51 -240Q-52 -290 0 -290Q52 -290 51 -240Q34 -268 0 -268Q-34 -268 -51 -240Z', h, { k: 4 }),
}
const back = {
  long: (h) => S('M-60 -250Q-76 -150 -44 -138H44Q76 -150 60 -250Z', h),
  bob: (h) => S('M-58 -250Q-72 -186 -44 -182H44Q72 -186 58 -250Z', h),
  bun: (h) => C(0, -312, 25, h), pony: (h) => S('M36 -280Q92 -290 84 -220Q80 -186 60 -180Q70 -230 36 -250Z', h),
  curly: (h) => C(-58, -210, 19, h) + C(58, -210, 19, h) + C(-54, -186, 17, h) + C(54, -186, 17, h),
}
const faces = {
  happy: () => L('M-28 -232q9 -12 18 0M10 -232q9 -12 18 0', ink, 5.5) + S('M-20 -212Q0 -204 20 -212Q18 -190 0 -190Q-18 -190 -20 -212Z', '#8c2a33', { w: 4, sh: false, hi: false }) + P('M-10 -196Q0 -202 10 -196Q4 -191 0 -191Q-6 -191 -10 -196Z', c.coral),
  smile: () => eyes() + L('M-15 -209Q0 -194 15 -209', ink, 5),
  grin: () => eyes() + S('M-20 -212Q0 -206 20 -212Q18 -192 0 -192Q-18 -192 -20 -212Z', '#fff', { w: 4, sh: false, hi: false }),
  shock: () => C(-18, -234, 13, '#fff', { w: 4 }) + C(18, -234, 13, '#fff', { w: 4 }) + dot(-17, -233, 4.5, ink) + dot(17, -233, 4.5, ink) + L('M-34 -258q12 -10 22 -5M34 -258q-12 -10 -22 -5', ink, 5) + E(0, -203, 9, 12, '#8c2a33', { w: 4 }),
  sad: () => eyes() + L('M-32 -248L-14 -256M32 -248L14 -256', ink, 5) + L('M-13 -200Q0 -212 13 -200', ink, 5),
  stern: () => eyes() + L('M-32 -254L-12 -246M32 -254L12 -246', ink, 6) + L('M-12 -204H12', ink, 5),
  sleepy: () => L('M-28 -230q9 8 18 0M10 -230q9 8 18 0', ink, 5.5) + E(0, -204, 8, 9, '#8c2a33', { w: 4 }),
  wink: () => dot(-19, -232, 6.5, ink) + dot(-17, -234, 2, '#fff') + L('M10 -232q9 -8 18 0', ink, 5.5) + L('M-13 -209Q2 -192 17 -211', ink, 5),
}
const eyes = () => dot(-19, -232, 6.5, ink) + dot(19, -232, 6.5, ink) + dot(-17, -234.5, 2.2, '#fff') + dot(21, -234.5, 2.2, '#fff')
const torso = 'M-32 -184Q-52 -180 -54 -150L-58 -76Q0 -66 58 -76L54 -150Q52 -180 32 -184Q0 -174 -32 -184Z'
const outfits = {
  shirt: (f) => S('M-18 -186L0 -168L18 -186L10 -194H-10Z', c.white, { w: 4, k: 2 }),
  tee: (f, a) => a ? flat(-54, -142, 108, 13, a, 0.9) + flat(-55, -112, 110, 13, a, 0.9) + S(torso, 'none', { sh: false, hi: false }) : '',
  suit: (f, a = c.red) => S('M-16 -186L0 -112L16 -186Z', c.white, { w: 4, k: 2 }) + S('M-6 -180H6L9 -134L0 -122L-9 -134Z', a, { w: 3, k: 2 }) + S('M-18 -188L-34 -160L-20 -152L0 -108L-10 -180Z', f, { w: 4 }) + S('M18 -188L34 -160L20 -152L0 -108L10 -180Z', f, { w: 4 }) + dot(6, -92, 4, ink),
  coat: (f, a = c.blue) => S('M-18 -188L0 -130L18 -188Z', a, { w: 4, k: 2 }) + L('M0 -130V-72', ink, 4) + S('M-20 -188L-32 -156L0 -126L-8 -180Z', c.white, { w: 4 }) + S('M20 -188L32 -156L0 -126L8 -180Z', c.white, { w: 4 }) + L('M20 -108h20', ink, 4),
  apron: (f, a = c.cream) => S('M-28 -158H28L30 -120Q48 -112 48 -70H-48Q-48 -112 -30 -120Z', a) + L('M-28 -158L-20 -186M28 -158L20 -186', ink, 5) + L('M-22 -104H22V-86H-22Z', ink, 3, 0.6),
  overalls: (f, a = c.blue) => S('M-30 -146H30V-116L58 -104V-72Q0 -62 -58 -72V-104L-30 -116Z', a) + T('M-28 -142L-32 -178', a, 8) + T('M28 -142L32 -178', a, 8) + dot(-26, -138, 4, c.gold) + dot(26, -138, 4, c.gold) + L('M-14 -128h28v18h-28z', ink, 3),
  vest: (f, a = c.orange) => S('M-32 -184Q-52 -180 -54 -150L-58 -76L-8 -72L-14 -176Z', a) + S('M32 -184Q52 -180 54 -150L58 -76L8 -72L14 -176Z', a) + L('M-54 -112L-12 -108M54 -112L12 -108', '#fff3b0', 9),
  uniform: (f, a = c.gold) => L('M0 -174V-72', ink, 4) + S('M-24 -188L-4 -166L-14 -196ZM24 -188L4 -166L14 -196Z', f, { w: 4, k: 2 }) + dot(8, -150, 3.5, a) + dot(8, -124, 3.5, a) + dot(8, -98, 3.5, a) + S('M-40 -158l12 -4l12 4q0 16 -12 22q-12 -6 -12 -22z', a, { w: 3, k: 2 }) + flat(-56, -86, 112, 11, ink),
  scrubs: (f) => S('M-16 -188L0 -158L16 -188L8 -194H-8Z', 'SKIN', { w: 4, k: 2 }) + L('M14 -128h26v20h-26z', ink, 3.5),
  dress: (f, a = c.white) => S('M-16 -187Q0 -166 16 -187L10 -194H-10Z', 'SKIN', { w: 4, k: 2 }) + N(5, (i) => dot(-32 + i * 16, -140 + (i % 2) * 20, 4, a, 0.9)),
}
export const steth = () => L('M-22 -186Q-24 -130 4 -128Q26 -130 24 -186', ink, 9) + L('M-22 -186Q-24 -130 4 -128Q26 -130 24 -186', c.steel, 4) + L('M4 -128V-108', ink, 7) + C(4, -100, 10, c.grey)
export function man(x, y, s = 1, o = {}) {
  const f = o.top ?? c.teal, sk = skin[o.skin ?? 0], h = o.hc ?? '#5b3524', hair = o.hair ?? 'short', legs = o.legs ?? c.navy
  const hand = (side, p, front) => {
    const [hx, hy] = p, sx = side * 42, sy = -166, bend = o.bend ?? 22, mx = (sx + hx) / 2 + side * bend, my = (sy + hy) / 2 + 12
    return T(`M${sx} ${sy}Q${mx} ${my} ${hx} ${hy}`, o.bare ? sk : o.sleeve ?? f, 22) + C(hx, hy, 14, sk, { k: 3 })
  }
  const sit = o.sit
  const lower = sit ? T('M-24 -84Q-30 -52 -40 -50V-8', legs, 27) + T('M24 -84Q30 -52 40 -50V-8', legs, 27) + S('M-62 2q0 -18 24 -18q14 0 14 18z', o.shoe ?? c.black) + S('M62 2q0 -18 -24 -18q-14 0 -14 18z', o.shoe ?? c.black)
    : o.skirt || o.fit === 'dress' ? T('M-20 -50V-10', sk, 15) + T('M20 -50V-10', sk, 15) + S('M-36 4q0 -18 22 -18q10 0 10 18zM36 4q0 -18 -22 -18q-10 0 -10 18z', o.shoe ?? c.red) + S('M-54 -96L-74 -34Q0 -20 74 -34L54 -96Z', o.skirt ?? f)
    : T('M-23 -80V-14', legs, 30) + T('M23 -80V-14', legs, 30) + S('M-52 4q0 -22 28 -22q18 0 18 22z', o.shoe ?? c.black) + S('M52 4q0 -22 -28 -22q-18 0 -18 22z', o.shoe ?? c.black)
  const fit = outfits[o.fit ?? 'tee'](f, o.trim).replaceAll('SKIN', sk)
  // Lettering on things held by someone facing left still has to read the right way round.
  const item = o.flip ? (o.item ?? '').replace(/<text x="(-?[\d.]+)"/g, (_, tx) => `<text transform="translate(${2 * tx} 0) scale(-1 1)" x="${tx}"`) : o.item ?? ''
  const front = (o.L && o.lf !== false ? hand(-1, o.L) : '') + (o.R && o.rf !== false ? hand(1, o.R) : '')
  const head = (back[o.bk ?? hair]?.(h) ?? '') + C(-54, -226, 11, sk, { k: 3 }) + C(54, -226, 11, sk, { k: 3 }) + S('M-52 -240Q-52 -290 0 -290Q52 -290 52 -240Q54 -180 0 -178Q-54 -180 -52 -240Z', sk) +
    dot(-34, -212, 11, '#ef7f6d', 0.45) + dot(34, -212, 11, '#ef7f6d', 0.45) + (o.beard ? S('M-52 -226Q-54 -168 0 -164Q54 -168 52 -226Q40 -212 22 -218Q0 -226 -22 -218Q-40 -212 -52 -226Z', o.beard) : '') +
    faces[o.face ?? 'happy']() + L('M-4 -220q5 6 9 0', ink, 4) + (o.tache ? S('M0 -214Q-14 -224 -32 -206Q-14 -200 0 -208Q14 -200 32 -206Q14 -224 0 -214Z', o.tache, { w: 4, k: 2 }) : '') + (hairs[hair]?.(h) ?? hairs.short(h)) +
    (o.specs ? C(-20, -232, 18, '#ffffff55', { w: 5, sh: false }) + C(20, -232, 18, '#ffffff55', { w: 5, sh: false }) + L('M-2 -234h4', ink, 5) : '') + (o.hat ? hats[o.hat](o.hatc) : '')
  const body = (o.L && o.lf === false ? hand(-1, o.L) : '') + (o.R && o.rf === false ? hand(1, o.R) : '') + (o.behind ?? '') + lower + S(torso, f) + fit + (o.over ?? '')
  return G(x, y, [s * (o.flip ? -1 : 1), s], (o.shadow === false ? '' : `<ellipse cx="4" cy="4" rx="70" ry="11" fill="${ink}" opacity=".25"/>`) + (!o.L ? hand(-1, [-54, -92]) : '') + (!o.R ? hand(1, [54, -92]) : '') + body +
    G(0, o.nod ?? 0, 1, head) + item + front + (o.top2 ?? ''), o.rot ?? 0)
}
// A bust for the coins.
export const bust = (o, bg, extra = '') => flat(0, 0, 300, 300, bg) + N(12, (i) => P(`M150 170L${150 + 320 * Math.cos(i * Math.PI / 6)} ${170 + 320 * Math.sin(i * Math.PI / 6)}L${150 + 320 * Math.cos((i + 0.5) * Math.PI / 6)} ${170 + 320 * Math.sin((i + 0.5) * Math.PI / 6)}Z`, '#fff', 0.13)) + extra + man(150, 404, 1.08, { shadow: false, ...o })
export const finish = (art, w = 900, h = 720) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .2 0 0 0 0 .1 0 0 0 0 .1 0 0 0 .5 -.16"/></filter><radialGradient id="vig" r=".78"><stop offset=".62" stop-color="#2b1024" stop-opacity="0"/><stop offset="1" stop-color="#2b1024" stop-opacity=".38"/></radialGradient></defs>${art}<rect width="${w}" height="${h}" fill="url(#vig)"/><rect width="${w}" height="${h}" filter="url(#grain)" opacity=".5"/></svg>`
