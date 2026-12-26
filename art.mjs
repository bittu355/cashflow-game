// The logo and every app icon made from it.
import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'
import { blue, red, rr } from './poster-kit.mjs'

// Three capsules, each taller than the last. The third one is the way out.
const capsule = (x, top, colours) => rr(x, top, 84, 392 - top, 42, colours[1]) +
  `<path d="M${x} ${(392 + top) / 2}V${top + 42}a42 42 0 0 1 84 0V${(392 + top) / 2}Z" fill="${colours[0]}"/>`
await writeFile('public/mark.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${
  rr(0, 0, 512, 512, 116, blue)}${capsule(104, 236, ['#f3f6fe', '#9fb9ee'])}${capsule(214, 176, ['#f3f6fe', '#9fb9ee'])}${
  capsule(324, 112, [red, '#fff'])}</svg>\n`)
const mark = await readFile('public/mark.svg')
const base = blue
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
