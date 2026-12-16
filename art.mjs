// Original travel poster artwork. Rasterize the detailed skyline once, not on every frame.
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'

let seed = 441
const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path = (d, c) => `<path d="${d}" fill="${c}"/>`
const group = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`
const grad = (id, colors) =>
  `<linearGradient id="${id}" x2="0%" y2="100%">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const light = '#fff5ce'
const ink = '#123f4a'
function block(x, y, w, h, i) {
  const [wall, shade, glass] = [
    ['#ffd38a', '#c56948', '#804738'],
    ['#ffeabe', '#df9862', '#906042'],
    ['#89c2ba', '#327b85', '#185569'],
    ['#f59c6c', '#aa4d43', '#74323d'],
    ['#37878b', '#155068', '#0e394b'],
  ][i]
  const n = Math.floor(w / 14)
  const step = w / n
  return group(
    x,
    y,
    1,
    rect(0, 0, w, h, wall) +
      rect(0, 0, w * 0.31, h, shade) +
      rect(-3, 0, w + 6, 4, light) +
      rect(0, 5, w, 5, shade) +
      repeat(
        n,
        (j) =>
          rect(j * step + 3, 13, step - 6, h - 13, glass) +
          repeat(Math.floor((h - 13) / 17), (k) =>
            rect(j * step + 3, 13 + k * 17, step - 6, 5, j < n * 0.3 ? shade : wall),
          ),
      ) +
      rect(0, h - 9, w, 9, shade),
  )
}
function palm(x, y, s, flip = 1) {
  return group(
    x,
    y,
    s,
    `<g transform="scale(${flip} 1)">` +
      path('M-8 0 Q28 -108 0 -220 Q40 -104 9 0', '#684435') +
      path('M-7 0 Q28 -110 0 -220 Q36 -108 0 0', '#c47743') +
      repeat(
        10,
        (i) =>
          `<g transform="translate(0 -220) rotate(${[0, 28, 59, 90, 119][i % 5] - 55}) scale(${i < 5 ? 1 : -1} 1)">` +
          path(
            'M0 0Q70 -49 128 42L106 22L111 36L90 16L95 29L72 10L77 21L55 6L58 15Q27 2 0 0',
            ['#175954', '#124e4a', '#1e7159', '#0d4847', '#093c41'][i % 5],
          ) +
          path('M0 0Q60 -33 128 42Q60 -18 0 0', '#639953') +
          '</g>',
      ) +
      '</g>',
  )
}
function boat(x, y, s) {
  return group(
    x,
    y,
    s,
    path('M-94 5H93L43 11H-72Z', '#26878c') +
      path('M-74 -18 L85 -24 61 0H-56Z', ink) +
      path('M-73 -19L85 -25L77 -17L-68 -13Z', light) +
      rect(-2, -168, 4, 148, ink) +
      path('M-6 -158Q-54 -93 -62 -32L-7 -29Z', '#fff8d9') +
      path('M5 -150L82 -34L7 -31Q30 -74 5 -150', '#ffe4a3') +
      path('M-3 -169L-39 -161L-3 -154', '#e66843') +
      path('M-51 -68L-7 -64V-50L-56 -55Z', '#ee7143'),
  )
}
const hill = (x, y, s) =>
  group(
    x,
    y,
    s,
    repeat(35, (i) => circle(i * 14, rnd(30), 25 + rnd(23), ['#185f56', '#36845d', '#6c9749'][rnd(3)])),
  )
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1100" width="2700" height="1650">
<defs>${grad('sky', ['#62c7df', '#b8e7e4', '#ffefbd', '#ffb265'])}${grad('sea', ['#77cfbb', '#30ada9', '#067986', '#07425b'])}</defs>
${rect(0, 0, 1800, 680, 'url(#sky)')}
${circle(535, 514, 156, '#fff6b8')}
${[
  [30, 249, 1.2],
  [345, 174, 0.56],
  [1230, 282, 1.25],
  [1510, 145, 0.6],
  [645, 415, 0.6],
  [25, 404, 1.1],
  [1330, 443, 0.75],
]
  .map(([x, y, s]) =>
    group(
      x,
      y,
      s,
      path(
        'M-100 0Q-44 -9 0 -10Q5 -40 48 -33C69 -110 166 -103 183 -45Q240 -58 261 -15L390 -2Z',
        '#fff7d7',
      ) + path('M33 14L200 10L270 17Z', '#ffefcd'),
    ),
  )
  .join('')}
${[
  [432, 258, 1],
  [497, 231, 0.65],
  [1217, 185, 1],
  [1270, 155, 0.6],
  [1344, 321, 0.8],
  [1292, 350, 0.48],
  [528, 362, 0.7],
]
  .map(([x, y, s]) => group(x, y, s, path('M-23 -8Q-8 -8 0 2Q12 -7 25 -6Q12 -3 0 9Q-8 -2 -23 -8', ink)))
  .join('')}
${path('M0 430L288 474L498 562L640 506L933 600L1255 488L1310 525L1536 421L1800 474V680H0Z', '#9eb5a0')}
${path('M0 434L442 564L584 583L715 558L925 630L1200 560L1350 600L1650 439L1800 424V680H0Z', '#659f95')}
${repeat(80, (i) => rect(i * 24, 600 - rnd(60), 22, 145, '#588d8a'))}
${rect(0, 652, 1800, 448, 'url(#sea)')}
${repeat(600, () => {
  const y = 655 + rnd(440),
    x = rnd(1800),
    w = rnd(110) + 5
  return path(
    `M${x} ${y}l${w} -2 -14 ${2 + rnd(5)}h-${w}Z`,
    Math.abs(x - 488) < rnd(190) ? '#ffda87' : ['#99f3ca66', '#005c7766', '#c2ffe577'][rnd(3)],
  )
})}
${repeat(24, (i) => {
  const h = 80 + rnd(120)
  return block(i * 29, 648 - h, 38, h, rnd(4))
})}
${block(60, 218, 90, 430, 2)}${block(192, 330, 73, 316, 0)}
${rect(345, 171, 5, 165, ink)}${circle(347, 171, 5, '#f7ac40')}
${block(331, 224, 34, 140, 0)}${block(316, 258, 64, 152, 4)}${block(299, 298, 98, 339, 4)}
${block(414, 382, 78, 250, 1)}${block(500, 426, 56, 211, 2)}
${block(-15, 312, 120, 353, 0)}${block(110, 405, 96, 260, 3)}${block(230, 445, 89, 205, 1)}
${block(375, 498, 90, 150, 0)}${block(530, 529, 67, 120, 3)}
${hill(2, 607, 1.18)}
${repeat(8, (i) => {
  const h = 40 + rnd(60)
  return block(i * 71, 665 - h, 70, h, i % 4)
})}
${rect(0, 664, 598, 14, ink)}${rect(0, 658, 602, 6, light)}
${palm(110, 662, 1.08)}${palm(247, 664, 0.85, -1)}${palm(471, 664, 0.54)}${palm(590, 665, 0.43, -1)}
${path('M1110 656Q1280 601 1370 542Q1520 466 1800 432V676Z', '#297258')}
${hill(1400, 528, 0.95)}${hill(1220, 623, 1.1)}
${group(1430, 575, 1.1, path('M-45 0L-24 -167H24L46 0Z', light) + path('M-33 -100L-27 -145H27L33 -100ZM-41 -29L-36 -73H36L41 -29Z', '#eb593a') + path('M10 0L6 -167H24L46 0Z', '#7a392750') + rect(-36, -175, 72, 12, ink) + rect(-21, -211, 42, 36, ink) + rect(-15, -206, 30, 24, '#ffcf5d') + rect(-3, -206, 6, 30, ink) + path('M-31 -211L0 -240L31 -211Z', '#bd4331') + rect(-2, -253, 4, 17, ink) + rect(-9, -36, 18, 36, ink))}
${repeat(12, (i) => {
  const x = 1520 + (i % 4) * 85 - (i > 7 ? 150 : 0),
    y = 405 + Math.floor(i / 4) * 72 + rnd(40)
  return block(x, y, 92, 110, 1) + path(`M${x - 8} ${y}l22 -26h65l20 26Z`, '#ce5634')
})}
${hill(1412, 638, 0.99)}${palm(1655, 602, 1.44, -1)}${palm(1768, 614, 1.2)}
${path('M1100 664L1250 630L1310 644L1450 578L1590 612L1800 527V758L1600 712L1592 689L1230 680Z', '#154c4d')}
${path('M1215 659L1418 583L1480 580L1364 644L1460 632L1568 606L1680 576L1612 636L1404 660Z', '#428060')}
${boat(1200, 728, 0.51)}${boat(1482, 884, 1.34)}${boat(393, 812, 0.68)}${boat(588, 708, 0.28)}
${path('M0 721Q144 859 340 944L802 1100H0ZM1800 807Q1502 1000 1055 1100H1800Z', '#093f48')}
${palm(-40, 1060, 2.05)}${palm(1840, 1128, 2.22, -1)}
${repeat(96, (i) => {
  const x = i < 48 ? rnd(630) : 1800 - rnd(645)
  const y = 960 + Math.min(x, 1800 - x) * 0.32 + rnd(94)
  return (
    `<g transform="translate(${x} ${y}) rotate(${rnd(160) - 80}) scale(${0.45 + rnd(110) / 100})">` +
    path('M0 0Q-64 -63 0 -143Q42 -80 0 0', ['#062f3c', '#0c5351', '#267057', '#0b4145'][rnd(4)]) +
    path('M0 0L-9 -50L-3 -121Z', '#488047') +
    '</g>'
  )
})}
</svg>`
const { data, info } = await sharp(Buffer.from(svg))
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
for (let i = 0; i < data.length; i += 3) {
  const grain = rnd(17) - 8
  for (let j = i; j < i + 3; j++) data[j] = Math.min(255, Math.max(0, data[j] + grain))
}
await sharp(data, { raw: info }).webp({ quality: 87 }).toFile('public/bay.webp')
const mark = await readFile('public/mark.svg')
const base = '#103f42'
const icon = async (file, size, ratio = 1, background = base) => {
  const input = await sharp(mark, { density: 1200 })
    .resize(Math.round(size * ratio))
    .png()
    .toBuffer()
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input }])
    .png()
    .toFile(file)
}
for (const size of [192, 512]) await icon(`public/pwa-${size}x${size}.png`, size)
await icon('public/apple-touch-icon.png', 180)
const ios = 'ios/App/App/Assets.xcassets/'
await icon(ios + 'AppIcon.appiconset/AppIcon-512@2x.png', 1024)
for (const suffix of ['', '-1', '-2'])
  await icon(ios + `Splash.imageset/splash-2732x2732${suffix}.png`, 2732, 0.19)
const res = 'android/app/src/main/res/'
for (const [density, size] of Object.entries({
  mdpi: 48,
  hdpi: 72,
  xhdpi: 96,
  xxhdpi: 144,
  xxxhdpi: 192,
})) {
  const dir = res + `mipmap-${density}/ic_launcher`
  await icon(dir + '.png', size)
  await icon(dir + '_round.png', size)
  await icon(dir + '_foreground.png', size * 2.25, 0.57)
  for (const side of ['land', 'port'])
    await icon(res + `drawable-${side}-${density}/splash.png`, size * 10, 0.19)
}
await icon(res + 'drawable/splash.png', 960, 0.19)
