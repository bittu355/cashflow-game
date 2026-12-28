// The two capsules, the city and the eight dreams, traced in a headless browser from the shaders in art/.
// Run it on a computer with a graphics card. Name a picture to draw only that one.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { dreams } from './src/dreams.ts'
import { glyphs } from './src/glyphs.ts'

const only = process.argv.slice(2)
const wanted = (name) => !only.length || only.includes(name)
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('console', (message) => console.log(message.text()))
async function render(name, shader, w, h, values, out = w, quality = 86) {
  if (!wanted(name)) return
  const data = await page.evaluate(([source, w, h, values]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true })
    const program = gl.createProgram()
    for (const [type, text] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, source]]) {
      const part = gl.createShader(type)
      gl.shaderSource(part, text)
      gl.compileShader(part)
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(part))
      gl.attachShader(program, part)
    }
    gl.linkProgram(program)
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(gl.getAttribLocation(program, 'p'))
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
    gl.uniform2f(gl.getUniformLocation(program, 'R'), w, h)
    for (const key in values) gl.uniform1f(gl.getUniformLocation(program, key), values[key])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return canvas.toDataURL('image/png')
  }, [readFileSync(`art/${shader}.glsl`, 'utf8'), w, h, values])
  let image = sharp(Buffer.from(data.split(',')[1], 'base64'))
  if (shader === 'pill') image = image.trim()
  await image.resize(out).webp({ quality, alphaQuality: 90 }).toFile(`public/${name}.webp`)
}
await render('pill-red', 'pill', 1200, 933, { blue: 0, turn: 1 }, 560)
await render('pill-blue', 'pill', 1200, 933, { blue: 1, turn: -1 }, 560)
await render('city', 'city', 1200, 1200, {}, 900, 72)
for (const [id, dream] of dreams.entries()) await render(`dream-${dream.id}`, 'dream', 1620, 1080, { id }, 1080, 84)
await browser.close()

// Two sheets of code used as stencils. They hold alternate columns, so the columns can fall at two speeds.
const [cols, rows, w, h] = [24, 20, 20, 28]
let seed = 41
const rnd = (max) => (seed = (seed * 16807) % 2147483647) % max
for (const half of [0, 1]) {
  if (!wanted('code')) continue
  let art = ''
  for (let x = half; x < cols; x += 2) {
    const starts = [rnd(rows), rnd(rows)]
    for (let y = 0; y < rows; y++) {
      const run = Math.max(...starts.map((s) => 1 - ((s - y + rows) % rows) / rows))
      art += `<path transform="translate(${x * w + 1} ${y * h + 1}) scale(1.8 1.85)" d="${glyphs[rnd(glyphs.length)]}" opacity="${(0.34 + 0.66 * run ** 2).toFixed(2)}"/>`
    }
  }
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * w}" height="${rows * h}"><g fill="none" stroke="#fff" stroke-width="1.75" stroke-linecap="square">${art}</g></svg>`))
    .webp({ lossless: true }).toFile(`public/code-${half + 1}.webp`)
}
console.log('capsules, city, dreams and code drawn')
