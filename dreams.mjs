// One large picture per dream, and the two places the game happens in.
// They start in a single blue on screen and gain their colour as the player pays for them.
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'
import {
  beanie, blue, bun, cap, circle, cloud, cream, grad, group, hair, ink, leaf, line, path, person, pine, rect, red,
  repeat, rr, sun, text, tree, turn,
} from './poster-kit.mjs'

const only = process.argv.slice(2)
async function paint(name, w, h, art, out = w * 1.5) {
  if (only.length && !only.includes(name)) return
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${out}" height="${out * h / w}">${art}</svg>`
  await sharp(Buffer.from(svg)).webp({ quality: 84 }).toFile(`public/${name}.webp`)
}
const W = 720, H = 480
const sky = (colors) => `<defs>${grad('sky', colors)}</defs>` + rect(0, 0, W, H, 'url(#sky)')
const day = ['#7cc3f2', '#cdeafb', '#fff1cf']
const glow = (x, y, r) => circle(x, y, r * 1.4, '#fff3c4') + circle(x, y, r, sun)
const hills = (a = '#8fd0a4', b = '#5fb983') => path('M0 300Q140 200 300 270T560 240T720 270V480H0Z', a) + path('M0 360Q180 280 380 340T720 330V480H0Z', b)
const flower = (x, y, c) => line(`M${x} ${y}v-13`, leaf, 2.4) + circle(x, y - 16, 5.5, c) + circle(x, y - 16, 2, '#fff')
const grey = (bunned) => (bunned ? circle(-9, -77, 7, '#dfe4f0') : '') + hair('#dfe4f0')
const arm = (d, c = '#f7d9c4') => line(d, c, 5.5)
const note = (x, y, s, c = ink) => group(x, y, s, line('M0 0V-26L16 -30V-6', c, 3.4) + circle(-4, 1, 5.5, c) + circle(12, -5, 5.5, c))

await paint('dream-parents', W, H, sky(day) + glow(584, 104, 52) + cloud(80, 92, 1) + cloud(350, 58, .7) + hills() +
  group(150, 398, 1, rect(-104, -168, 208, 168, '#fff') + path('M-126 -162L0 -258L126 -162Z', red) + rect(56, -250, 22, 52, '#a82a1d') + rr(-26, -96, 52, 96, 26, blue) + circle(14, -44, 4, sun) + rr(-88, -134, 46, 44, 6, '#a8d6f8') + rr(42, -134, 46, 44, 6, '#a8d6f8') + rect(-118, -8, 236, 14, '#c9b28a')) +
  tree(610, 404, 2.5) + group(440, 410, 1, rr(-112, -52, 224, 13, 6, '#a8683f') + rr(-112, -88, 224, 11, 5, '#a8683f') + rr(-112, -70, 224, 11, 5, '#a8683f') + rect(-98, -40, 10, 42, '#7a4b33') + rect(88, -40, 10, 42, '#7a4b33')) +
  person(396, 408, 1.5, '#7d55b8', { hat: grey(true), hold: arm('M12 -40L30 -44') }) + person(476, 408, 1.56, leaf, { look: -1, hat: grey(false), hold: line('M2 -57h20', ink, 2) }) + rr(430, 334, 16, 20, 3, '#fff') + line('M446 338q9 6 0 12', '#fff', 3) +
  repeat(17, (i) => flower(24 + i * 43, 452 - i % 3 * 14, [red, sun, '#e76d9b', '#fff'][i % 4])))

await paint('dream-world', W, H, `<defs>${grad('sky', ['#3b4fb0', '#f08a6b', '#ffd98f'])}</defs>` + rect(0, 0, W, H, 'url(#sky)') + circle(420, 236, 62, '#fff0c0') +
  path('M-20 330L120 130 196 230 292 90 430 300 520 190 740 340V480H-20Z', '#5a63b8') + path('M120 130L150 172 126 184 104 166ZM292 90L336 158 300 176 262 146ZM520 190L552 222 526 238 500 216Z', '#fff') + path('M-20 370Q160 300 340 350T740 336V480H-20Z', '#2f8a68') +
  path('M250 480Q300 420 420 400T560 356 500 334L514 330Q640 350 520 408T400 480Z', '#ffe0a3') +
  group(214, 424, 1.36, rr(-96, -86, 192, 72, 22, red) + path('M-96 -46H96V-64Q96 -86 74 -86H-74Q-96 -86 -96 -64Z', '#fff') + repeat(3, (i) => rr(-78 + i * 44, -76, 36, 24, 6, '#a8d6f8')) + rr(58, -76, 28, 24, 6, '#a8d6f8') + rr(-70, -102, 74, 14, 5, '#a8683f') + rr(-2, -100, 40, 12, 5, blue) + circle(-54, -14, 18, ink) + circle(-54, -14, 8, '#cfd9ef') + circle(56, -14, 18, ink) + circle(56, -14, 8, '#cfd9ef') + circle(90, -38, 6, sun)) +
  person(400, 436, 1.56, sun, { hat: beanie(blue), hold: rr(-30, -52, 14, 32, 6, leaf) + arm('M12 -38L26 -60') }) + group(610, 430, 1, rect(-4, -120, 8, 124, '#7a4b33') + path('M-60 -118H40l16 13 -16 13H-60Z', '#fff') + text(-8, -99, 'FURTHER', 16, ink) + path('M60 -84H-34l-16 13 16 13H60Z', sun) + text(12, -65, 'HOME', 16, ink)) +
  pine(54, 440, 1.1) + pine(676, 408, .9))

await paint('dream-house', W, H, sky(['#8fcdf5', '#d9f0fb', '#fff4d9']) + glow(96, 94, 44) + cloud(270, 72, .9) + hills('#a5dba0', '#6cc07a') +
  group(286, 420, 1, rect(-124, -178, 248, 178, '#ffe2a3') + path('M-150 -172L0 -306L150 -172Z', blue) + rect(74, -290, 26, 64, '#c9362a') + circle(0, -218, 27, '#fff') + circle(0, -218, 20, '#a8d6f8') + line('M0 -238V-198M-20 -218H20', '#fff', 4) + rr(-30, -108, 60, 108, 8, red) + circle(18, -50, 5, sun) + rr(-104, -136, 52, 48, 5, '#a8d6f8') + rr(52, -136, 52, 48, 5, '#a8d6f8') + line('M-78 -136V-88M-104 -112H-52M78 -136V-88M52 -112H104', '#fff', 4)) +
  path('M262 420h48q-6 34 34 60h-130q50 -22 48 -60z', '#fff1cf') + rect(560, 210, 38, 214, '#7a4b33') + line('M584 250Q640 230 668 214M572 262Q520 236 486 232', '#7a4b33', 15) + circle(578, 150, 96, leaf) + circle(490, 186, 58, '#2c9a69') + circle(662, 176, 60, '#2c9a69') + circle(606, 92, 46, '#37a878') +
  line('M480 232V366M512 236V366', '#f3d9a8', 4) + rr(468, 364, 56, 9, 4, '#a8683f') + person(496, 382, 1.06, '#e76d9b', { hat: bun('#7a4b33'), hold: arm('M12 -40L16 -66M-12 -40L-16 -66') }) + repeat(10, (i) => flower(26 + i * 21, 456 - i % 2 * 16, [red, '#fff', sun][i % 3])) + person(394, 446, 1.36, blue, { hat: hair('#3a2a26'), hold: arm('M12 -40L30 -58') }))

await paint('dream-music', W, H, rect(0, 0, W, H, '#7a2f5c') + path('M0 0H720V68Q600 104 480 68T240 68T0 68Z', '#c9362a') + path('M0 0H70Q92 190 30 392H0ZM720 0H650Q628 190 690 392H720Z', red) +
  path('M250 0L170 392H550L470 0Z', '#ffffff1c') + rr(196, 22, 328, 62, 12, sun) + text(360, 64, 'FREE MUSIC SCHOOL', 28, ink) + repeat(13, (i) => circle(208 + i * 25.4, 92, 4.5, '#fff')) + rect(0, 386, W, 94, '#c98a55') + repeat(9, (i) => rect(0, 398 + i * 11, W, 2, '#00000012')) +
  group(196, 408, 1, path('M-104 -112H64Q104 -110 104 -78V-62H-104Z', ink) + path('M-104 -112L-40 -196L96 -150L64 -112Z', '#27345f') + rect(-104, -64, 208, 14, '#fff') + repeat(13, (i) => rect(-96 + i * 15.5, -64, 7, 8, ink)) + rect(-90, -50, 12, 54, ink) + rect(80, -50, 12, 54, ink)) + person(316, 412, 1.2, sun, { look: -1, hat: bun('#3a2a26'), hold: arm('M12 -40L30 -46') }) +
  group(472, 412, 1, circle(0, -46, 46, '#fff') + circle(0, -46, 38, red) + rr(-74, -88, 48, 34, 6, blue) + rr(26, -88, 48, 34, 6, blue) + line('M-72 -54V-2M72 -54V-2', ink, 4) + line('M-86 -128H-38M86 -132H40', sun, 7) + line('M-62 -128V-88M62 -132V-88', ink, 3)) + person(472, 372, 1.16, leaf, { face: '#b77953', hat: hair('#1d1a26'), hold: line('M-14 -34L-40 -48M14 -34L40 -50', '#f3d9a8', 4) }) +
  person(614, 440, 1.36, '#e76d9b', { look: -1, hat: hair('#c98d3a'), hold: group(16, -34, .9, circle(0, 0, 13, '#a8683f') + circle(4, -16, 9, '#a8683f') + line('M6 -22L18 -56', '#7a4b33', 4)) }) + person(76, 450, 1.24, blue, { hat: cap('#fff'), face: '#c98d66', hold: arm('M12 -42L26 -64') }) +
  note(330, 214, 1.4, '#fff') + note(396, 168, 1, sun) + note(268, 164, 1.1, '#ffb3a8') + note(560, 236, 1.2, '#fff'))

await paint('dream-film', W, H, `<defs>${grad('sky', ['#0f1740', '#2a3a86', '#7a5fb0'])}</defs>` + rect(0, 0, W, H, 'url(#sky)') + repeat(64, (i) => circle((i * 97) % W, (i * 53) % 200, .9 + i % 3 * .6, '#fff')) +
  rect(126, 60, 12, 300, ink) + rect(582, 60, 12, 300, ink) + rr(108, 38, 504, 280, 12, '#fff') + rect(122, 52, 476, 252, '#ffd08a') + circle(360, 206, 78, '#fff0c0') + path('M122 236Q230 190 340 228T598 214V304H122Z', '#e0703f') + person(320, 288, 2.2, red, { hat: hair('#3a2a26'), hold: arm('M12 -40L22 -44') }) + person(408, 288, 2.2, blue, { look: -1, hat: bun('#c98d3a'), hold: arm('M12 -40L22 -44') }) +
  path('M360 470L122 52H598Z', '#ffffff14') + rect(0, 372, W, 108, '#1f5a4a') +
  repeat(9, (i) => rr(28 + i * 76, 380, 60, 60, 10, '#27489c')) + repeat(9, (i) => circle(58 + i * 76, 376, 17, ['#3a2a26', '#c98d3a', '#1d1a26', '#7a4b33'][i % 4]) + rr(39 + i * 76, 386, 38, 40, 18, [sun, '#e76d9b', leaf, '#f2832f'][i % 4])) + repeat(8, (i) => rr(58 + i * 80, 432, 66, 60, 10, blue)) + repeat(8, (i) => circle(91 + i * 80, 428, 19, ['#1d1a26', '#7a4b33', '#dfe4f0', '#3a2a26'][i % 4])) +
  person(334, 428 + 50, 1.0, red, {}) + circle(334, 412, 0, red))

const donkey = (x, y, s, c = '#8b93ad') => group(x, y, s, line('M-52 -40V-2M-34 -40V-2M30 -40V-2M48 -40V-2', '#717a97', 11) + `<ellipse cx="0" cy="-58" rx="66" ry="33" fill="${c}"/>` + path('M40 -74L62 -124L94 -112L76 -56Z', c) + `<ellipse cx="94" cy="-118" rx="33" ry="19" fill="${c}"/>` + `<ellipse cx="116" cy="-112" rx="15" ry="14" fill="#dfe4f0"/>` + path('M66 -132L54 -178L80 -140ZM82 -136L84 -182L98 -138Z', c) + line('M88 -122q6 5 12 0', ink, 3) + circle(121, -113, 2.4, ink) + line('M36 -84Q48 -116 62 -130', ink, 9) + line('M-64 -64Q-84 -50 -80 -28', '#717a97', 5) + circle(-80, -24, 6, ink))
const hen = (x, y, s, look = 1) => `<g transform="translate(${x} ${y}) scale(${s * look} ${s})">` + path('M-22 -26Q-18 -6 2 -6Q24 -8 22 -34L14 -40Q4 -22 -22 -26Z', '#fff') + circle(17, -40, 9, '#fff') + path('M25 -42l10 3 -10 4z', '#f2a72e') + path('M10 -49q4 -8 8 -1q6 -5 6 3z', red) + circle(19, -42, 1.8, ink) + line('M0 -6V2M8 -6V2', '#f2a72e', 2.6) + '</g>'
await paint('dream-farm', W, H, sky(day) + glow(120, 104, 48) + cloud(420, 66, 1) + hills('#a5dba0', '#79c573') +
  group(560, 372, 1, rect(-104, -128, 208, 128, red) + path('M-120 -124L-78 -190H78L120 -124Z', '#a82a1d') + rr(-38, -82, 76, 82, 4, '#fff') + path('M-32 -76H32V0H-32Z', '#7d1f16') + line('M-32 -76L32 0M32 -76L-32 0', '#fff', 5) + circle(0, -152, 15, '#fff')) +
  repeat(10, (i) => rr(-6 + i * 78, 336, 12, 72, 5, '#fff')) + rr(-10, 350, 740, 10, 5, '#fff') + rr(-10, 376, 740, 10, 5, '#fff') + rect(0, 404, W, 76, '#5fb963') + donkey(286, 446, 1.36) + person(120, 452, 1.7, blue, { hat: path('M-26 -62h52q-4 -8 -12 -8q-2 -12 -14 -12t-14 12q-8 0 -12 8z', '#f0c46c'), hold: arm('M12 -40L34 -46') + rr(28, -52, 18, 14, 4, '#c98a55') }) + hen(500, 456, 1.1) + hen(566, 466, .9, -1) + hen(636, 452, 1) +
  group(676, 300, .8, rect(-4, -10, 8, 40, '#7a4b33')) + repeat(9, (i) => flower(392 + i * 37, 478 - i % 2 * 5, ['#fff', sun][i % 2])))

const sapling = (x, y, s) => group(x, y, s, line('M0 0V-22', '#7a4b33', 4) + path('M0 -14Q-18 -18 -17 -34Q-1 -32 0 -14M0 -18Q17 -24 15 -40Q-1 -36 0 -18', '#37a878'))
await paint('dream-forest', W, H, sky(['#a5d8f5', '#eaf6fb', '#fff1cf']) + glow(562, 112, 50) + cloud(120, 80, .9) + path('M0 290Q160 170 320 260T720 210V480H0Z', '#9cc7a0') +
  repeat(12, (i) => pine(14 + i * 40, 300 - Math.sin(i / 2.2) * 30, .8 + i % 3 * .16, i % 2 ? '#2c8a63' : '#1d7452')) + path('M0 330Q200 250 420 318T720 290V480H0Z', '#c9a26a') + path('M0 400Q220 330 460 384T720 372V480H0Z', '#b78a52') +
  repeat(9, (i) => sapling(356 + i * 44, 336 - i * 3 + i % 2 * 6, .8)) + repeat(7, (i) => sapling(300 + i * 66, 398 - i % 2 * 7, 1.15)) + repeat(6, (i) => sapling(236 + i * 92, 462 - i % 2 * 5, 1.5)) + pine(44, 432, 2.1) + pine(112, 446, 1.5, '#2c8a63') +
  person(196, 452, 1.7, red, { hat: beanie(sun), hold: arm('M12 -38L28 -22') }) + group(238, 452, 1.3, line('M0 0V-52', '#7a4b33', 5) + path('M-9 -6h18v14q-9 12 -18 0z', '#9fb0d4') + line('M-8 -54H8', '#7a4b33', 5)) + path('M404 118q10 -10 18 0q8 -10 18 0M466 86q8 -8 14 0q6 -8 14 0', 'none') + line('M400 120q10 -10 18 0q8 -10 18 0M462 88q8 -8 14 0q6 -8 14 0', ink, 3))

const mortar = path('M-26 -76L0 -86L26 -76L0 -66Z', ink) + rect(-13, -75, 26, 9, ink) + line('M20 -76V-60', sun, 3) + circle(20, -57, 3.4, sun)
const thrown = (x, y, a, s = 1) => turn(x, y, a, group(0, 0, s, path('M-26 0L0 -10L26 0L0 10Z', ink) + rect(-13, 1, 26, 10, '#27345f') + line('M20 0V18', sun, 3)))
await paint('dream-scholars', W, H, sky(day) + cloud(66, 74, 1) + cloud(560, 96, .9) + glow(642, 74, 34) + rect(0, 366, W, 114, '#6cc07a') +
  group(360, 372, 1, rect(-236, -160, 472, 160, '#f3c07f') + rect(-242, -170, 484, 14, '#a82a1d') + repeat(6, (i) => i === 2 || i === 3 ? '' : rr(-212 + i * 76, -128, 46, 58, 5, '#a8d6f8') + line(`M${-189 + i * 76} -128V-70`, '#fff', 4)) + path('M-88 -166L0 -226L88 -166Z', '#c9362a') + rect(-74, -166, 148, 166, '#ffe2a3') + circle(0, -184, 17, '#fff') + line('M0 -184V-194M0 -184H7', ink, 3) + rr(-32, -92, 64, 92, 6, blue) + rr(-68, -132, 136, 28, 5, ink) + text(0, -112, 'OUR SCHOOL', 18, '#fff')) +
  thrown(150, 116, -22, 1.15) + thrown(292, 74, 14) + thrown(446, 98, -12, 1.2) + thrown(556, 170, 26) +
  person(118, 446, 1.6, blue, { hat: hair('#3a2a26'), hold: arm('M12 -42L24 -72M-14 -42L-24 -70') }) + person(218, 458, 1.7, red, { face: '#b77953', hat: bun('#1d1a26'), hold: arm('M12 -42L26 -72', '#b77953') + turn(-22, -40, -30, rr(-5, -14, 10, 28, 3, '#fff') + rect(-5, -3, 10, 5, sun)) }) + person(332, 450, 1.62, leaf, { hat: mortar, face: '#c98d66' }) + person(442, 458, 1.7, '#7d55b8', { look: -1, hat: hair('#c98d3a'), hold: arm('M12 -42L24 -72') }) + person(552, 448, 1.6, sun, { look: -1, hat: mortar }) + person(646, 458, 1.66, '#e76d9b', { look: -1, hat: hair('#1d1a26'), face: '#b77953', hold: arm('M12 -42L24 -70M-14 -42L-26 -68', '#b77953') }))
// The Loop: one city block, seen from the bus stop.
let seed = 5
const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n
// One tower, over and over. The only differences are who is still at work.
const tower = (x, w, h, wall, lit) => group(x, 900 - h, 1,
  rect(0, 0, w, h, wall) + rect(0, 0, w * .16, h, '#0000001c') + rect(-6, -10, w + 12, 14, ink) +
  repeat(Math.floor((h - 40) / 44), (r) => repeat(Math.floor((w - 26) / 34), (c) => rr(20 + c * 34, 26 + r * 44, 22, 28, 3, rnd(9) < lit ? sun : '#ffffff40'))) )
const shop = (x, w, wall, awning, sign) => group(x, 1010, 1,
  rect(0, -150, w, 150, wall) + rect(-6, -158, w + 12, 14, ink) + rr(14, -134, w - 28, 30, 6, ink) + text(w / 2, -112, sign, 21, cream) +
  rr(18, -66, w * .46, 58, 4, '#cfe8fb') + rr(w * .64, -78, w * .24, 78, 4, ink) + circle(w * .84, -38, 4, sun) +
  repeat(6, (i) => path(`M${(w + 12) / 6 * i - 6} -98h${(w + 12) / 6}v20q${-(w + 12) / 12} 14 ${-(w + 12) / 6} 0z`, i % 2 ? cream : awning)))
await paint('town', 1200, 1200, `<defs>${grad('sky', ['#7cc3f2', '#cfeafb', '#fff1cf'])}</defs>` +
  rect(0, 0, 1200, 1200, 'url(#sky)') +
  circle(872, 330, 210, '#fff3c4') + circle(872, 330, 150, sun) +
  cloud(110, 190, 1.5) + cloud(560, 120, 1.05) + cloud(1010, 160, .9) +
  path('M0 560Q170 400 360 520T720 470T1200 540V1000H0Z', '#8fd0a4') + path('M0 640Q240 520 470 620T900 590T1200 650V1000H0Z', '#4fae7b') +
  path('M860 1000Q900 780 1010 700T1040 560L1066 556Q1110 700 1010 800T1010 1000Z', '#ffe7b0') +
  pine(1130, 640, .8) + pine(1085, 660, .6) + pine(60, 640, .7) +
  tower(20, 150, 376, '#3f6fd1', 2) + tower(200, 178, 496, '#2f55b4', 3) + tower(404, 150, 416, '#4c7be0', 2) + tower(580, 178, 528, '#27489c', 3) + tower(784, 144, 344, '#3f6fd1', 2) + tower(1084, 130, 304, '#4c7be0', 2) +
  rect(0, 880, 1200, 330, '#c8d6ee') + tree(120, 1006, 1.25) + tree(980, 1006, 1.35, '#2c9a69') +
  shop(196, 232, '#f7b5a6', red, 'BAKERY') + shop(464, 210, '#ffe2a3', '#1d8e93', 'COFFEE') + shop(706, 224, '#bfe0d2', '#f2832f', 'BOOKS') +
  rect(0, 1010, 1200, 16, '#93a9d4') + rect(0, 1026, 1200, 174, ink) + repeat(9, (i) => rr(-30 + i * 146, 1106, 84, 11, 5.5, '#ffffff66')) +
  group(1080, 1012, 1, rr(-60, -170, 6, 170, 3, ink) + rr(46, -170, 6, 170, 3, ink) + rr(-74, -182, 140, 18, 6, red) + rr(-50, -58, 92, 10, 4, '#7a4b33')) +
  repeat(5, (i) => person(1020 + i * 34 - (i > 2 ? 6 : 0), 1012, 1.12, ['#3f6fd1', '#5b84dd', '#27489c', '#4c7be0', '#3f6fd1'][i], { awake: false, look: -1, hat: i % 2 ? hair('#3a2a26') : '' })) +
  group(330, 1120, 1.7, rr(-120, -78, 240, 74, 14, red) + rr(-108, -66, 216, 30, 6, '#cfe8fb') + repeat(5, (i) => rect(-70 + i * 36, -66, 5, 30, red)) + circle(-68, -2, 17, ink) + circle(-68, -2, 7, '#9fb4dd') + circle(74, -2, 17, ink) + circle(74, -2, 7, '#9fb4dd') + rr(108, -30, 14, 10, 4, sun)) +
  person(640, 1012, 1.2, red, { hat: cap(ink) }), 900)

// The Real World: open country, seen from below. The road itself is drawn by the board.
await paint('world', 1000, 800, `<defs>${grad('sky', ['#bfe3f7', '#e8f5e4'])}</defs>` + rect(0, 0, 1000, 800, 'url(#sky)') +
  path('M0 90Q200 0 420 70T1000 40V800H0Z', '#a9dba9') + path('M0 250Q260 150 520 250T1000 210V800H0Z', '#8fce93') + path('M0 430Q240 340 500 430T1000 390V800H0Z', '#74c07f') + path('M0 620Q300 530 560 620T1000 580V800H0Z', '#5bb06f') +
  repeat(9, (i) => tree(40 + i * 118, 236 + i % 3 * 14, .5, i % 2 ? '#3f9d6a' : '#4fae7b')) + repeat(8, (i) => pine(94 + i * 122, 424 + i % 2 * 18, .62, i % 2 ? '#2c8a63' : '#23785a')) + repeat(8, (i) => tree(24 + i * 134, 612 + i % 2 * 16, .72, i % 2 ? '#2c8a63' : '#37a878')) + repeat(7, (i) => pine(86 + i * 142, 794, .84, '#1d7452')), 900)

// The strip of colour along the bottom of the home screen. It stretches to any width and only the sides are cropped.
if (!only.length || only.includes('land')) writeFileSync('public/land.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 460" preserveAspectRatio="xMidYMax slice">` +
  circle(1010, 150, 118, '#ffe48a') + circle(1010, 150, 88, sun) + path('M0 210Q210 70 520 150T1080 120T1600 170V460H0Z', '#8fd0a4') + path('M0 270Q340 150 720 230T1600 220V460H0Z', '#5bb880') +
  path('M930 460Q880 340 1010 296T1040 214L1064 212Q1130 296 1050 344T1130 460Z', '#ffe7b0') + path('M0 350Q420 270 900 330T1600 300V460H0Z', '#46a56e') +
  pine(150, 232, .9) + pine(214, 220, .7, '#2c8a63') + tree(330, 214, .8) + tree(470, 216, .6, '#37a878') + tree(1236, 210, .9) + tree(1330, 222, .7, '#37a878') + pine(1448, 226, .9) + pine(1510, 236, .7, '#2c8a63') + tree(640, 238, .7) + pine(716, 240, .62) +
  group(850, 236, .5, rect(-58, -52, 116, 52, '#fff') + path('M-70 -50L0 -104L70 -50Z', red) + rr(-14, -34, 28, 34, 3, blue)) + '</svg>\n')
console.log('dreams and places drawn')
