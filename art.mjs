// The logo and every app icon made from it.
import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'

// One red capsule in the dark, drawn as shapes so it stays sharp at any size.
await writeFile('public/mark.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a5e"/><stop offset=".22" stop-color="#e3172a"/><stop offset=".66" stop-color="#a90515"/><stop offset="1" stop-color="#ff4d49"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>
<radialGradient id="b" cy=".62"><stop offset="0" stop-color="#12331f"/><stop offset="1" stop-color="#000"/></radialGradient></defs>
<rect width="512" height="512" rx="112" fill="url(#b)"/><g transform="rotate(-30 256 256)"><rect x="76" y="170" width="360" height="172" rx="86" fill="url(#g)"/><path d="M252 162h98a94 94 0 0 1 0 188h-98z" fill="url(#g)"/><path d="M252 162v188" stroke="#5e000a" stroke-width="5" opacity=".7"/><rect x="118" y="186" width="122" height="17" rx="8.5" fill="url(#s)"/><rect x="266" y="179" width="112" height="18" rx="9" fill="url(#s)"/></g></svg>\n`)
const mark = await readFile('public/mark.svg')
const base = '#000'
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
