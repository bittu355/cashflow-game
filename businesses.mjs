// Businesses in the Real World, plus the street scenes that show people. Same 480 by 128 frame as scenes.mjs.
import sharp from 'sharp'
import {
  beanie, blue, bun, cap, circle, cloud, cream, grad, graded, group, hair, ink, inked, leaf, line, path, person, pine, rect, red,
  repeat, rr, sun, text, tree, turn,
} from './poster-kit.mjs'

const only = process.argv.slice(2)
async function paint(name, art) {
  if (only.length && !only.includes(name)) return
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 128" width="1440" height="384">${inked(art)}</svg>`
  await graded(sharp(Buffer.from(svg)).flatten()).webp({ quality: 88 }).toFile(`public/${name}.webp`)
}
const sky = (colors = ['#8fcdf5', '#e4f3fb'], ground = '#6fbf86', y = 104) =>
  `<defs>${grad('sky', colors)}</defs>` + rect(0, 0, 480, 128, 'url(#sky)') +
  path('M0 86Q90 58 180 80T340 72T480 66V128H0Z', '#ffffff40') + rect(0, y, 480, 24, ground)
const room = (wall, floor, y = 104) => rect(0, 0, 480, 128, wall) + rect(0, y, 480, 24, floor) + rect(0, y, 480, 3, '#00000018')
const loaf = (x, y, c = '#e09a4a') => rr(x, y - 11, 24, 11, 5.5, c) + repeat(3, (i) => line(`M${x + 6 + i * 6} ${y - 9}l-2 5`, '#fff3d6', 1.6))
const laptop = (x, y) => rr(x - 12, y - 17, 24, 16, 2, '#cfd9ef') + rr(x - 10, y - 15, 20, 12, 1, blue) + rr(x - 16, y - 2, 32, 3, 1.5, '#9fb0d4')
const tent = (x, y, s, c) => group(x, y, s, path('M-34 0L0 -46L34 0Z', c) + path('M0 -46L34 0H12Z', '#00000022') + path('M-9 0L0 -28L9 0Z', ink) + line('M0 -46V-54', ink, 2))
const lamps = (y = 10) => line(`M0 ${y}Q120 ${y + 26} 240 ${y}T480 ${y}`, ink, 1.4) + repeat(16, (i) => circle(15 + i * 30, y + 13 + 11 * Math.sin((i * 30 + 15) / 240 * 2 * Math.PI - Math.PI / 2) * (i < 8 ? 1 : -1) * (i < 8 ? -1 : 1) * .2, 3.4, sun))
const chef = rr(-15, -92, 30, 19, 7, '#fff') + rect(-13, -78, 26, 8, '#fff')
const apron = rr(-11, -40, 22, 30, 5, '#ffffffd8')

await paint('bakery', room('#ffd9a8', '#b9744a') +
  repeat(3, (r) => rr(24, 18 + r * 27, 150, 5, 2, '#8a5636') + repeat(5, (i) => loaf(30 + i * 28, 18 + r * 27, ['#e09a4a', '#c97b35', '#f0b767'][(i + r) % 3]))) +
  rr(196, 24, 92, 80, 8, '#4d5b7d') + rr(206, 36, 72, 40, 5, ink) + rr(212, 58, 60, 12, 4, '#ff9f43') + circle(214, 90, 4, sun) + circle(228, 90, 4, '#cfd9ef') +
  person(330, 106, .98, '#ffffff', { hat: chef, face: '#c98d66' }) +
  rr(300, 76, 172, 34, 4, red) + rr(294, 70, 184, 9, 4, cream) + loaf(388, 70) + loaf(416, 70, '#c97b35') + circle(454, 62, 8, '#f0b767') + circle(454, 62, 3, '#ffd9a8'))

await paint('cowork', room('#dbe6fb', '#c98a55') +
  repeat(4, (i) => rr(16 + i * 118, 10, 100, 56, 4, '#a8d6f8') + path(`M${16 + i * 118} 60l26 -20 20 14 26 -22 28 24v10h-100z`, '#7cbf93') + rect(64 + i * 118, 10, 3, 56, '#fff')) +
  person(98, 100, .82, blue, { hat: hair('#3a2a26') }) + person(210, 100, .82, '#f2832f', { look: -1, hat: bun('#7a4b33'), face: '#b77953' }) + person(322, 100, .82, leaf, { hat: beanie(red) }) +
  rr(40, 78, 400, 8, 4, '#8a5636') + rect(60, 86, 7, 34, '#6d432b') + rect(413, 86, 7, 34, '#6d432b') + laptop(128, 78) + laptop(182, 78) + laptop(352, 78) +
  rr(262, 66, 9, 12, 2, red) + group(424, 78, .7, path('M0 -10Q-16 -22 -10 -38Q-2 -26 0 -10M0 -10Q16 -20 12 -38Q2 -27 0 -10', leaf) + path('M-8 0L-10 -12H10L8 0Z', '#fff')))

await paint('nursery', sky(['#ffd3dd', '#fff4dd'], '#7cc88f') + cloud(382, 34, .7) +
  rr(34, 34, 168, 72, 6, '#fff') + path('M24 38L118 4L212 38Z', red) + rr(56, 56, 34, 28, 14, '#a8d6f8') + rr(146, 56, 34, 28, 14, '#a8d6f8') + rr(103, 60, 30, 46, 15, blue) + circle(126, 86, 2.5, sun) +
  line('M262 106V52M282 106V52', ink, 4) + repeat(3, (i) => line(`M262 ${66 + i * 13}H282`, ink, 3)) + path('M280 52h10q14 34 46 46l-3 8q-44 -12 -53 -54z', sun) +
  person(238, 108, .5, '#f2832f', { hat: hair('#5b3a2a') }) + person(362, 110, .52, leaf, { look: -1, face: '#b77953', hat: hair('#1d1a26') }) + person(404, 108, .48, blue, { hat: cap(red) }) +
  person(444, 108, .9, '#e76d9b', { look: -1, hat: bun('#a8613a') }) + repeat(9, (i) => rr(214 + i * 32, 96, 6, 20, 3, '#ffffffb0')) + rect(214, 104, 266, 4, '#ffffffb0'))

await paint('climbing', rect(0, 0, 480, 128, '#4c6fd0') + path('M0 0H300L252 128H0Z', '#f0b767') + path('M92 0H186L148 128H48Z', '#e59a4c') + path('M300 0H480V128H252Z', '#27489c') +
  repeat(26, (i) => circle(20 + (i * 61) % 246, 12 + (i * 37) % 106, 4 + i % 3, [red, blue, leaf, '#fff'][i % 4])) +
  line('M206 0V74', '#fff', 2) + turn(206, 96, -10, person(0, 0, .82, red, { hat: hair('#3a2a26'), hold: line('M12 -44L24 -62M-14 -44L-22 -64', '#f7d9c4', 5) })) +
  rect(252, 116, 228, 12, ink) + person(348, 118, .92, leaf, { look: -1, hat: beanie(sun), face: '#b77953', hold: line('M12 -40L22 -52', '#b77953', 5) }) + line('M206 0Q300 20 328 66', '#fff', 2) + person(420, 118, .88, sun, { look: -1, hat: bun('#3a2a26') }))

await paint('factory', sky(['#a9cdf4', '#f7ead0'], '#8a97b8') +
  path('M20 104V44l44 -24v24l44 -24v24l44 -24v24l44 -24v84z', blue) + rect(20, 60, 176, 6, '#00000022') + repeat(4, (i) => rr(32 + i * 42, 72, 26, 20, 2, sun)) + rect(214, 8, 20, 96, '#27489c') + rect(210, 4, 28, 8, red) +
  circle(240, -4, 13, '#fff') + circle(260, 6, 9, '#ffffffb0') +
  rr(246, 88, 234, 12, 6, ink) + repeat(7, (i) => circle(260 + i * 34, 94, 4, '#9fb0d4')) + repeat(4, (i) => group(272 + i * 52, 88, 1, rect(0, -30, 34, 30, '#dba063') + rect(0, -30, 34, 6, '#c4864a') + rect(14, -30, 6, 16, '#f3d9a8'))) +
  person(462, 122, .8, '#f2832f', { look: -1, hat: cap(sun) }))

const panel = (x, y, s) => group(x, y, s, line('M0 0V-14', ink, 4) + path('M-40 -12L-24 -46H44L30 -12Z', ink) + path('M-35 -15L-21 -43H39L27 -15Z', blue) + repeat(3, (i) => line(`M${-21 + i * 16} -15l12 -28`, '#a8d6f8', 1.4)) + line('M-28 -29H33', '#a8d6f8', 1.4))
await paint('solar', sky(['#7cc3f2', '#fff1cf'], '#7fc46f', 92) + circle(388, 38, 40, '#fff3c4') + circle(388, 38, 26, sun) + cloud(60, 32, .7) +
  panel(70, 90, .62) + panel(142, 90, .62) + panel(214, 90, .62) + panel(286, 90, .62) + panel(46, 118, 1) + panel(156, 118, 1) + panel(266, 118, 1) + person(392, 118, .86, leaf, { look: -1, hat: cap('#fff') }) +
  tree(448, 100, .6))

const barn = (x, y, s) => group(x, y, s, rect(-58, -52, 116, 52, red) + path('M-66 -50L-42 -84H42L66 -50Z', '#a82a1d') + rr(-22, -40, 44, 40, 2, '#fff') + path('M-18 -36H18V0H-18Z', '#7d1f16') + line('M-18 -36L18 0M18 -36L-18 0', '#fff', 3) + circle(0, -64, 8, '#fff'))
await paint('farm', sky(['#ffd08a', '#fff1d5'], '#8cc873') + circle(70, 44, 26, '#fff3c4') + barn(196, 106, 1.02) + tree(296, 106, .9) + lamps(16) +
  rr(326, 84, 128, 7, 3.5, '#8a5636') + line('M340 92L332 114M440 92L448 114', '#6d432b', 5) + person(352, 100, .72, blue, { hat: hair('#c98d3a') }) + person(424, 100, .72, '#e76d9b', { look: -1, hat: bun('#3a2a26'), face: '#c98d66' }) + rr(326, 84, 128, 7, 3.5, '#a8683f') +
  circle(388, 78, 11, '#f0b767') + circle(388, 78, 6, red) + rr(406, 72, 7, 12, 2, '#fff') + person(98, 108, .82, '#fff', { hat: chef, face: '#f7d9c4', hold: apron }))

await paint('campsite', `<defs>${grad('sky', ['#1d2c66', '#5a62b0', '#ff9d6e'])}</defs>` + rect(0, 0, 480, 128, 'url(#sky)') + repeat(38, (i) => circle((i * 67) % 480, (i * 29) % 56, .6 + i % 3 * .4, '#fff')) +
  path('M0 92L70 50 126 84 196 40 280 90 350 56 480 94V128H0Z', '#24357c') + rect(0, 100, 480, 28, '#2a6a52') +
  repeat(7, (i) => pine([18, 58, 214, 246, 402, 438, 466][i], 104, [.9, .7, .8, .62, .78, 1, .7][i], '#1b5140')) +
  tent(122, 110, .98, '#f2832f') + tent(330, 110, 1.1, red) + path('M222 112q-6 -16 8 -28q0 10 8 14q8 6 2 14z', '#ff9f43') + path('M227 112q-2 -8 4 -14q4 6 4 14z', sun) + line('M212 113L248 109M212 109L248 113', '#7a4b33', 4) +
  person(188, 114, .66, sun, { hat: beanie(blue) }) + person(272, 114, .66, leaf, { look: -1, face: '#b77953', hat: hair('#1d1a26') }))

const wheel = (x, y) => circle(x, y, 21, ink) + circle(x, y, 14, '#cfd9ef') + circle(x, y, 5, ink) + repeat(6, (i) => turn(x, y, i * 60, line('M0 -5V-13', ink, 1.6)))
await paint('motorbike', room('#e4ecfd', '#c3d0ee') + rr(18, 14, 108, 26, 4, red) + text(72, 32, 'NEW IN', 15, '#fff') +
  repeat(5, (i) => rr(356 + i * 24, 26 + i % 2 * 6, 14, 44, 5, ['#27489c', red, ink, leaf, blue][i])) + rect(344, 20, 126, 4, ink) +
  wheel(190, 88) + wheel(304, 88) + line('M190 88L220 56H266L304 88M220 56L246 88H190', ink, 6) + path('M214 58q4 -20 30 -20h20q10 2 8 18z', red) + rr(176, 48, 46, 10, 5, ink) + line('M266 54L286 30H300', ink, 5) + circle(296, 44, 8, sun) + rr(226, 74, 36, 24, 6, '#5d6c94') + line('M246 96H166', '#9fb0d4', 6) +
  person(414, 110, .92, blue, { look: -1, hat: hair('#3a2a26'), hold: text(0, -20, '', 1, '#fff') }))

await paint('station', `<defs>${grad('sky', ['#27346f', '#7b6db5', '#ffb27d'])}</defs>` + rect(0, 0, 480, 128, 'url(#sky)') + circle(420, 62, 24, '#fff0c0') + path('M0 84L60 60 120 80 200 54 300 82 390 58 480 80V104H0Z', '#3a4a92') +
  rr(24, 28, 330, 72, 14, red) + rect(24, 72, 330, 10, '#fff') + repeat(6, (i) => rr(38 + i * 44, 40, 34, 26, 5, sun)) + rr(306, 40, 36, 30, 8, '#a8d6f8') + circle(344, 86, 5, sun) + repeat(5, (i) => circle(62 + i * 62, 100, 9, ink)) + rect(0, 104, 480, 24, '#c3cbe0') + rect(0, 104, 480, 4, sun) +
  line('M400 104V34', ink, 5) + circle(400, 30, 17, '#fff') + line('M400 30V19M400 30L393 36', ink, 3) + repeat(4, (i) => person([110, 146, 246, 380][i], 126, .72, [blue, '#5b84dd', '#27489c', '#7c9ce4'][i], { awake: false, look: i % 2 ? -1 : 1, hat: [hair('#3a2a26'), bun('#7a4b33'), cap(ink), hair('#1d1a26')][i], face: ['#f7d9c4', '#c98d66', '#f7d9c4', '#8d5a3b'][i] })) + person(440, 126, .82, red, { look: -1, hat: beanie(sun) }))

const stall = (x, c, goods) => group(x, 106, 1, rect(-46, -72, 5, 72, '#7a4b33') + rect(41, -72, 5, 72, '#7a4b33') + rr(-50, -34, 100, 34, 3, '#c98a55') + repeat(5, (i) => circle(-36 + i * 18, -38, 9, goods[i % goods.length])) + rr(-50, -34, 100, 8, 3, '#a8683f') +
  repeat(6, (i) => path(`M${-54 + i * 18} -92h18v24q-9 12 -18 0z`, i % 2 ? '#fff' : c)))
await paint('market', sky(['#8fcdf5', '#fff1cf'], '#d9c4a0') + rr(-8, 30, 70, 76, 0, '#f7b5a6') + rr(420, 24, 70, 82, 0, '#bfe0d2') + repeat(2, (i) => rr(10 + i * 24, 44, 14, 20, 2, ink)) + repeat(2, (i) => rr(432 + i * 24, 40, 14, 20, 2, ink)) +
  stall(112, red, ['#ff9f43', leaf, red]) + stall(240, blue, [sun, '#e76d9b', '#fff']) + stall(368, leaf, ['#7d55b8', '#ff9f43', sun]) +
  person(176, 116, .84, sun, { hat: hair('#3a2a26'), face: '#c98d66' }) + person(306, 116, .84, red, { look: -1, hat: bun('#7a4b33') }) + person(438, 118, .8, blue, { look: -1, hat: cap(ink) }) + person(40, 118, .8, leaf, { hat: beanie(red) }))

const house = (x, w, h, roof, lit) => group(x, 108, 1, rect(0, -h, w, h, '#33437d') + path(`M-7 ${-h}L${w / 2} ${-h - 26}L${w + 7} ${-h}Z`, roof) + rr(w * .16, -h + 12, w * .26, 18, 2, lit ? sun : '#1b2654') + rr(w * .58, -h + 12, w * .26, 18, 2, lit ? '#1b2654' : sun) + rr(w * .38, -24, w * .24, 24, 2, ink))
await paint('storm', `<defs>${grad('sky', ['#141d45', '#3e4f8c', '#7f92c4'])}</defs>` + rect(0, 0, 480, 128, 'url(#sky)') + repeat(10, (i) => circle(i * 54, 2 + i % 3 * 5, 26 + i % 4 * 5, '#222f63')) +
  path('M262 14h-24l-24 46h20l-16 44 46 -60h-22z', sun) + rect(0, 104, 480, 24, '#1f4a5c') + house(24, 74, 46, '#a82a1d', 1) + house(118, 82, 54, '#27489c', 0) + house(306, 78, 48, '#a82a1d', 0) + house(398, 72, 58, '#27489c', 1) +
  group(250, 108, 1, rect(-4, -30, 8, 30, '#4d3324') + turn(0, -30, 24, circle(0, -20, 22, '#1d5c47') + circle(16, -12, 14, '#1d5c47'))) + repeat(70, (i) => line(`M${(i * 83) % 480} ${(i * 47) % 128}l-5 11`, '#cfe0ff88', 1.3)))
console.log('businesses drawn')
