// The logo and every app icon made from it.
import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'

// One toy capsule against the night, and the two capsules of the big choice, in the same ink.
const pill = (c, low) => `<rect x="70" y="164" width="372" height="184" rx="92" fill="#f7e3bd"/><path d="M256 164h94a92 92 0 0 1 0 184h-94z" fill="${c}"/><path d="M75 278a92 92 0 0 0 87 70H350a92 92 0 0 0 87-70q-24 36-70 36H146q-50 0-71-36z" fill="${low}"/><path d="M142 200h84M286 198h66" stroke="#fff" stroke-width="15" stroke-linecap="round" opacity=".85" fill="none"/><path d="M256 166V346" stroke="#2b1a1e" stroke-width="13"/><rect x="70" y="164" width="372" height="184" rx="92" fill="none" stroke="#2b1a1e" stroke-width="15"/>`
const svg = (box, art) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${art}</svg>\n`
await writeFile('public/mark.svg', svg('0 0 512 512', `<rect width="512" height="512" rx="112" fill="#39273a"/><g fill="#f5b93a"><circle cx="96" cy="96" r="7"/><circle cx="398" cy="78" r="9"/><circle cx="442" cy="396" r="6"/><circle cx="120" cy="420" r="8"/></g><g transform="rotate(-30 256 256)">${pill('#e5514c', '#2b1a1e2e')}</g>`))
await writeFile('public/pill-red.svg', svg('56 90 400 332', `<g transform="rotate(-22 256 256)">${pill('#e5514c', '#2b1a1e2e')}</g>`))
await writeFile('public/pill-blue.svg', svg('56 90 400 332', `<g transform="rotate(22 256 256) scale(-1 1) translate(-512 0)">${pill('#3f8fc4', '#2b1a1e2e')}</g>`))
const mark = await readFile('public/mark.svg')
const base = '#39273a'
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
