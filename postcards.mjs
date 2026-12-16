// Screen-printed vignettes for the landing cards and a square night panorama for the Club.
import sharp from 'sharp'
import { circle, grad, group, path, rect, repeat } from './poster-kit.mjs'

const ink = '#092d42',
  foam = '#fff4cf',
  gold = '#ffcd61',
  coral = '#eb6640'
let seed = 711
const rnd = (max) => (seed = (seed * 16807) % 2147483647) % max
async function paint(name, art, height = 128) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 ${height}" width="1440" height="${3 * height}">${art}</svg>`
  await sharp(Buffer.from(svg)).webp({ quality: 92 }).toFile(`public/${name}.webp`)
}
const bulb = (x, y) => circle(x, y, 5, '#ffd96542') + circle(x, y, 2, '#ffec9b')
const gulls = (x, y) =>
  group(
    x,
    y,
    0.7,
    repeat(4, (i) =>
      group(
        i * 29,
        [0, 17, -6, 7][i],
        1 - i * 0.12,
        path('M-14 0Q-7 -5 0 1Q7 -7 16 -4Q8 -3 0 5Q-5 0 -14 0', ink),
      ),
    ),
  )
const stars = (h) => repeat(100, () => circle(rnd(480), rnd(h), 0.2 + rnd(9) / 9, foam))
const coast = (colors, h = 128) =>
  `<defs>${grad('sky', colors)}</defs>` +
  rect(0, 0, 480, h, 'url(#sky)') +
  path(`M0 ${h - 63}l85 15 67 -18 85 29 57 2 110 -40 76 14V${h}H0Z`, '#235e7280')

function sea(y, h, sun) {
  return (
    `<defs>${grad('tide', sun ? ['#5cc7b2', '#0a7881'] : ['#26768a', '#092941'])}</defs>` +
    rect(0, y, 480, h, 'url(#tide)') +
    repeat(h * 3, () => {
      const x = rnd(480)
      const color = Math.abs(x - sun) < rnd(55) ? '#ffdc80' : [ink, foam, '#5ed9c9'][rnd(3)] + '58'
      return path(`M${x} ${y + rnd(h)}l${rnd(30) + 3} -1 -5 2Z`, color)
    })
  )
}
function skyline(x, y, n, night) {
  return group(
    x,
    y,
    1,
    repeat(n, (i) => {
      const h = 12 + rnd(39)
      const wall = night ? ['#174563', '#193a58', ink] : ['#db8562', '#287782', '#c98443']
      return group(
        i * 14,
        -h,
        1,
        rect(0, 0, 15, h, wall[i % 3]) +
          rect(0, -1, 15, 2, night ? '#427786' : foam) +
          repeat(Math.floor(h / 6), (j) =>
            repeat(2, (k) =>
              rect(3 + k * 6, j * 6 + 3, 3, 3, rnd(4) ? (night ? '#306380' : ink) : gold),
            ),
          ),
      )
    }),
  )
}
function beacon(x, y, s) {
  return group(
    x,
    y,
    s,
    path('M-170 -40L0 -61L-170 -83Z', '#fff4c34d') +
      path('M-12 0L-7 -50H7L12 0Z', foam) +
      path('M-9 -34L-8 -44H8L9 -34ZM-11 -10L-10 -22H10L11 -10Z', coral) +
      path('M2 -50H7L12 0H3Z', '#132d4577') +
      rect(-11, -54, 22, 5, ink) +
      rect(-7, -66, 14, 12, ink) +
      rect(-5, -65, 10, 10, gold) +
      bulb(0, -60) +
      path('M-10 -66L0 -76L10 -66Z', coral) +
      rect(-1, -80, 2, 6, ink) +
      rect(-3, -9, 6, 9, ink) +
      path('M-57 7L-17 -4L20 -6L52 7Z', ink),
  )
}
function sloop(x, y, s) {
  return group(
    x,
    y,
    s,
    path('M-28 -8L29 -10L19 0H-20Z', ink) +
      rect(-2, -58, 1.5, 50, ink) +
      path('M-4 -55Q-19 -35 -23 -12H-4Z', foam) +
      path('M0 -54L24 -14L1 -12Z', '#ffda87') +
      path('M-4 -26L-19 -25L-21 -20L-4 -21ZM-2 -58L-16 -55L-2 -52Z', coral) +
      path('M-35 1H30L-12 3Z', foam),
  )
}
const ferry = (x, y, s) =>
  group(
    x,
    y,
    s,
    path('M-85 -21L93 -23L72 0H-72Z', ink) +
      path('M-84 -20L90 -22L86 -17L-82 -15Z', coral) +
      rect(-60, -40, 127, 18, foam) +
      rect(-42, -54, 91, 14, foam) +
      rect(-44, -56, 98, 4, coral) +
      rect(-24, -68, 11, 12, ink) +
      rect(-25, -69, 13, 5, coral) +
      rect(23, -75, 2, 19, ink) +
      path('M24 -75L46 -71L24 -67Z', coral) +
      repeat(7, (i) => rect(i * 12 - 37, -49, 9, 7, '#256079')) +
      repeat(11, (i) => rect(i * 11 - 55, -37, 8, 8, ink)) +
      repeat(3, (i) => circle(i * 40 - 44, -25, 5, coral) + circle(i * 40 - 44, -25, 3, foam)) +
      path('M-138 -5Q-81 -6 -70 0L73 -1Q90 -8 98 -3L65 2H-122Z', foam),
  )
function cottages(x, y, scale, night = false) {
  return group(
    x,
    y,
    scale,
    repeat(7, (i) => {
      const h = [49, 64, 52, 42, 59, 55, 62][i]
      return group(
        70 * i,
        0,
        1,
        rect(
          3,
          -h,
          64,
          h,
          night ? '#19405a' : ['#e88053', '#ffd17b', '#fff1c4', '#7dcbc3'][i % 4],
        ) +
          rect(3, -h, 14, h, '#0a364644') +
          rect(46, -h - 21, 8, 16, night ? ink : '#ab5342') +
          path(`M-3 ${-h}l25 -22h26l26 22Z`, night ? ink : i % 2 ? '#18596a' : '#c85338') +
          rect(-2, -h, 74, 3, ink) +
          repeat(
            3,
            (j) =>
              rect(10 + 18 * j, 7 - h, 12, 17, night ? gold : ink) +
              rect(15 + 18 * j, 7 - h, 2, 17, foam) +
              rect(10 + 18 * j, 13 - h, 12, 2, foam),
          ) +
          rect(27, -24, 15, 24, ink) +
          rect(9, -21, 11, 13, night ? gold : '#378691') +
          rect(48, -23, 12, 15, ink),
      )
    }),
  )
}
function stall(x, y, s, c) {
  return group(
    x,
    y,
    s,
    rect(-59, -45, 118, 43, ink) +
      rect(-60, -75, 5, 75, ink) +
      rect(55, -75, 5, 75, ink) +
      repeat(9, (i) =>
        group(16 * i - 72, -53, 1, path('M0 0l5 -20h16L16 0V4q-8 12 -16 0Z', i % 2 ? foam : c)),
      ) +
      repeat(3, (i) =>
        group(
          -48 + i * 38,
          0,
          1,
          repeat(3, (j) =>
            repeat(6, (k) =>
              circle(k * 6 + rnd(4), -20 - j * 5 + rnd(6), 4.4, [gold, '#92b954', coral][i]),
            ),
          ) +
            rect(-4, -19, 36, 18, '#ca8049') +
            rect(-4, -16, 36, 4, '#ffca7f') +
            rect(-4, -8, 36, 3, '#ffca7f'),
        ),
      ),
  )
}
const lights = repeat(16, (i) => {
  const y = 33 * Math.sin((Math.PI * i) / 16)
  return (
    path(`M${30 * i} ${y}l30 ${33 * Math.sin((Math.PI * (i + 1)) / 16) - y}v1Z`, ink) +
    group(30 * i, y, 1, path('M-6 0H6L0 15Z', [coral, gold, '#217783'][i % 3]))
  )
})
await paint(
  'pier',
  coast(['#73d1d7', '#ffe8aa']) +
    circle(300, 56, 32, foam) +
    skyline(0, 83, 12, false) +
    sea(83, 45, 300) +
    gulls(168, 22) +
    beacon(405, 77, 0.78) +
    sloop(355, 96, 0.53) +
    ferry(206, 107, 1) +
    rect(0, 94, 105, 8, ink) +
    repeat(3, (i) => rect(8 + 40 * i, 82, 8, 46, ink) + rect(8 + 40 * i, 90, 8, 4, foam)),
)
await paint(
  'sunset',
  coast(['#d5696c', '#ffc763', '#fff2a8']) +
    circle(174, 68, 41, '#fff3b0') +
    gulls(246, 24) +
    sea(83, 45, 174) +
    skyline(-5, 83, 7, true) +
    path('M258 93L352 68H480V106Z', ink) +
    beacon(373, 69, 0.82) +
    sloop(230, 111, 1.32) +
    sloop(134, 93, 0.5) +
    sloop(303, 103, 0.66),
)
await paint(
  'village',
  coast(['#66bfce', '#ffedbb']) +
    circle(324, 35, 26, foam) +
    gulls(180, 20) +
    cottages(0, 102, 0.91) +
    cottages(438, 102, 0.89) +
    sea(102, 26, 324) +
    sloop(361, 125, 1.08) +
    path('M0 93L112 98L154 111L0 113Z', ink) +
    repeat(6, (i) => circle(22 * i, 94 - rnd(8), 13 + rnd(12), '#276556')),
)
await paint(
  'market',
  coast(['#7dd6d9', '#fff4bf']) +
    cottages(0, 125, 1) +
    stall(18, 127, 1.05, '#127b80') +
    stall(169, 128, 1.3, coral) +
    stall(323, 126, 0.9, '#1d8883') +
    stall(468, 126, 1.15, '#ed9535') +
    lights,
)
await paint(
  'storm',
  coast(['#132d4e', '#6e87a0', '#bee9de']) +
    repeat(14, (i) => circle(i * 40, rnd(16) - 20, 24 + rnd(29), '#1a395e')) +
    path('M265 0H245L212 51H234L211 101L265 36H238Z', '#fff7b5') +
    cottages(-2, 137, 1, true) +
    repeat(128, () => path(`M${rnd(510)} ${rnd(140) - 10}l-10 18 2 -1Z`, '#cefff962')),
)
const crane = (x, y, s) =>
  group(
    x,
    y,
    s,
    rect(-3, -69, 6, 69, ink) +
      path(
        'M-47 -58L0 -83L20 -58H17L0 -79L-41 -58ZM-16 0L-3 -45V-32L-11 0ZM16 0L3 -45V-32L11 0Z',
        ink,
      ) +
      rect(-51, -61, 76, 5, ink) +
      rect(-13, -54, 13, 10, gold) +
      rect(-42, -60, 1, 28, ink) +
      rect(-54, -33, 25, 11, coral),
  )
await paint(
  'shipyard',
  coast(['#6c76a3', '#f7a170', '#ffdf81']) +
    circle(221, 67, 36, '#fff2ba') +
    skyline(-8, 91, 11, true) +
    skyline(365, 91, 9, true) +
    sea(91, 37, 221) +
    crane(343, 92, 1.06) +
    crane(400, 93, 0.75) +
    crane(116, 88, 0.94) +
    gulls(137, 22) +
    path('M108 87H320L307 108H135Z', ink) +
    rect(132, 65, 26, 25, foam) +
    rect(133, 68, 24, 6, ink) +
    rect(127, 62, 36, 4, coral) +
    repeat(8, (i) =>
      rect(
        163 + (i % 5) * 28,
        74 - Math.floor(i / 5) * 13,
        27,
        12,
        [coral, '#176c79', gold][i % 3],
      ),
    ),
)
const night = (y) =>
  `<defs>${grad('night', ['#081e39', '#14385d', '#22818a'])}</defs>` +
  rect(0, 0, 480, y, 'url(#night)') +
  stars(y) +
  skyline(-5, y, 12, true) +
  skyline(317, y, 12, true) +
  sea(y, 480 - y, 0) +
  repeat(40, (i) => bulb(i * 13, y - 1)) +
  repeat(48, () => path(`M${rnd(480)} ${y + rnd(20)}l3 1 -4 ${rnd(11)}Z`, '#ffbf5559'))
await paint(
  'club',
  night(88) +
    circle(199, 35, 20, foam) +
    beacon(366, 85, 0.91) +
    sloop(251, 117, 1.1) +
    ferry(112, 105, 0.68),
)
await paint(
  'harbor',
  night(300) +
    circle(99, 185, 34, '#fff6bd') +
    circle(99, 185, 44, '#fff39d1f') +
    skyline(0, 300, 7, true) +
    path('M266 310L345 272L423 278L480 245V312Z', ink) +
    beacon(375, 274, 1.94) +
    sloop(114, 350, 1.9) +
    sloop(314, 369, 1.05) +
    ferry(224, 439, 1.15) +
    path('M0 320L166 467H320L480 310V480H0Z', '#0c1f39'),
  480,
)
