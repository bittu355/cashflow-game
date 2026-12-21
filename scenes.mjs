// Everyday landing scenes: what the card is about, drawn in the same screen-print palette as the harbour.
import sharp from 'sharp'
import { circle, grad, group, path, rect, repeat } from './poster-kit.mjs'

const ink = '#092d42',
  foam = '#fff4cf',
  gold = '#ffcd61',
  amber = '#e9a93b',
  coral = '#eb6640',
  brick = '#c85338',
  teal = '#217783',
  aqua = '#7dcbc3',
  leaf = '#2f7a62',
  lime = '#92b954',
  wood = '#ca8049',
  glass = '#2d7f8f',
  shade = '#0a364626'
let seed = 97
const rnd = (max) => (seed = (seed * 16807) % 2147483647) % max
const only = process.argv.slice(2)
async function paint(name, art) {
  if (only.length && !only.includes(name)) return
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 128" width="1440" height="384">${art}</svg>`
  await sharp(Buffer.from(svg)).webp({ quality: 90 }).toFile(`public/${name}.webp`)
}
const rr = (x, y, w, h, r, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const line = (points, c, w = 2) =>
  `<polyline points="${points}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const ring = (x, y, r, c, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`
const turn = (x, y, angle, body) => `<g transform="translate(${x} ${y}) rotate(${angle})">${body}</g>`
const label = (x, y, text, size, c, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Helvetica, Arial, sans-serif" font-weight="800" font-size="${size}" fill="${c}">${text}</text>`

// Backdrops share one horizon so the cards feel like one town.
const outdoors = (colors = ['#7fd3d6', '#fff0b8'], ground = '#79c08b', y = 104) =>
  `<defs>${grad('sky', colors)}</defs>` +
  rect(0, 0, 480, 128, 'url(#sky)') +
  path('M0 88Q70 64 150 82T300 76T480 70V128H0Z', '#2c7f7a40') +
  rect(0, y, 480, 128 - y, ground) +
  rect(0, y, 480, 3, shade)
const room = (wall = '#cdeae0', floor = '#d9a066', y = 98) =>
  rect(0, 0, 480, y, wall) + rect(0, y, 480, 128 - y, floor) + rect(0, y, 480, 3, shade)
const sun = (x, y, r = 18) => circle(x, y, r + 8, '#fff4cf55') + circle(x, y, r, foam)
const cloud = (x, y, s = 1) =>
  group(x, y, s, circle(0, 0, 8, foam) + circle(11, -5, 11, foam) + circle(24, 0, 8, foam) + rr(-6, 0, 36, 8, 4, foam))
const tree = (x, y, s = 1, c = leaf) =>
  group(
    x,
    y,
    s,
    rect(-3, -22, 6, 22, '#6b4a34') +
      circle(0, -34, 17, c) +
      circle(-12, -26, 11, c) +
      circle(12, -27, 12, c) +
      circle(5, -41, 7, '#ffffff1f'),
  )
const bush = (x, y, s = 1, c = leaf) =>
  group(x, y, s, circle(-9, -6, 8, c) + circle(0, -9, 10, c) + circle(10, -6, 8, c) + rect(-17, -6, 35, 6, c))
const pane = (x, y, w, h, c = glass) =>
  rect(x - 1.5, y - 1.5, w + 3, h + 3, foam) +
  rect(x, y, w, h, c) +
  rect(x + w / 2 - 0.75, y, 1.5, h, foam) +
  rect(x, y + h / 2 - 0.75, w, 1.5, foam)
const door = (x, y, w, h, c = ink) =>
  rect(x - 1.5, y - 1.5, w + 3, h + 1.5, foam) + rect(x, y, w, h, c) + circle(x + w - 3, y + h / 2, 1.3, gold)
// A gabled building standing on its baseline. Details are drawn in its own coordinates.
const home = (x, y, w, h, wall, roof, peak, details = '') =>
  group(
    x,
    y,
    1,
    rect(w * 0.7, -h - peak * 0.85, 9, peak * 0.7, brick) +
      rect(0, -h, w, h, wall) +
      rect(0, -h, w * 0.15, h, shade) +
      path(`M-7 ${-h}L${w / 2} ${-h - peak}L${w + 7} ${-h}Z`, roof) +
      rect(-7, -h - 1, w + 14, 3, ink) +
      details,
  )
const signpost = (x, y, text, c = coral, w = 48) =>
  group(
    x,
    y,
    1,
    rect(-1.5, -42, 3, 42, ink) + rr(-w / 2, -46, w, 19, 2, c) + rect(-w / 2, -46, w, 3, '#00000020') + label(0, -32.5, text, 8.5, foam),
  )
const car = (x, y, s, c) =>
  group(
    x,
    y,
    s,
    path('M-34 -8Q-34 -16 -24 -17L-16 -28Q-14 -31 -9 -31H12Q17 -31 20 -27L27 -17Q36 -16 36 -8V-2H-34Z', c) +
      path('M-13 -27H-1V-18H-19ZM3 -27H12L19 -18H3Z', '#c6edf0') +
      circle(-20, -2, 7, ink) +
      circle(-20, -2, 3, '#9fb6bd') +
      circle(22, -2, 7, ink) +
      circle(22, -2, 3, '#9fb6bd') +
      rect(32, -13, 4, 3, gold),
  )
const coin = (x, y, r = 7) =>
  circle(x, y, r, amber) + circle(x, y, r - 1.3, gold) + label(x, y + r * 0.42, '$', r * 1.25, '#b9791e')
const coins = (x, y, n, w = 18) =>
  repeat(n, (i) => rr(x - w / 2, y - 4.5 - i * 4.5, w, 4.5, 2.2, i % 2 ? amber : gold)) +
  rr(x - w / 2 + 2, y - n * 4.5 + 0.8, w - 4, 1.4, 0.7, '#fff1b8')
const note = (x, y, w = 38, h = 18, c = '#58ad88') =>
  rr(x, y, w, h, 2, c) + rr(x + 2, y + 2, w - 4, h - 4, 1.5, '#ffffff30') + circle(x + w / 2, y + h / 2, h * 0.27, '#ffffff70')
const crate = (x, y, w, h, c = '#d9a066') =>
  rect(x, y - h, w, h, c) + rect(x, y - h, w, h * 0.14, '#00000018') + rect(x + w / 2 - 2.5, y - h, 5, h * 0.55, '#f3d9a8')
const plant = (x, y, s = 1) =>
  group(
    x,
    y,
    s,
    path('M0 -12Q-16 -22 -10 -36Q-2 -26 0 -12M0 -12Q16 -20 12 -36Q2 -27 0 -12M0 -12Q-3 -30 2 -42Q7 -28 0 -12', leaf) +
      path('M-7 0L-9 -13H9L7 0Z', coral),
  )

await paint(
  'payday',
  room('#bfe3dc', '#c98a55') +
    group(
      44,
      12,
      1,
      rr(0, 0, 74, 76, 4, foam) +
        rr(0, 0, 74, 17, 4, coral) +
        rect(0, 9, 74, 8, coral) +
        circle(17, 1, 3, ink) +
        circle(57, 1, 3, ink) +
        repeat(4, (r) => repeat(6, (c) => rr(7.5 + c * 10.2, 24 + r * 12.5, 8, 8.5, 1.5, '#dfe9d7'))) +
        ring(42.1, 53.2, 9, coral, 2.6),
    ) +
    turn(
      168,
      20,
      -4,
      rr(4, 5, 118, 88, 4, shade) +
        rr(0, 0, 118, 88, 4, '#fffdf3') +
        rect(0, 0, 118, 19, teal) +
        label(59, 13.5, 'PAY SLIP', 10, foam) +
        repeat(4, (i) => rr(10, 28 + i * 9.5, 56, 3.6, 1.8, '#b9cfc8') + rr(80, 28 + i * 9.5, 28, 3.6, 1.8, '#b9cfc8')) +
        rr(10, 67, 98, 14, 3, gold) +
        label(59, 77.5, 'NET PAY  $', 9, ink),
    ) +
    turn(322, 76, -10, note(0, 0, 54, 26)) +
    turn(334, 80, 4, note(0, 0, 54, 26, '#6cc09a')) +
    coins(410, 112, 5) +
    coins(432, 112, 8) +
    coins(454, 112, 3) +
    coin(386, 108, 8),
)

await paint(
  'deals',
  room('#f5dfae', '#a9693f', 94) +
    rr(318, 10, 142, 60, 4, foam) +
    rect(322, 14, 134, 52, '#8fd6d9') +
    repeat(7, (i) => rect(326 + i * 18, 66 - [22, 36, 28, 44, 18, 32, 24][i], 15, [22, 36, 28, 44, 18, 32, 24][i], [teal, coral, ink, amber][i % 4])) +
    rect(318, 66, 142, 6, foam) +
    rect(388, 10, 3, 60, foam) +
    group(
      38,
      104,
      1,
      rr(4, -52, 104, 56, 5, shade) +
        path('M0 -50V-60Q0 -64 5 -64H34L42 -56H96Q102 -56 102 -50Z', '#185f69') +
        rr(0, -54, 102, 54, 5, teal) +
        rr(13, -42, 76, 27, 3, foam) +
        label(51, -23, 'SMALL', 14, teal),
    ) +
    group(
      178,
      108,
      1,
      rr(5, -66, 122, 70, 7, shade) +
        `<path d="M40 -68V-78Q40 -84 46 -84H76Q82 -84 82 -78V-68" fill="none" stroke="${ink}" stroke-width="5"/>` +
        rr(0, -70, 122, 70, 7, amber) +
        rect(0, -44, 122, 5, '#b9791e') +
        rr(52, -49, 18, 14, 3, ink) +
        rr(22, -32, 78, 25, 3, foam) +
        label(61, -13.5, 'BIG', 16, '#b9791e'),
    ) +
    turn(150, 118, 30, rr(-22, -2, 44, 4, 2, ink) + rr(14, -3, 10, 6, 2, gold)),
)

await paint(
  'shares',
  rect(0, 0, 480, 128, '#0e3954') +
    rr(14, 10, 280, 96, 6, '#082638') +
    repeat(4, (i) => rect(24, 28 + i * 18, 260, 1, '#1d5673')) +
    path('M24 96L52 84 80 88 108 70 136 76 164 58 192 62 220 44 248 48 284 22V96Z', '#58ad8833') +
    line('24,96 52,84 80,88 108,70 136,76 164,58 192,62 220,44 248,48 284,22', '#7fe0a6', 3.2) +
    line('24,60 52,66 80,58 108,72 136,68 164,80 192,74 220,86 248,82 284,92', '#eb664099', 2) +
    circle(284, 22, 5, gold) +
    path('M262 14H290V42L280 32L266 46L258 38L272 24Z', gold) +
    rr(306, 10, 160, 96, 6, '#082638') +
    repeat(5, (i) => {
      const up = [1, 0, 1, 1, 0][i]
      return (
        rr(313, 17 + i * 17.5, 146, 14, 3, '#123f5c') +
        rr(319, 21 + i * 17.5, [30, 24, 28, 34, 26][i], 6, 2, foam) +
        path(up ? `M400 ${27 + i * 17.5}h10l-5 -8Z` : `M400 ${20 + i * 17.5}h10l-5 8Z`, up ? '#7fe0a6' : coral) +
        rr(418, 21 + i * 17.5, [34, 28, 36, 30, 32][i], 6, 2, up ? '#7fe0a6' : coral)
      )
    }) +
    rect(0, 112, 480, 16, '#1b5a70') +
    repeat(12, (i) => rr(20 + i * 38, 116, 26, 6, 3, '#0e3954')),
)

const bar = (x, y, s = 1) =>
  group(
    x,
    y,
    s,
    path('M0 0H58L50 -17H8Z', '#f2b63f') +
      path('M8 -17H50L46 -24H12Z', '#ffe08a') +
      path('M50 -17L58 0V-4L52 -17Z', '#c98a1e') +
      rr(22, -12, 14, 6, 2, '#ffe08a'),
  )
const spark = (x, y, s = 1) => group(x, y, s, path('M0 -9L2 -2L9 0L2 2L0 9L-2 2L-9 0L-2 -2Z', '#fff7d6'))
await paint(
  'gold',
  `<defs>${grad('sky', ['#0d3348', '#1e6468'])}</defs>` +
    rect(0, 0, 480, 128, 'url(#sky)') +
    `<ellipse cx="240" cy="104" rx="220" ry="18" fill="#ffcd6122"/>` +
    rect(0, 104, 480, 24, '#08283a') +
    bar(128, 104) +
    bar(190, 104) +
    bar(252, 104) +
    bar(159, 80) +
    bar(221, 80) +
    bar(190, 56) +
    coins(350, 104, 6, 22) +
    coins(378, 104, 9, 22) +
    coins(406, 104, 4, 22) +
    coin(64, 96, 11) +
    coin(88, 100, 9) +
    coin(40, 101, 8) +
    coin(336, 100, 8) +
    spark(214, 22, 1.2) +
    spark(300, 44, 0.8) +
    spark(108, 50, 0.9) +
    spark(420, 30, 0.7),
)

await paint(
  'bank',
  outdoors() +
    cloud(40, 24) +
    cloud(410, 18, 0.8) +
    tree(64, 104, 1.1) +
    tree(350, 104, 0.9) +
    rect(104, 44, 212, 60, '#f3e2b6') +
    path('M94 46L210 12L326 46Z', foam) +
    path('M118 42L210 16L302 42Z', '#f1d9a2') +
    label(210, 39, 'BANK', 12, ink) +
    rect(94, 44, 232, 5, ink) +
    repeat(6, (i) => rect(116 + i * 34.4, 51, 14, 45, '#fffaf0') + rect(116 + i * 34.4, 51, 4, 45, shade) + rect(113 + i * 34.4, 49, 20, 4, foam)) +
    rect(197, 66, 26, 34, ink) +
    rect(98, 96, 224, 4, foam) +
    rect(90, 100, 240, 4, '#f1d9a2') +
    turn(
      372,
      34,
      7,
      rr(4, 5, 92, 66, 3, shade) +
        rr(0, 0, 92, 66, 3, '#fffdf3') +
        `<rect x="5" y="5" width="82" height="56" fill="none" stroke="${amber}" stroke-width="2"/>` +
        label(46, 20, 'DEPOSIT', 9, ink) +
        rr(18, 27, 56, 3.5, 1.7, '#b9cfc8') +
        rr(24, 35, 44, 3.5, 1.7, '#b9cfc8') +
        path('M62 48L58 64L66 58L74 64L70 48Z', brick) +
        circle(66, 46, 9, coral) +
        circle(66, 46, 5.5, '#ffb199'),
    ),
)

await paint(
  'house',
  outdoors() +
    sun(420, 30, 15) +
    cloud(46, 26) +
    cloud(250, 16, 0.75) +
    home(348, 104, 84, 42, gold, teal, 22, pane(12, -32, 16, 16) + pane(54, -32, 16, 16) + door(35, -24, 13, 24)) +
    tree(318, 104, 1.05) +
    home(
      84,
      104,
      168,
      60,
      foam,
      brick,
      36,
      circle(84, -74, 8, foam) +
        circle(84, -74, 6, glass) +
        pane(16, -46, 26, 22) +
        pane(126, -46, 26, 22) +
        door(72, -36, 24, 36, teal) +
        rect(66, -3, 36, 3, '#d8c79a'),
    ) +
    path('M158 104H178L192 128H140Z', '#f3dfb0') +
    repeat(13, (i) => rect(4 + i * 6, 92, 3.4, 12, foam)) +
    rect(2, 96, 80, 2.5, foam) +
    bush(266, 104, 0.9) +
    signpost(292, 106, 'FOR SALE', coral, 52),
)

const unit = (x, wall, roof) =>
  group(
    x,
    104,
    1,
    rect(0, -56, 60, 56, wall) +
      rect(0, -56, 8, 56, shade) +
      path('M-3 -56L30 -78L63 -56Z', roof) +
      rect(-3, -57, 66, 3, ink) +
      pane(9, -48, 15, 15) +
      pane(36, -48, 15, 15) +
      pane(36, -24, 15, 15) +
      door(10, -26, 14, 26, ink) +
      rect(6, -2, 22, 2, '#d8c79a'),
  )
await paint(
  'townhomes',
  outdoors(['#86d4d2', '#ffeeb4']) +
    sun(60, 30, 14) +
    cloud(360, 22, 0.9) +
    tree(64, 104, 1) +
    unit(104, '#e88053', ink) +
    unit(164, gold, teal) +
    unit(224, foam, brick) +
    unit(284, aqua, ink) +
    rect(96, 104, 256, 3, '#d8c79a') +
    tree(382, 104, 1.15) +
    signpost(430, 106, 'TO LET', teal, 46) +
    bush(18, 104, 0.9),
)

await paint(
  'apartments',
  outdoors(['#7fd3d6', '#fff0b8'], '#8a9aa0') +
    rect(0, 112, 480, 16, '#55666e') +
    repeat(8, (i) => rect(10 + i * 62, 119, 30, 2.5, foam)) +
    cloud(390, 20) +
    tree(40, 104, 1.1) +
    rect(318, 44, 116, 60, teal) +
    rect(314, 40, 124, 5, ink) +
    repeat(3, (r) => repeat(4, (c) => rect(328 + c * 26, 52 + r * 17, 14, 10, r === 1 && c === 2 ? gold : '#bfe9ef'))) +
    rect(78, 20, 212, 84, '#f3c98a') +
    rect(78, 20, 28, 84, shade) +
    rect(72, 15, 224, 6, ink) +
    repeat(4, (r) =>
      repeat(6, (c) => rect(90 + c * 33, 28 + r * 18, 18, 11, (r * 5 + c) % 7 === 3 ? gold : glass) + rect(87 + c * 33, 39 + r * 18, 24, 3, ink)),
    ) +
    rect(160, 82, 48, 22, foam) +
    rect(154, 78, 60, 5, coral) +
    rect(172, 86, 24, 18, ink) +
    tree(302, 104, 0.85) +
    car(420, 124, 0.9, coral),
)

await paint(
  'garages',
  outdoors(['#86d4d2', '#ffeeb4'], '#8a9aa0') +
    cloud(60, 20) +
    cloud(330, 26, 0.8) +
    tree(452, 104, 1) +
    rect(24, 38, 400, 66, '#e9dcbc') +
    rect(18, 32, 412, 8, ink) +
    repeat(5, (i) => {
      const x = 34 + i * 78
      const open = i === 3
      return (
        rect(x - 2, 48, 68, 56, '#c9b98f') +
        rect(x, 50, 64, 54, open ? '#0c2f40' : [teal, coral, '#3b7f90', amber, teal][i]) +
        (open ? rect(x, 50, 64, 12, coral) : repeat(6, (j) => rect(x, 57 + j * 8, 64, 1.5, '#00000026'))) +
        circle(x + 32, 44, 6.5, foam) +
        label(x + 32, 47.3, String(i + 1), 9, ink) +
        (open ? '' : rr(x + 27, 96, 10, 3, 1.5, foam))
      )
    }) +
    car(300, 104, 0.82, gold) +
    rect(0, 116, 480, 12, '#6f8087'),
)

await paint(
  'land',
  `<defs>${grad('sky', ['#7fd3d6', '#fff0b8'])}</defs>` +
    rect(0, 0, 480, 128, 'url(#sky)') +
    sun(404, 30, 16) +
    cloud(70, 22) +
    path('M0 74Q90 48 190 66T400 58T480 62V128H0Z', '#5fae84') +
    path('M0 92Q120 70 260 86T480 78V128H0Z', '#86c88f') +
    repeat(7, (i) => path(`M${-40 + i * 80} 128Q${60 + i * 62} 104 ${150 + i * 34} 84l6 0Q${78 + i * 62} 106 ${-22 + i * 80} 128Z`, '#6fb783')) +
    tree(30, 80, 0.7, '#2c6f5c') +
    tree(52, 82, 0.55, '#2c6f5c') +
    rect(396, 60, 30, 16, brick) +
    path('M392 60L411 48L430 60Z', ink) +
    repeat(4, (i) => {
      const [x, y] = [[120, 96], [226, 88], [330, 100], [180, 116]][i]
      return rect(x - 1.2, y - 20, 2.4, 20, '#6b4a34') + path(`M${x + 1} ${y - 20}h13l-4 4l4 4h-13Z`, coral)
    }) +
    line('120,80 226,72 330,84 180,100 120,80', '#fff4cfcc', 1.4) +
    group(
      270,
      122,
      1,
      rect(-26, -40, 3, 40, ink) + rect(23, -40, 3, 40, ink) + rr(-34, -62, 68, 30, 3, foam) + rr(-34, -62, 68, 11, 3, teal) + rect(-34, -56, 68, 5, teal) + label(0, -53.5, 'LAND', 8, foam) + label(0, -38, 'FOR SALE', 9.5, ink),
    ),
)

const awning = (x, y, w, c) =>
  repeat(Math.round(w / 10), (i) => path(`M${x + i * (w / Math.round(w / 10))} ${y}h${w / Math.round(w / 10)}v9q${-w / Math.round(w / 10) / 2} 6 ${-w / Math.round(w / 10)} 0Z`, i % 2 ? foam : c))
const shopfront = (x, w, wall, c, sign, goods) =>
  group(
    x,
    104,
    1,
    rect(0, -72, w, 72, wall) +
      rect(0, -72, w, 5, ink) +
      rr(8, -64, w - 16, 14, 3, ink) +
      label(w / 2, -53.6, sign, 9, foam) +
      rect(8, -34, w - 34, 26, '#bfe9ef') +
      goods +
      door(w - 22, -34, 15, 34, c) +
      awning(4, -46, w - 8, c),
  )
const shops = (night) =>
  shopfront(14, 108, night ? '#28506a' : '#ffd9a0', coral, 'PIZZA', circle(30, -19, 9, gold) + circle(27, -21, 2, coral) + circle(33, -17, 2, coral) + circle(54, -19, 9, gold) + circle(56, -22, 2, coral)) +
  shopfront(126, 108, night ? '#21465f' : foam, teal, 'CAFE', rr(24, -26, 14, 14, 2, foam) + ring(40, -19, 4, foam, 2) + rr(52, -26, 14, 14, 2, foam) + ring(68, -19, 4, foam, 2)) +
  shopfront(238, 108, night ? '#28506a' : '#f6c7a5', amber, 'BAKERY', repeat(3, (i) => rr(18 + i * 20, -22, 16, 9, 4.5, wood))) +
  shopfront(350, 116, night ? '#21465f' : '#cfe9d6', brick, 'SANDWICHES', path('M20 -12h34l-17 -16Z', gold) + rect(20, -12, 34, 3, lime) + rr(60, -24, 18, 12, 3, wood))
await paint(
  'shops',
  outdoors(['#86d4d2', '#ffeeb4'], '#c9c2b0') +
    shops(false) +
    rect(0, 104, 480, 4, '#a39c8a') +
    rect(0, 118, 480, 10, '#8a9aa0') +
    rect(466, 44, 3, 60, ink) +
    circle(467.5, 42, 5, gold),
)

const washer = (x, y, c = '#eef4f1') =>
  group(
    x,
    y,
    1,
    rr(0, -50, 46, 50, 3, c) +
      rect(0, -50, 46, 10, '#b7c9c6') +
      circle(8, -45, 2.4, coral) +
      rr(18, -47.5, 22, 5, 2, ink) +
      circle(23, -20, 15, '#9fb6bd') +
      circle(23, -20, 12, '#2d7f8f') +
      path('M12 -18q5 -6 11 0t11 0v4a11 11 0 0 1 -22 0Z', '#8fd6d9') +
      circle(28, -25, 2.5, '#ffffff66'),
  )
await paint(
  'laundromat',
  room('#bfe3dc', '#d7cdb8', 104) +
    repeat(12, (i) => rect(i * 40, 104, 20, 24, i % 2 ? '#c7bca5' : '#e3dac6')) +
    rr(120, 8, 150, 22, 4, coral) +
    label(195, 23.5, 'LAUNDROMAT', 12, foam) +
    repeat(5, (i) => washer(22 + i * 52, 104, i === 2 ? '#fff4cf' : '#eef4f1')) +
    rect(18, 50, 266, 4, ink) +
    circle(100, 40, 3, '#ffffff99') +
    circle(108, 33, 4.5, '#ffffff99') +
    circle(118, 42, 2.5, '#ffffff99') +
    rr(300, 70, 96, 6, 2, wood) +
    rect(308, 76, 5, 28, ink) +
    rect(383, 76, 5, 28, ink) +
    rr(312, 58, 30, 12, 2, foam) +
    rr(346, 54, 30, 16, 2, aqua) +
    path('M408 104L414 76H456L462 104Z', amber) +
    rect(412, 76, 46, 4, '#b9791e') +
    path('M418 76q6 -12 14 -4q8 -10 16 4Z', foam) +
    repeat(3, (i) => circle(424 + i * 9, 34 + (i % 2) * 6, 4 + i, '#ffffffaa')),
)

await paint(
  'carwash',
  outdoors(['#86d4d2', '#ffeeb4'], '#8a9aa0') +
    cloud(40, 22) +
    rect(86, 24, 300, 12, coral) +
    rect(86, 20, 300, 6, ink) +
    label(236, 34, 'CAR WASH', 10, foam) +
    rect(92, 36, 12, 68, teal) +
    rect(368, 36, 12, 68, teal) +
    repeat(2, (i) =>
      group(
        132 + i * 196,
        0,
        1,
        rr(-13, 38, 26, 62, 13, i ? '#3b9bb0' : coral) + repeat(6, (j) => rect(-13, 44 + j * 10, 26, 4, foam)) + rect(-2, 36, 4, 4, ink),
      ),
    ) +
    car(232, 104, 1.25, gold) +
    repeat(16, (i) => circle(178 + ((i * 37) % 110), 54 + ((i * 23) % 34), 3 + (i % 4), '#ffffffcc')) +
    repeat(7, (i) => path(`M${168 + i * 22} 40l-4 12h3Z`, '#bfe9ef')) +
    rect(0, 116, 480, 12, '#6f8087') +
    path('M150 116h180l14 12h-208Z', '#9ed7df') +
    signpost(430, 106, 'OPEN', teal, 40),
)

const machine = (x, c, goods) =>
  group(
    x,
    104,
    1,
    rr(3, -82, 62, 84, 4, shade) + rr(0, -84, 62, 84, 4, c) + rr(6, -78, 36, 52, 2, '#0c2f40') + goods + rr(46, -76, 11, 16, 2, foam) + rr(47.5, -56, 8, 5, 1, ink) + rr(6, -20, 50, 12, 2, ink) + rr(10, -17, 42, 6, 1, '#1d5673'),
  )
await paint(
  'vending',
  room('#f5dfae', '#b9c7c2', 104) +
    repeat(12, (i) => rect(i * 40, 104, 20, 24, i % 2 ? '#a9b8b3' : '#c5d2cd')) +
    machine(40, coral, repeat(4, (r) => repeat(4, (c) => rr(9 + c * 8.4, -75 + r * 12.4, 6, 9, 1.5, [gold, lime, foam, aqua][(r + c) % 4])))) +
    machine(112, teal, repeat(4, (r) => repeat(5, (c) => rr(8.5 + c * 6.6, -75 + r * 12.4, 4.6, 10, 2.3, [coral, gold, '#bfe9ef'][(r + c) % 3])))) +
    machine(184, amber, repeat(9, (i) => circle(13 + (i % 3) * 11, -68 + Math.floor(i / 3) * 14, 5, [coral, teal, foam][i % 3]))) +
    group(
      290,
      104,
      1,
      rr(3, -88, 66, 90, 5, shade) +
        path('M0 0V-76L8 -90H58L66 -76V0Z', ink) +
        rr(9, -80, 48, 34, 3, '#3b9bb0') +
        path('M16 -54l10 -14l8 9l6 -6l10 11Z', gold) +
        circle(46, -72, 4, foam) +
        path('M4 -42H62L66 -30H0Z', coral) +
        rect(16, -41, 3, 9, foam) +
        circle(17.5, -42, 4, gold) +
        circle(40, -36, 3.5, lime) +
        circle(50, -36, 3.5, foam) +
        rr(22, -22, 22, 14, 2, '#1d5673'),
    ) +
    plant(400, 104, 1.5) +
    rr(430, 30, 34, 44, 3, foam) +
    label(447, 50, '25', 13, coral) +
    label(447, 63, 'CENTS', 6, ink),
)

await paint(
  'foodcart',
  outdoors(['#86d4d2', '#ffeeb4'], '#c9c2b0') +
    sun(60, 28, 14) +
    tree(26, 104, 1.1) +
    tree(452, 104, 1.2) +
    cloud(380, 20, 0.9) +
    group(
      110,
      104,
      1,
      rect(70, -92, 3, 62, ink) +
        path('M-10 -58Q72 -108 154 -58Z', coral) +
        path('M22 -58Q46 -84 72 -92Q58 -80 56 -58ZM88 -58Q86 -80 72 -92Q98 -84 122 -58Z', foam) +
        circle(71.5, -93, 3, ink) +
        rr(4, -44, 136, 34, 4, teal) +
        rr(4, -48, 136, 7, 3, foam) +
        rr(16, -36, 60, 16, 3, foam) +
        label(46, -24.5, 'HOT FOOD', 8.5, teal) +
        circle(100, -27, 8, gold) +
        circle(120, -27, 8, lime) +
        circle(32, -8, 11, ink) +
        circle(32, -8, 4.5, '#9fb6bd') +
        circle(112, -8, 11, ink) +
        circle(112, -8, 4.5, '#9fb6bd') +
        rr(84, -52, 44, 6, 2, '#9fb6bd'),
    ) +
    group(
      316,
      104,
      1,
      rr(0, -70, 86, 70, 4, foam) +
        rect(0, -70, 86, 14, ink) +
        label(43, -59.5, 'COFFEE', 9, foam) +
        rect(10, -46, 66, 22, '#0c2f40') +
        awning(-4, -52, 94, amber) +
        rr(18, -40, 12, 14, 2, foam) +
        ring(32, -33, 3.5, foam, 1.8) +
        rr(48, -40, 12, 14, 2, foam) +
        ring(62, -33, 3.5, foam, 1.8) +
        rect(-2, -24, 90, 4, wood),
    ) +
    group(274, 104, 1, path('M-14 0L0 -34L14 0Z', ink) + rr(-9, -24, 18, 18, 2, foam) + rr(-6, -20, 12, 2.5, 1, coral) + rr(-6, -15, 12, 2.5, 1, ink) + rr(-6, -10, 8, 2.5, 1, ink)),
)

await paint(
  'startup',
  room('#cfe6ea', '#c98a55', 96) +
    rr(20, 10, 96, 56, 3, foam) +
    repeat(6, (i) => turn(32 + (i % 3) * 28, 20 + Math.floor(i / 3) * 24, [-4, 3, -2, 5, -3, 2][i], rr(0, 0, 20, 18, 1.5, [gold, aqua, '#ffb199', '#c6edf0', gold, lime][i]) + rr(3, 5, 12, 2, 1, '#00000030') + rr(3, 10, 9, 2, 1, '#00000030'))) +
    group(
      190,
      96,
      1,
      rr(-52, -62, 104, 60, 4, ink) +
        rr(-47, -57, 94, 50, 2, '#123f5c') +
        line('-38,-18 -20,-28 -4,-22 16,-40 36,-46', '#7fe0a6', 3) +
        path('M26 -52h14v14l-5 -5l-9 9l-4 -4l9 -9Z', gold) +
        path('M-64 -2H64L72 6H-72Z', '#9fb6bd') +
        rr(-14, 0, 28, 3, 1.5, '#6f8087'),
    ) +
    group(
      138,
      30,
      0.85,
      circle(0, 0, 15, '#fff1a8') + circle(0, 0, 21, '#fff1a833') + rr(-6, 12, 12, 9, 2, '#9fb6bd') + path('M-4 2q4 -8 8 0', 'none') + line('-4,6 0,-2 4,6', amber, 1.8) + repeat(5, (i) => turn(0, 0, -60 + i * 30, rect(-1, -31, 2, 7, gold))),
    ) +
    crate(300, 104, 44, 34) +
    crate(350, 104, 36, 26, '#e6b47a') +
    crate(308, 70, 30, 24, '#e6b47a') +
    group(410, 100, 1, rr(0, -64, 38, 68, 6, ink) + rr(3, -58, 32, 54, 3, foam) + repeat(9, (i) => rr(6 + (i % 3) * 9.5, -54 + Math.floor(i / 3) * 12, 7, 7, 2, [coral, teal, gold][i % 3])) + rr(13, -9, 12, 2.5, 1.2, ink)) +
    plant(30, 96, 1.1),
)

const sleeve = (c, cuff) => rr(-80, -11, 70, 22, 6, c) + rr(-18, -12, 12, 24, 3, cuff)
await paint(
  'partnership',
  room('#f5dfae', '#a9693f', 92) +
    rr(336, 8, 118, 46, 4, foam) +
    rect(340, 12, 110, 38, '#8fd6d9') +
    repeat(5, (i) => rect(345 + i * 21, 50 - [16, 28, 20, 32, 14][i], 17, [16, 28, 20, 32, 14][i], [teal, coral, ink, amber, teal][i])) +
    rect(393.5, 8, 3, 46, foam) +
    turn(
      330,
      66,
      -5,
      rr(4, 5, 104, 58, 3, shade) +
        rr(0, 0, 104, 58, 3, '#fffdf3') +
        label(52, 15, 'AGREEMENT', 8.5, ink) +
        repeat(3, (i) => rr(12, 22 + i * 8, 80, 3, 1.5, '#b9cfc8')) +
        line('14,50 26,46 34,51 46,45', teal, 1.8) +
        line('60,50 70,45 80,51 92,46', coral, 1.8),
    ) +
    turn(414, 104, -40, rr(-24, -2.5, 48, 5, 2.5, ink) + path('M24 -2.5l8 2.5l-8 2.5Z', gold)) +
    group(150, 84, 1.25, sleeve(teal, foam) + rr(-8, -9, 24, 18, 8, '#f2b98f')) +
    `<g transform="translate(212 84) scale(-1.25 1.25)">${sleeve(coral, foam) + rr(-8, -9, 26, 18, 8, '#d9976a')}</g>` +
    rr(160, 69, 42, 12, 6, '#e3a47a'),
)

await paint(
  'renovation',
  outdoors() +
    cloud(400, 22) +
    tree(440, 104, 1.1) +
    home(
      70,
      104,
      190,
      58,
      '#f3e2b6',
      '#7b8d93',
      34,
      path('M118 -70L150 -92L182 -70Z', '#3b9bb0') +
        repeat(3, (i) => rect(34 + i * 16, -76 + i * 3, 13, 5, brick)) +
        pane(20, -44, 26, 22) +
        rect(138, -46, 32, 26, '#0c2f40') +
        line('138,-46 170,-20', '#fff4cf99', 1.5) +
        line('170,-46 138,-20', '#fff4cf99', 1.5) +
        door(82, -36, 24, 36, teal),
    ) +
    group(
      268,
      104,
      1,
      rect(0, -96, 4, 96, wood) + rect(26, -96, 4, 96, wood) + repeat(8, (i) => rect(2, -88 + i * 11, 26, 3, wood)),
    ) +
    `<g transform="translate(266 104) rotate(-14)">${rect(-2, -96, 4, 0, wood)}</g>` +
    rr(318, 86, 46, 18, 3, coral) +
    rect(318, 92, 46, 3, '#00000022') +
    `<path d="M330 86q11 -14 22 0" fill="none" stroke="${ink}" stroke-width="3"/>` +
    path('M378 104L382 84H402L406 104Z', '#9fb6bd') +
    rect(380, 84, 24, 4, foam) +
    rect(388, 70, 3, 16, wood) +
    rr(384, 62, 11, 10, 2, teal) +
    repeat(3, (i) => rect(20 + i * 4, 98 - i * 3, 60, 3, wood)) +
    path('M300 104l7 -18l7 18Z', coral) +
    rect(301, 96, 12, 3, foam),
)

const bag = (x, y, w, h, c) =>
  group(
    x,
    y,
    1,
    `<path d="M${w * 0.28} ${-h}q${w * 0.22} ${-h * 0.42} ${w * 0.44} 0" fill="none" stroke="${ink}" stroke-width="3"/>` +
      path(`M0 0L${w * 0.06} ${-h}H${w * 0.94}L${w} 0Z`, c) +
      path(`M0 0L${w * 0.06} ${-h}H${w * 0.24}L${w * 0.2} 0Z`, '#00000020'),
  )
await paint(
  'shopping',
  room('#f6d7c3', '#c9b8a6', 104) +
    rr(20, 14, 120, 58, 4, foam) +
    label(80, 40, 'SALE', 26, coral) +
    label(80, 60, 'TODAY ONLY', 8.5, ink) +
    bag(160, 104, 62, 70, coral) +
    label(191, 76, '%', 26, foam) +
    bag(214, 104, 50, 52, teal) +
    bag(256, 104, 70, 82, gold) +
    path('M280 62l11 -22l11 22l-11 5Z', '#b9791e') +
    bag(322, 104, 44, 44, '#3b9bb0') +
    turn(
      386,
      70,
      -8,
      rr(3, 4, 76, 46, 5, shade) + rr(0, 0, 76, 46, 5, ink) + rect(0, 9, 76, 9, '#1d5673') + rr(8, 24, 18, 12, 2, gold) + repeat(3, (i) => rr(34 + i * 13, 34, 10, 3, 1.5, foam)),
    ) +
    turn(84, 84, 4, rr(0, 0, 30, 34, 2, '#fffdf3') + repeat(4, (i) => rr(4, 5 + i * 6, 22 - (i % 2) * 6, 2.4, 1, '#b9cfc8')) + rr(4, 28, 22, 3, 1, coral)),
)

await paint(
  'boat',
  `<defs>${grad('sky', ['#7fd3d6', '#fff0b8'])}${grad('tide', ['#5cc7b2', '#0a7881'])}</defs>` +
    rect(0, 0, 480, 128, 'url(#sky)') +
    sun(70, 30, 15) +
    cloud(370, 22) +
    rect(0, 70, 480, 22, 'url(#tide)') +
    repeat(30, (i) => rect((i * 53) % 480, 72 + ((i * 7) % 18), 14, 1.5, '#fff4cf66')) +
    rect(0, 90, 480, 38, '#c9c2b0') +
    rect(0, 90, 480, 3, shade) +
    repeat(12, (i) => group(i * 42, 12 + 9 * Math.sin((Math.PI * (i % 6)) / 5), 1, path('M0 0H12L6 14Z', [coral, gold, teal][i % 3]))) +
    line('0,12 42,17 84,21 126,21 168,17 210,12 252,12 294,17 336,21 378,21 420,17 462,12 480,12', ink, 1.2) +
    group(
      226,
      92,
      1,
      path('M-108 -30H74Q104 -30 118 -14L92 6H-84Q-104 -4 -108 -30Z', foam) +
        path('M-108 -30H74Q104 -30 118 -14L112 -9H-100Z', coral) +
        path('M-84 6H92L98 1H-90Z', ink) +
        path('M-28 -30L-12 -50H30L48 -30Z', ink) +
        path('M-20 -32L-9 -46H27L40 -32Z', '#bfe9ef') +
        rect(-84, -40, 3, 12, ink) +
        rr(-100, -30, 22, 16, 3, ink) +
        rect(-110, -16, 14, 4, '#9fb6bd'),
    ) +
    rect(136, 100, 180, 5, ink) +
    path('M316 100l40 8v4l-40 -7Z', ink) +
    circle(196, 110, 11, ink) +
    circle(196, 110, 4.5, '#9fb6bd') +
    circle(256, 110, 11, ink) +
    circle(256, 110, 4.5, '#9fb6bd') +
    turn(392, 52, 10, rr(0, 0, 62, 30, 4, gold) + circle(8, 15, 3, foam) + label(36, 20.5, 'SALE', 13, ink)) +
    line('392,66 372,84', ink, 1.4),
)

await paint(
  'travel',
  outdoors(['#74c9dc', '#ffe9b0'], '#c9c2b0') +
    sun(408, 32, 17) +
    cloud(60, 24, 1.1) +
    cloud(210, 44, 0.7) +
    group(
      250,
      30,
      1,
      `<g transform="rotate(-10)">` +
        path('M-46 0Q-46 -8 -34 -8H30Q48 -8 54 0Q48 8 30 8H-34Q-46 8 -46 0Z', foam) +
        path('M-10 -4L-30 -30H-18L12 -6ZM-10 4L-30 30H-18L12 6Z', '#9fb6bd') +
        path('M-40 -6L-52 -24H-44L-30 -8Z', coral) +
        repeat(6, (i) => circle(-18 + i * 9, -1, 2, glass)) +
        path('M42 -5Q50 -4 52 0H38Z', glass) +
        '</g>',
    ) +
    line('70,74 120,66 170,57 196,52', '#ffffffcc', 3) +
    group(
      92,
      104,
      1,
      `<path d="M22 -68V-80Q22 -86 28 -86H44Q50 -86 50 -80V-68" fill="none" stroke="${ink}" stroke-width="4"/>` +
        rr(0, -68, 72, 66, 7, coral) +
        rect(0, -50, 72, 4, '#00000022') +
        rect(0, -22, 72, 4, '#00000022') +
        circle(20, -34, 8, gold) +
        rr(40, -42, 22, 14, 2, foam) +
        rr(12, -2, 10, 5, 2, ink) +
        rr(50, -2, 10, 5, 2, ink),
    ) +
    group(176, 104, 1, rr(0, -44, 46, 42, 6, teal) + rect(0, -30, 46, 3, '#00000022') + `<path d="M14 -44v-9q0 -4 4 -4h10q4 0 4 4v9" fill="none" stroke="${ink}" stroke-width="3.2"/>` + rr(8, -2, 8, 4, 2, ink) + rr(30, -2, 8, 4, 2, ink)) +
    group(
      300,
      104,
      1,
      rect(6, -20, 4, 20, ink) + rect(110, -20, 4, 20, ink) + rr(0, -76, 120, 58, 4, ink) + label(60, -63, 'DEPARTURES', 8, gold) + repeat(4, (i) => rr(8, -56 + i * 9, 44, 5, 1.5, foam) + rr(58, -56 + i * 9, 24, 5, 1.5, '#9fb6bd') + rr(88, -56 + i * 9, 24, 5, 1.5, i === 1 ? coral : '#7fe0a6')),
    ),
)

const plate = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="5.5" fill="#fffdf3"/><ellipse cx="${x}" cy="${y}" rx="10" ry="3" fill="#e9eee6"/>`
const wine = (x, y, c = coral) =>
  path(`M${x - 6} ${y - 30}h12q0 12 -6 13q-6 -1 -6 -13Z`, '#ffffffaa') + path(`M${x - 5} ${y - 24}h10q-1 6 -5 7q-4 -1 -5 -7Z`, c) + rect(x - 0.8, y - 17, 1.6, 12, '#ffffffaa') + rr(x - 5, y - 6, 10, 2, 1, '#ffffffaa')
await paint(
  'dining',
  `<defs>${grad('sky', ['#27496b', '#b3616e', '#ffc47a'])}</defs>` +
    rect(0, 0, 480, 128, 'url(#sky)') +
    repeat(9, (i) => rect(i * 56, 74 - [30, 46, 24, 52, 34, 44, 22, 38, 48][i], 50, 60, ['#173a57', '#1d4666'][i % 2]) + repeat(4, (j) => rect(i * 56 + 8 + (j % 2) * 22, 74 - [30, 46, 24, 52, 34, 44, 22, 38, 48][i] + 8 + Math.floor(j / 2) * 13, 9, 7, (i + j) % 3 ? '#2a5b7e' : gold))) +
    rect(0, 74, 480, 54, '#7d3f3a') +
    rect(0, 74, 480, 3, '#00000030') +
    repeat(16, (i) => group(i * 32, 6 + 7 * Math.sin((Math.PI * (i % 8)) / 7), 1, circle(0, 4, 3.4, [gold, '#fff1a8', coral][i % 3]))) +
    line('0,8 64,13 128,13 192,8 256,8 320,13 384,13 448,8 480,8', ink, 1) +
    path('M96 128L120 88H360L384 128Z', foam) +
    path('M120 88H360L364 94H116Z', '#00000014') +
    plate(182, 108) +
    plate(298, 108) +
    wine(150, 104) +
    wine(330, 104, '#f2b63f') +
    rect(238, 84, 4, 20, '#fffdf3') +
    path('M240 72q5 6 0 12q-5 -6 0 -12Z', gold) +
    circle(240, 80, 9, '#ffcd6133') +
    rr(228, 102, 24, 4, 2, amber) +
    turn(396, 92, 8, rr(0, 0, 40, 28, 3, ink) + rr(4, 4, 32, 20, 2, '#fffdf3') + label(20, 14, 'BILL', 7.5, ink) + rr(9, 17, 22, 2.4, 1, coral)) +
    turn(44, 90, -8, rr(0, 0, 44, 22, 3, gold) + label(22, 14.5, 'TICKET', 7.5, ink) + circle(0, 11, 3.4, '#7d3f3a') + circle(44, 11, 3.4, '#7d3f3a')),
)

await paint(
  'clinic',
  outdoors(['#86d4d2', '#ffeeb4'], '#c9c2b0') +
    cloud(50, 22) +
    tree(40, 104, 1.1) +
    tree(440, 104, 1) +
    rect(96, 34, 250, 70, '#fffaf0') +
    rect(96, 34, 34, 70, shade) +
    rect(90, 28, 262, 8, teal) +
    rr(176, 6, 90, 26, 4, foam) +
    label(221, 24, 'CLINIC', 13, teal) +
    repeat(2, (i) => rect(112 + i * 172, 50, 46, 30, '#bfe9ef') + rect(134 + i * 172, 50, 2, 30, foam) + rect(112 + i * 172, 64, 46, 2, foam)) +
    rect(196, 58, 50, 46, '#bfe9ef') +
    rect(220, 58, 2, 46, foam) +
    rect(190, 52, 62, 6, coral) +
    circle(308, 22, 15, coral) +
    rect(304, 11, 8, 22, foam) +
    rect(297, 18, 22, 8, foam) +
    group(
      372,
      104,
      1,
      rect(18, -66, 4, 66, ink) +
        rr(0, -92, 40, 44, 6, foam) +
        path('M10 -82q10 -6 20 0q4 8 -2 16q-2 8 -5 10q-3 -2 -3 -8q0 6 -3 8q-3 -2 -5 -10q-6 -8 -2 -16Z', '#3b9bb0') +
        circle(16, -76, 2.5, '#ffffff99'),
    ) +
    rect(0, 116, 480, 12, '#8a9aa0'),
)

await paint(
  'carrepair',
  room('#d5dfe0', '#8a9aa0', 104) +
    rr(20, 10, 130, 24, 4, coral) +
    label(85, 27, 'AUTO REPAIR', 12, foam) +
    rect(0, 40, 480, 4, '#b7c9c6') +
    rect(196, 96, 8, 8, ink) +
    rect(276, 96, 8, 8, ink) +
    rect(168, 88, 146, 8, amber) +
    car(240, 88, 1.35, teal) +
    path('M262 62L290 40L296 46L276 66Z', '#3b9bb0') +
    circle(296, 54, 4, '#ffffffaa') +
    circle(306, 44, 6, '#ffffffaa') +
    circle(318, 52, 3.5, '#ffffffaa') +
    group(
      50,
      104,
      1,
      rr(0, -52, 70, 52, 3, coral) + repeat(4, (i) => rr(5, -47 + i * 12, 60, 9, 2, '#c85338') + rr(28, -44 + i * 12, 14, 3, 1.5, foam)) + circle(10, 2, 4, ink) + circle(60, 2, 4, ink),
    ) +
    repeat(3, (i) => `<ellipse cx="408" cy="${98 - i * 14}" rx="30" ry="9" fill="${ink}"/><ellipse cx="408" cy="${96 - i * 14}" rx="15" ry="4" fill="#3d5a66"/>`) +
    turn(350, 60, -35, rr(-3, -22, 6, 34, 3, '#9fb6bd') + path('M-9 -30a9 9 0 1 1 18 0l-5 0a4 4 0 1 0 -8 0Z', '#9fb6bd')) +
    `<ellipse cx="150" cy="116" rx="36" ry="5" fill="#3b9bb066"/>`,
)

await paint(
  'school',
  room('#f5dfae', '#c98a55', 96) +
    rr(20, 8, 200, 66, 4, wood) +
    rr(26, 14, 188, 54, 2, '#235e52') +
    label(72, 44, 'A B C', 16, '#fffdf3') +
    label(160, 44, '2 + 2', 15, gold) +
    rr(50, 54, 60, 3, 1.5, '#fffdf399') +
    rr(40, 70, 16, 4, 2, '#fffdf3') +
    group(
      262,
      100,
      1,
      `<path d="M18 -70q22 -22 44 0" fill="none" stroke="${ink}" stroke-width="5"/>` +
        rr(0, -72, 80, 76, 16, coral) +
        rr(10, -40, 60, 34, 8, '#c85338') +
        rr(26, -44, 28, 8, 4, gold) +
        rr(-8, -50, 12, 36, 6, '#c85338') +
        rr(76, -50, 12, 36, 6, '#c85338'),
    ) +
    group(376, 104, 1, rr(0, -12, 72, 12, 2, teal) + rr(4, -10, 64, 3, 1, foam) + rr(6, -24, 62, 12, 2, gold) + rr(10, -22, 54, 3, 1, foam) + rr(2, -36, 68, 12, 2, '#3b9bb0') + rr(6, -34, 60, 3, 1, foam) + circle(36, -46, 10, coral) + rect(35, -60, 2, 6, '#6b4a34') + path('M37 -58q8 -6 12 0q-6 4 -12 0Z', leaf)) +
    group(214, 104, 1, path('M-13 0L-15 -24H15L13 0Z', '#3b9bb0') + turn(-6, -24, -12, rect(-2, -30, 4, 30, gold) + path('M-2 -30L0 -37L2 -30Z', ink)) + turn(5, -24, 10, rect(-2, -26, 4, 26, coral) + path('M-2 -26L0 -33L2 -26Z', ink)) + turn(0, -24, 0, rect(-1.5, -22, 3, 22, lime))),
)

await paint(
  'moving',
  outdoors(['#86d4d2', '#ffeeb4'], '#8a9aa0') +
    cloud(30, 20) +
    home(360, 104, 110, 50, foam, brick, 26, pane(14, -38, 20, 18) + pane(76, -38, 20, 18) + door(46, -30, 18, 30, teal)) +
    tree(338, 104, 0.9) +
    group(
      40,
      104,
      1,
      rr(0, -74, 132, 64, 4, foam) +
        rect(0, -30, 132, 6, teal) +
        label(66, -44, 'MOVERS', 15, teal) +
        path('M132 -52H166L186 -30V-10H132Z', teal) +
        path('M140 -46H162L176 -30H140Z', '#bfe9ef') +
        rect(0, -12, 186, 5, ink) +
        circle(36, -4, 11, ink) +
        circle(36, -4, 4.5, '#9fb6bd') +
        circle(152, -4, 11, ink) +
        circle(152, -4, 4.5, '#9fb6bd'),
    ) +
    crate(238, 112, 40, 30) +
    crate(284, 112, 30, 24, '#e6b47a') +
    crate(244, 82, 28, 22, '#e6b47a') +
    plant(300, 88, 1) +
    rect(0, 116, 480, 12, '#6f8087'),
)

await paint(
  'baby',
  room('#f9dcd2', '#e3c7a6', 100) +
    repeat(9, (i) => circle(30 + i * 54, 20 + (i % 2) * 26, 3, '#ffffffaa')) +
    rr(336, 12, 110, 60, 4, foam) +
    rect(340, 16, 102, 52, '#bfe9ef') +
    cloud(366, 44, 0.8) +
    circle(420, 32, 9, gold) +
    rect(389.5, 12, 3, 60, foam) +
    line('136,0 136,22', ink, 1.4) +
    line('112,22 160,22', ink, 2) +
    repeat(3, (i) => line(`${116 + i * 20},22 ${116 + i * 20},${32 + (i % 2) * 6}`, ink, 1)) +
    path('M116 34l2 5l5 0l-4 3l2 5l-5 -3l-5 3l2 -5l-4 -3l5 0Z', gold) +
    circle(136, 44, 6, '#3b9bb0') +
    path('M156 36a7 7 0 1 0 6 10a6 6 0 0 1 -6 -10Z', coral) +
    group(
      70,
      104,
      1,
      rr(0, -62, 132, 8, 4, wood) +
        repeat(10, (i) => rr(4 + i * 13.6, -56, 5, 48, 2.5, '#e6b47a')) +
        rr(0, -12, 132, 8, 4, wood) +
        rect(2, -62, 6, 62, wood) +
        rect(124, -62, 6, 62, wood) +
        rr(14, -34, 104, 22, 8, '#bfe9ef') +
        circle(40, -38, 12, '#f2b98f') +
        path('M30 -44q10 -10 20 0q-10 -4 -20 0Z', '#6b4a34') +
        rr(52, -38, 62, 22, 9, foam),
    ) +
    group(248, 104, 1, circle(0, -16, 16, wood) + circle(0, -38, 12, wood) + circle(-9, -48, 5, wood) + circle(9, -48, 5, wood) + circle(0, -35, 5, '#f3d9a8') + circle(-4, -41, 1.5, ink) + circle(4, -41, 1.5, ink) + circle(0, -14, 8, '#f3d9a8') + circle(-15, -6, 6, wood) + circle(15, -6, 6, wood)) +
    repeat(3, (i) => {
      const [x, y] = [[286, 86], [312, 86], [299, 72]][i]
      return rr(x, y, 24, 14, 2, [coral, teal, gold][i]) + label(x + 12, y + 10.5, 'ABC'[i], 9, i === 2 ? ink : foam)
    }),
)

await paint(
  'downsized',
  room('#d5dfe0', '#9fb6bd', 100) +
    rr(24, 10, 150, 60, 3, foam) +
    repeat(7, (i) => rect(28, 14 + i * 8, 142, 5, '#bfe9ef')) +
    circle(368, 34, 15, foam) +
    circle(368, 34, 12.5, '#fffdf3') +
    line('368,34 368,25', ink, 2) +
    line('368,34 375,37', ink, 2) +
    rect(120, 78, 250, 8, wood) +
    rect(130, 86, 8, 42, '#8a5a3a') +
    rect(352, 86, 8, 42, '#8a5a3a') +
    rr(146, 30, 78, 44, 4, ink) +
    rr(151, 35, 68, 34, 2, '#1d3f55') +
    rect(180, 74, 10, 4, ink) +
    group(
      250,
      78,
      1,
      plant(18, -30, 1) +
        rr(42, -52, 26, 22, 2, '#fffdf3') +
        rr(46, -47, 18, 2.5, 1, '#b9cfc8') +
        rr(60, -44, 12, 16, 2, coral) +
        path('M0 0L-4 -34H84L80 0Z', '#d9a066') +
        path('M-4 -34H84L82 -26H-2Z', '#b9834f') +
        rr(28, -22, 24, 9, 4.5, '#b9834f'),
    ) +
    group(60, 128, 1, rr(0, -52, 44, 40, 8, teal) + rect(19, -14, 6, 14, ink) + rr(2, -4, 40, 5, 2.5, ink)) +
    rect(408, 26, 48, 74, '#6f8087') +
    rect(412, 30, 40, 70, '#3d5a66') +
    circle(446, 66, 2, gold) +
    rr(410, 10, 44, 13, 3, coral) +
    label(432, 20, 'EXIT', 9, foam),
)

const heart = (x, y, s, c) => group(x, y, s, path('M0 6Q-14 -4 -9 -12Q-4 -17 0 -10Q4 -17 9 -12Q14 -4 0 6Z', c))
await paint(
  'charity',
  room('#f5dfae', '#c98a55', 98) +
    repeat(12, (i) => group(i * 42, 6 + 8 * Math.sin((Math.PI * (i % 6)) / 5), 1, path('M0 0H12L6 13Z', [coral, gold, teal][i % 3]))) +
    line('0,6 42,11 84,14 126,14 168,11 210,6 252,6 294,11 336,14 378,14 420,11 462,6 480,6', ink, 1.2) +
    group(
      200,
      104,
      1,
      rr(-6, -84, 72, 10, 4, wood) +
        path('M0 -74H60Q66 -40 60 0H0Q-6 -40 0 -74Z', '#ffffff80') +
        path('M-1 -40H61Q63 -18 60 0H0Q-3 -18 -1 -40Z', '#ffcd6166') +
        coins(14, -2, 6, 16) +
        coins(32, -2, 8, 16) +
        coins(48, -2, 5, 16) +
        heart(30, -52, 1.3, coral),
    ) +
    coin(232, 12, 7) +
    coin(250, 4, 6) +
    group(
      38,
      104,
      1,
      rect(0, -8, 132, 6, wood) +
        rect(8, -2, 6, 26, '#8a5a3a') +
        rect(118, -2, 6, 26, '#8a5a3a') +
        crate(8, -8, 52, 30) +
        repeat(5, (i) => circle(16 + i * 9, -40 - (i % 2) * 4, 6, [coral, lime, gold][i % 3])) +
        crate(70, -8, 52, 26, '#e6b47a') +
        rr(76, -44, 20, 12, 6, wood) +
        rr(98, -42, 20, 10, 5, '#b9834f') +
        rr(86, -48, 6, 4, 2, foam),
    ) +
    group(
      340,
      16,
      1,
      rr(0, 0, 118, 70, 4, foam) +
        label(59, 18, 'COMMUNITY FUND', 9, teal) +
        rr(14, 28, 90, 12, 6, '#dfe9d7') +
        rr(14, 28, 62, 12, 6, coral) +
        heart(59, 56, 0.9, coral) +
        heart(36, 56, 0.6, gold) +
        heart(82, 56, 0.6, teal),
    ),
)

await paint(
  'inspection',
  outdoors(['#86d4d2', '#ffeeb4'], '#c9c2b0') +
    cloud(30, 22) +
    rect(40, 14, 240, 90, '#f3c98a') +
    rect(40, 14, 30, 90, shade) +
    rect(34, 8, 252, 8, ink) +
    repeat(2, (r) => repeat(3, (c) => rect(60 + c * 44, 26 + r * 26, 22, 16, glass) + rect(57 + c * 44, 42 + r * 26, 28, 3, ink))) +
    rect(206, 44, 54, 60, foam) +
    rect(212, 50, 42, 54, ink) +
    turn(218, 58, -3, rr(0, 0, 30, 24, 2, gold) + label(15, 11, 'NOTICE', 6, ink) + rr(5, 15, 20, 2.4, 1, ink)) +
    group(
      330,
      16,
      1,
      `<g transform="rotate(5)">` +
        rr(4, 6, 100, 100, 5, shade) +
        rr(0, 0, 100, 100, 5, wood) +
        rr(7, 10, 86, 84, 2, '#fffdf3') +
        rr(32, -6, 36, 14, 4, '#9fb6bd') +
        repeat(3, (i) => rr(14, 24 + i * 21, 15, 15, 3, i === 2 ? coral : '#58ad88') + rr(36, 28 + i * 21, 48, 3.5, 1.7, '#b9cfc8') + rr(36, 35 + i * 21, 32, 3, 1.5, '#dfe9d7')) +
        line('17,31 21,36 27,27', foam, 2.4) +
        line('17,52 21,57 27,48', foam, 2.4) +
        line('17.5,69.5 25.5,77.5', foam, 2.4) +
        line('25.5,69.5 17.5,77.5', foam, 2.4) +
        '</g>',
    ) +
    group(300, 112, 1, path('M-22 0Q-22 -24 0 -24Q22 -24 22 0Z', gold) + rr(-27, -3, 54, 6, 3, amber) + rect(-3, -27, 6, 8, amber)),
)

await paint(
  'blackout',
  `<defs>${grad('sky', ['#06182c', '#12314f'])}</defs>` +
    rect(0, 0, 480, 128, 'url(#sky)') +
    repeat(46, () => circle(rnd(480), rnd(40), 0.5 + rnd(8) / 10, foam)) +
    circle(420, 20, 12, '#fff4cf') +
    circle(426, 16, 11, '#0a2038') +
    shops(true) +
    rect(0, 28, 480, 80, '#06182ca6') +
    rect(0, 104, 480, 24, '#0a2538') +
    repeat(2, (i) => circle(66 + i * 224, 86, 15, '#ffcd6140') + circle(66 + i * 224, 86, 7, '#ffcd6170') + rect(64.5 + i * 224, 86, 3, 9, foam) + path(`M${66 + i * 224} 78q3.5 4 0 8q-3.5 -4 0 -8Z`, gold)) +
    path('M456 104L463 30H471L478 104Z', '#22455f') +
    rect(450, 40, 30, 3, '#22455f') +
    rect(452, 54, 28, 3, '#22455f') +
    path('M444 14h10l-5 12h8l-15 20l4 -14h-8Z', gold),
)

await paint(
  'delivery',
  outdoors(['#86d4d2', '#ffeeb4'], '#8a9aa0') +
    cloud(410, 20) +
    rect(14, 28, 190, 76, '#dfe9e6') +
    rect(14, 28, 26, 76, shade) +
    rect(8, 22, 202, 8, teal) +
    rr(60, 34, 100, 16, 3, teal) +
    label(110, 46, 'WAREHOUSE', 10, foam) +
    repeat(2, (i) => rect(50 + i * 70, 60, 54, 44, '#3d5a66') + repeat(4, (j) => rect(50 + i * 70, 67 + j * 9, 54, 1.5, '#00000030'))) +
    rect(40, 100, 150, 4, gold) +
    group(
      250,
      110,
      1,
      rr(0, -74, 128, 62, 4, foam) +
        rect(0, -32, 128, 6, coral) +
        path('M50 -58l14 9l14 -9v18l-14 9l-14 -9Z', wood) +
        path('M50 -58l14 9l14 -9l-14 -8Z', '#e6b47a') +
        rect(63, -49, 2, 18, '#8a5a3a') +
        path('M128 -54H164L186 -32V-12H128Z', coral) +
        path('M136 -48H160L176 -32H136Z', '#bfe9ef') +
        rect(0, -14, 186, 5, ink) +
        circle(34, -5, 11, ink) +
        circle(34, -5, 4.5, '#9fb6bd') +
        circle(152, -5, 11, ink) +
        circle(152, -5, 4.5, '#9fb6bd') +
        rect(182, -22, 5, 4, gold),
    ) +
    crate(212, 112, 28, 22) +
    rect(0, 116, 480, 12, '#6f8087') +
    repeat(8, (i) => rect(10 + i * 62, 121, 30, 2.5, foam)) +
    path('M452 116l8 -22l8 22Z', coral) +
    rect(454, 106, 12, 3, foam),
)

const dusk = (colors = ['#16264d', '#6d5388', '#f39a6b']) => `<defs>${grad('sky', colors)}</defs>` + rect(0, 0, 480, 128, 'url(#sky)')
const book = (x, y, w, c) => rr(x, y, w, 9, 2, c) + rr(x + 3, y + 2.5, w - 6, 2, 1, '#fffdf380')
await paint(
  'audit',
  rect(0, 0, 480, 96, '#12314f') +
    rect(0, 96, 480, 32, '#7a4a33') +
    rect(0, 96, 480, 3, '#00000033') +
    `<ellipse cx="150" cy="100" rx="120" ry="16" fill="#ffcd6122"/>` +
    group(60, 96, 1, rr(-16, -4, 32, 4, 2, ink) + rect(-2, -58, 4, 56, ink) + line('0,-58 18,-72', ink, 4) + path('M8 -84L40 -68L28 -56L-2 -72Z', coral) + path('M12 -66L32 -56L26 -50L8 -60Z', '#fff1a8')) +
    book(232, 87, 84, teal) +
    book(238, 78, 76, coral) +
    book(230, 69, 86, amber) +
    book(240, 60, 70, '#3b9bb0') +
    book(234, 51, 80, foam) +
    turn(
      110,
      50,
      -6,
      rr(3, 4, 96, 62, 3, '#00000030') +
        rr(0, 0, 96, 62, 3, '#fffdf3') +
        label(48, 16, 'TAX AUDIT', 9.5, ink) +
        repeat(4, (i) => rr(10, 24 + i * 8, 50, 3, 1.5, '#b9cfc8') + rr(66, 24 + i * 8, 20, 3, 1.5, i === 2 ? coral : '#b9cfc8')),
    ) +
    group(196, 78, 1, circle(0, 0, 19, '#bfe9ef66') + ring(0, 0, 19, ink, 4.5) + line('14,14 30,30', ink, 6) + label(0, 7, '%', 19, coral)) +
    group(
      352,
      104,
      1,
      rr(0, -72, 60, 76, 5, ink) + rr(6, -66, 48, 16, 2, '#7fe0a6') + label(50, -54.5, '-50%', 9, ink, 'end') + repeat(12, (i) => rr(6 + (i % 4) * 12.4, -44 + Math.floor(i / 4) * 13, 10, 10, 2, i === 11 ? coral : '#3d5a66')),
    ) +
    coins(440, 104, 3, 20) +
    coin(424, 100, 7),
)

await paint(
  'lawsuit',
  dusk() +
    path('M0 92Q120 70 240 86T480 78V128H0Z', '#1d3558') +
    rect(0, 104, 480, 24, '#16264d') +
    rect(40, 50, 190, 54, '#e9dcc4') +
    path('M30 52L135 18L240 52Z', '#f3e2b6') +
    rect(30, 50, 210, 5, ink) +
    repeat(6, (i) => rect(50 + i * 31, 57, 12, 40, '#fffaf0') + rect(50 + i * 31, 57, 3.5, 40, shade)) +
    rect(34, 97, 202, 4, '#f3e2b6') +
    rect(26, 101, 218, 4, '#d8c79a') +
    label(135, 44, 'COURT', 10, ink) +
    group(
      304,
      104,
      1,
      rect(-2, -84, 4, 84, gold) +
        rr(-18, -3, 36, 6, 3, gold) +
        line('-40,-74 40,-74', gold, 4) +
        circle(0, -84, 5, gold) +
        line('-40,-74 -52,-44', gold, 1.5) +
        line('-40,-74 -28,-44', gold, 1.5) +
        line('40,-74 28,-50', gold, 1.5) +
        line('40,-74 52,-50', gold, 1.5) +
        path('M-54 -44H-26Q-28 -32 -40 -32Q-52 -32 -54 -44Z', gold) +
        path('M26 -50H54Q52 -38 40 -38Q28 -38 26 -50Z', gold),
    ) +
    turn(410, 84, -32, rr(-9, -42, 18, 30, 4, wood) + rect(-11, -38, 22, 4, '#8a5a3a') + rect(-11, -20, 22, 4, '#8a5a3a') + rr(-3, -14, 6, 46, 3, '#8a5a3a')) +
    rr(372, 104, 70, 9, 3, wood) +
    rr(380, 98, 54, 7, 3, '#8a5a3a'),
)

await paint(
  'divorce',
  dusk(['#2a2a5e', '#b3616e', '#ffc47a']) +
    circle(240, 84, 30, '#fff1b0') +
    path('M0 96Q120 78 240 92T480 86V128H0Z', '#3b2f5e') +
    rect(0, 106, 480, 22, '#2a2350') +
    path('M232 106L224 128H256L248 106Z', '#51407a') +
    `<g transform="translate(150 106) rotate(-7)">${
      rect(0, -52, 70, 52, foam) + rect(0, -52, 12, 52, shade) + path('M-7 -52L70 -90V-52Z', brick) + rect(-7, -53, 77, 3, ink) + pane(16, -38, 20, 18) + rect(44, -28, 26, 28, ink) + path('M70 -90l-6 12l8 8l-7 10l6 9l-5 10l6 9l-4 10l4 12h6V-90Z', '#b3616e00')
    }</g>` +
    `<g transform="translate(262 106) rotate(7)">${
      rect(0, -52, 70, 52, foam) + path('M0 -90L77 -52H0Z', brick) + rect(0, -53, 77, 3, ink) + pane(36, -38, 20, 18) + rect(0, -28, 6, 28, ink) + rect(48, -74, 9, 16, brick)
    }</g>` +
    path('M228 12l10 16l-8 10l10 14l-7 12l8 12l-5 14l6 16h-8l-5 -14l5 -14l-8 -12l7 -12l-10 -14l8 -10l-8 -14Z', '#2a2350') +
    group(96, 122, 1, `<path d="M8 -30v-7q0 -4 4 -4h8q4 0 4 4v7" fill="none" stroke="${ink}" stroke-width="3"/>` + rr(0, -30, 32, 28, 5, teal) + rect(0, -20, 32, 3, '#00000022')) +
    group(352, 122, 1, `<path d="M8 -30v-7q0 -4 4 -4h8q4 0 4 4v7" fill="none" stroke="${ink}" stroke-width="3"/>` + rr(0, -30, 32, 28, 5, coral) + rect(0, -20, 32, 3, '#00000022')) +
    heart(240, 34, 0, coral),
)

const turbine = (x, y, s, a) =>
  group(
    x,
    y,
    s,
    path('M-2.5 0L-1.2 -70H1.2L2.5 0Z', foam) +
      repeat(3, (i) => turn(0, -70, a + i * 120, path('M-1.5 0Q-4 -22 0 -40Q3 -22 1.5 0Z', '#fffdf3'))) +
      circle(0, -70, 3, '#9fb6bd'),
  )
await paint(
  'windfarm',
  dusk(['#1c3a66', '#7b7fa8', '#ffc98a']) +
    circle(360, 76, 22, '#fff1b0') +
    `<defs>${grad('tide', ['#2f8c97', '#0b2f49'])}</defs>` +
    rect(0, 84, 480, 44, 'url(#tide)') +
    repeat(46, () => rect(rnd(480), 86 + rnd(40), 6 + rnd(18), 1.4, '#fff4cf44')) +
    turbine(70, 92, 0.75, 20) +
    turbine(150, 98, 1.05, 75) +
    turbine(250, 92, 0.8, 40) +
    turbine(330, 104, 1.25, 100) +
    turbine(430, 94, 0.85, 10) +
    group(205, 112, 1, path('M-26 -7H30L22 2H-20Z', ink) + rect(-10, -16, 20, 9, foam) + rect(-11, -18, 22, 3, coral) + rect(8, -26, 2, 10, ink) + path('M-38 3H34L10 5Z', '#fff4cf99')),
)

await paint(
  'airport',
  dusk(['#1c3a66', '#8c6f9a', '#ffc98a']) +
    path('M0 86Q120 66 240 80T480 72V128H0Z', '#274a70') +
    rect(0, 96, 480, 32, '#3d4f66') +
    repeat(8, (i) => rect(12 + i * 62, 110, 34, 3, foam)) +
    rect(0, 96, 480, 2, '#ffcd6166') +
    group(60, 96, 1, rect(-7, -52, 14, 52, '#e9dcc4') + path('M-18 -52H18L13 -70H-13Z', ink) + rect(-12, -66, 24, 9, '#7fe0a6') + rect(-1, -82, 2, 12, ink) + circle(0, -83, 2.5, coral)) +
    group(120, 96, 1, path('M0 0V-26Q40 -46 80 -26V0Z', '#b7c9c6') + rect(14, -22, 52, 22, '#3d5a66') + rect(0, -2, 80, 2, ink)) +
    group(
      300,
      94,
      1.15,
      path('M-70 -16Q-70 -26 -52 -26H38Q66 -24 72 -14Q66 -6 38 -6H-52Q-70 -6 -70 -16Z', foam) +
        path('M-66 -22L-82 -46H-68L-44 -24Z', coral) +
        path('M-20 -12H24L4 4H-12Z', '#9fb6bd') +
        repeat(7, (i) => circle(-34 + i * 11, -18, 2.6, glass)) +
        path('M52 -22Q64 -20 68 -15H48Z', glass) +
        rr(-2, -6, 20, 8, 4, ink) +
        rect(19, -14, 2.4, 24, ink) +
        circle(20, -2, 2.6, gold) +
        rect(-16, 2, 2, 8, ink) +
        circle(-15, 10, 3.6, ink) +
        rect(44, -6, 2, 12, ink) +
        circle(45, 8, 3, ink),
    ) +
    group(430, 96, 1, rect(-1.5, -40, 3, 40, foam) + path('M0 -40L26 -36L26 -30L0 -30Z', coral) + rect(8, -39, 5, 9, foam) + rect(18, -37.4, 4, 7, foam)),
)

const palm = (x, y, s = 1) =>
  group(
    x,
    y,
    s,
    path('M-3 0Q4 -24 -1 -50H3Q8 -24 3 0Z', '#6b4a34') +
      repeat(5, (i) => turn(1, -50, -70 + i * 35, path('M0 0Q18 -14 34 -2Q16 -6 0 0Z', '#2f7a62'))) +
      repeat(3, (i) => turn(1, -50, -150 + i * 30, path('M0 0Q18 -14 34 -2Q16 -6 0 0Z', '#236653'))),
  )
await paint(
  'hotel',
  dusk(['#1c3a66', '#8c6f9a', '#ffc98a']) +
    repeat(26, () => circle(rnd(480), rnd(34), 0.5 + rnd(6) / 10, foam)) +
    path('M0 92Q120 76 240 88T480 80V128H0Z', '#274a70') +
    rect(0, 104, 480, 24, '#1d3558') +
    rect(120, 16, 240, 88, '#f3e2b6') +
    rect(120, 16, 34, 88, shade) +
    rect(114, 10, 252, 8, ink) +
    rr(196, 2, 88, 17, 3, coral) +
    label(240, 15, 'HOTEL', 12, foam) +
    repeat(4, (r) => repeat(7, (c) => rect(134 + c * 31.5, 24 + r * 15.5, 17, 9.5, (r * 3 + c * 5) % 4 ? gold : '#3b6f8f') + rect(132 + c * 31.5, 33.5 + r * 15.5, 21, 2, ink))) +
    path('M196 86H284L292 78H188Z', coral) +
    rect(206, 86, 68, 18, ink) +
    rect(238.5, 86, 3, 18, gold) +
    rect(184, 104, 112, 4, foam) +
    palm(92, 104, 1) +
    palm(388, 104, 1.1) +
    palm(60, 108, 0.75) +
    car(424, 124, 0.85, teal) +
    repeat(5, (i) => circle(150 + i * 45, 110, 2.2, gold)),
)

await paint(
  'rail',
  dusk(['#16264d', '#6d5388', '#f39a6b']) +
    repeat(26, () => circle(rnd(480), rnd(30), 0.5 + rnd(6) / 10, foam)) +
    repeat(10, (i) => rect(i * 50 - 6, 78 - [26, 40, 20, 46, 30, 38, 18, 34, 44, 24][i], 46, 60, ['#1d3558', '#243f66'][i % 2]) + repeat(4, (j) => rect(i * 50 + (j % 2) * 20, 78 - [26, 40, 20, 46, 30, 38, 18, 34, 44, 24][i] + 7 + Math.floor(j / 2) * 12, 8, 6, (i + j) % 3 ? '#2f5580' : gold))) +
    rect(0, 78, 480, 6, ink) +
    repeat(7, (i) => path(`M${-10 + i * 74} 128V102Q${27 + i * 74} 76 ${64 + i * 74} 102V128Z`, '#0e1f3d')) +
    rect(0, 84, 480, 44, '#1b3154') +
    repeat(7, (i) => path(`M${-4 + i * 74} 128V104Q${27 + i * 74} 84 ${58 + i * 74} 104V128Z`, '#27507a')) +
    repeat(6, (i) => rect(20 + i * 86, 30, 2.5, 48, ink) + rect(20 + i * 86, 32, 30, 2, ink)) +
    line('0,34 480,34', ink, 1.2) +
    group(
      86,
      78,
      1,
      repeat(3, (i) => rr(i * 104, -32, 100, 30, 6, i === 1 ? foam : coral) + rect(i * 104, -12, 100, 4, ink) + repeat(5, (j) => rr(i * 104 + 8 + j * 17.6, -27, 13, 11, 2, gold)) + circle(i * 104 + 20, -1, 4, ink) + circle(i * 104 + 80, -1, 4, ink)) +
        path('M312 -32Q328 -30 334 -14V-2H304V-32Z', coral) +
        path('M312 -27Q322 -26 327 -15H312Z', gold) +
        line('150,-32 160,-44 170,-32', ink, 1.6) +
        circle(333, -8, 3, '#fff1a8'),
    ),
)

await paint(
  'inn',
  outdoors() +
    sun(60, 28, 14) +
    cloud(390, 22) +
    tree(34, 104, 1.1) +
    tree(446, 104, 1.2) +
    home(
      110,
      104,
      200,
      62,
      '#ffd9a0',
      teal,
      30,
      repeat(4, (i) => pane(14 + i * 48, -52, 22, 18)) +
        pane(14, -26, 22, 18) +
        pane(158, -26, 22, 18) +
        door(86, -34, 26, 34, brick) +
        path('M76 -38H122L128 -34H70Z', coral) +
        repeat(2, (i) => rect(44 + i * 96, -8, 20, 8, brick) + circle(49 + i * 96, -10, 4, coral) + circle(58 + i * 96, -11, 4, gold)),
    ) +
    group(354, 104, 1, rect(-1.5, -56, 3, 56, ink) + rect(-1.5, -56, 34, 3, ink) + rr(2, -50, 48, 30, 3, foam) + label(26, -37.5, 'BED &amp;', 8, teal) + label(26, -27, 'BREAKFAST', 7, teal)) +
    path('M200 104H220L232 128H188Z', '#f3dfb0') +
    bush(98, 104, 0.9) +
    bush(326, 104, 0.9),
)

const balloon = (x, y, c, s = 1) =>
  group(x, y, s, line('0,13 -2,26 2,38 0,50', ink, 1) + `<ellipse cx="0" cy="0" rx="10" ry="13" fill="${c}"/>` + path('M-3 12h6l-3 4Z', c) + `<ellipse cx="-4" cy="-5" rx="2.5" ry="4" fill="#ffffff55"/>`)
const gift = (x, y, w, h, c, bow) =>
  rr(x, y - h, w, h, 2, c) + rect(x + w / 2 - 2.5, y - h, 5, h, bow) + rect(x, y - h * 0.62, w, 4, bow) + circle(x + w / 2 - 4, y - h - 3, 4, bow) + circle(x + w / 2 + 4, y - h - 3, 4, bow)
await paint(
  'party',
  room('#f9dcd2', '#c98a55', 98) +
    repeat(12, (i) => group(i * 42, 6 + 8 * Math.sin((Math.PI * (i % 6)) / 5), 1, path('M0 0H12L6 13Z', [coral, gold, teal][i % 3]))) +
    line('0,6 42,11 84,14 126,14 168,11 210,6 252,6 294,11 336,14 378,14 420,11 462,6 480,6', ink, 1.2) +
    balloon(60, 40, coral) +
    balloon(84, 52, gold, 0.9) +
    balloon(42, 56, teal, 0.85) +
    balloon(412, 44, teal) +
    balloon(436, 56, coral, 0.9) +
    path('M150 128L166 92H314L330 128Z', foam) +
    path('M166 92H314L317 98H163Z', '#00000014') +
    group(
      240,
      92,
      1,
      rr(-46, -2, 92, 5, 2.5, '#9fb6bd') +
        rr(-38, -30, 76, 28, 4, '#f3d9a8') +
        path('M-38 -30h76v8q-9.5 9 -19 0t-19 0t-19 0t-19 0Z', coral) +
        rr(-27, -52, 54, 22, 4, '#f3d9a8') +
        path('M-27 -52h54v7q-9 8 -18 0t-18 0t-18 0Z', '#fffdf3') +
        repeat(5, (i) => rect(-21 + i * 10, -64, 2.4, 12, [teal, gold, coral][i % 3]) + path(`M${-19.8 + i * 10} -72q3 4 0 8q-3 -4 0 -8Z`, gold)),
    ) +
    gift(340, 104, 38, 28, teal, gold) +
    gift(384, 104, 28, 20, gold, coral) +
    gift(352, 76, 24, 18, coral, foam) +
    group(128, 104, 1, path('M-11 0L0 -30L11 0Z', gold) + rect(-9, -8, 18, 3, coral) + rect(-6, -17, 12, 3, teal) + circle(0, -31, 3.5, coral)),
)

await paint(
  'pet',
  room('#cfe6ea', '#b9c7c2', 100) +
    repeat(12, (i) => rect(i * 40, 100, 20, 28, i % 2 ? '#a9b8b3' : '#c5d2cd')) +
    rr(24, 10, 104, 26, 4, teal) +
    label(76, 28.5, 'VET', 15, foam) +
    group(170, 28, 0.9, circle(0, 6, 8, coral) + circle(-10, -5, 4.2, coral) + circle(-3.5, -10, 4.2, coral) + circle(3.5, -10, 4.2, coral) + circle(10, -5, 4.2, coral)) +
    rr(150, 78, 190, 8, 3, '#eef4f1') +
    rect(166, 86, 8, 42, '#9fb6bd') +
    rect(316, 86, 8, 42, '#9fb6bd') +
    group(
      246,
      78,
      1,
      path('M-40 0V-26Q-40 -42 -22 -42H10Q26 -42 28 -26V0H16V-14H-26V0Z', wood) +
        path('M-36 -34q-16 -6 -14 -22q8 6 16 12Z', wood) +
        circle(30, -50, 17, wood) +
        path('M17 -60L10 -36L24 -44Z', '#8a5a3a') +
        path('M43 -60L52 -38L38 -46Z', '#8a5a3a') +
        rr(34, -48, 20, 12, 6, '#f3d9a8') +
        circle(52, -44, 3, ink) +
        circle(27, -54, 2.4, ink) +
        rr(12, -34, 34, 5, 2.5, coral) +
        circle(30, -27, 4, gold),
    ) +
    group(
      380,
      104,
      1,
      rr(0, -44, 70, 44, 6, coral) +
        rr(8, -34, 54, 26, 3, '#0c2f40') +
        repeat(5, (i) => rect(12 + i * 11.5, -34, 2.5, 26, '#ffb199')) +
        `<path d="M18 -44q17 -18 34 0" fill="none" stroke="${ink}" stroke-width="4"/>` +
        circle(30, -20, 2, gold) +
        circle(42, -20, 2, gold),
    ) +
    turn(60, 60, -6, rr(0, 0, 60, 46, 3, '#fffdf3') + rr(0, 0, 60, 11, 3, teal) + rect(0, 6, 60, 5, teal) + circle(48, 28, 9, coral) + rect(46, 22, 4, 12, foam) + rect(42, 26, 12, 4, foam) + rr(8, 18, 24, 3, 1.5, '#b9cfc8') + rr(8, 26, 20, 3, 1.5, '#b9cfc8') + rr(8, 34, 26, 4, 1.5, coral)),
)

const dumbbell = (x, y, c) => rr(x, y - 3, 44, 6, 3, '#9fb6bd') + rr(x - 2, y - 12, 9, 24, 3, c) + rr(x + 37, y - 12, 9, 24, 3, c)
await paint(
  'sport',
  room('#bfe3dc', '#c98a55', 100) +
    repeat(10, (i) => rect(i * 48, 100, 48, 1.5, '#00000018')) +
    rr(20, 10, 150, 26, 4, coral) +
    label(95, 28.5, 'SPORTS CLUB', 13, foam) +
    rr(304, 12, 150, 62, 4, foam) +
    rect(308, 16, 142, 54, '#79c08b') +
    rect(378, 16, 2, 54, '#ffffffaa') +
    ring(379, 43, 13, '#ffffffaa', 2) +
    rect(308, 30, 14, 26, '#ffffff00') +
    line('308,30 322,30 322,56 308,56', '#ffffffaa', 2) +
    line('450,30 436,30 436,56 450,56', '#ffffffaa', 2) +
    group(
      210,
      104,
      1,
      path('M-17 0L-15 -56Q-15 -62 -9 -62H9Q15 -62 15 -56L17 0Z', teal) +
        rr(-12, -36, 24, 18, 3, '#185f69') +
        rr(-17, -6, 34, 6, 2, ink) +
        turn(-7, -60, -14, rect(-1.2, -34, 2.4, 34, '#9fb6bd') + rr(-8, -40, 12, 8, 3, ink)) +
        turn(0, -60, 0, rect(-1.2, -40, 2.4, 40, '#9fb6bd') + rr(-3, -46, 12, 8, 3, ink)) +
        turn(7, -60, 14, rect(-1.2, -32, 2.4, 32, '#9fb6bd') + rr(-2, -38, 11, 7, 3, wood)),
    ) +
    dumbbell(52, 88, ink) +
    dumbbell(60, 62, coral) +
    rr(44, 98, 64, 6, 2, '#6f8087') +
    group(280, 104, 1, circle(0, -15, 15, foam) + path('M0 -22l6.5 4.7l-2.5 7.6h-8l-2.5 -7.6Z', ink) + line('0,-22 0,-30', ink, 1.6) + line('6.5,-17.3 14,-20', ink, 1.6) + line('-6.5,-17.3 -14,-20', ink, 1.6) + line('4,-9.7 9,-3', ink, 1.6) + line('-4,-9.7 -9,-3', ink, 1.6)) +
    turn(340, 86, 30, `<ellipse cx="0" cy="-22" rx="13" ry="17" fill="none" stroke="${coral}" stroke-width="4"/>` + repeat(4, (i) => rect(-9 + i * 6, -37, 1, 30, '#ffffff99')) + repeat(4, (i) => rect(-12, -33 + i * 7, 24, 1, '#ffffff99')) + rr(-2.5, -6, 5, 26, 2.5, ink)) +
    circle(372, 98, 6, lime) +
    turn(400, 80, -8, rr(0, 0, 58, 26, 4, gold) + label(29, 12, 'SEASON', 7.5, ink) + label(29, 21, 'TICKET', 7.5, ink) + circle(0, 13, 3.4, '#c98a55') + circle(58, 13, 3.4, '#c98a55')),
)

await paint(
  'showroom',
  room('#d5dfe0', '#9fb6bd', 100) +
    rr(20, 8, 440, 62, 4, foam) +
    rect(24, 12, 432, 54, '#8fd6d9') +
    repeat(4, (i) => rect(24 + (i + 1) * 86.4 - 1.5, 12, 3, 54, foam)) +
    cloud(70, 34, 0.8) +
    cloud(330, 28, 0.7) +
    `<ellipse cx="216" cy="110" rx="118" ry="13" fill="#6f8087"/>` +
    `<ellipse cx="216" cy="107" rx="118" ry="13" fill="#eef4f1"/>` +
    car(216, 104, 1.7, coral) +
    spark(262, 62, 0.9) +
    spark(170, 70, 0.6) +
    rr(150, 14, 132, 22, 4, coral) +
    label(216, 30, 'NEW MODELS', 12, foam) +
    turn(350, 60, 8, rr(0, 0, 70, 44, 4, gold) + label(35, 17, 'PRICE', 9, ink) + rr(12, 24, 46, 5, 2.5, ink) + rr(18, 33, 34, 4, 2, '#b9791e') + circle(35, 0, 3, '#9fb6bd')) +
    line('384,58 384,40', ink, 1.2) +
    balloon(52, 58, gold, 0.9) +
    balloon(72, 66, teal, 0.8) +
    group(420, 104, 1, rr(0, -40, 40, 40, 3, wood) + rr(4, -36, 32, 10, 2, '#8a5a3a') + rr(-4, -44, 48, 5, 2, '#8a5a3a') + turn(14, -44, -20, rr(0, -3, 22, 5, 2, gold) + ring(24, -0.5, 4, gold, 2.4))),
)
