export const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
export const rect = (x, y, w, h, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
export const rr = (x, y, w, h, r, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
export const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
export const path = (d, c) => `<path d="${d}" fill="${c}"/>`
export const line = (d, c, w = 4) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
export const group = (x, y, s, body) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`
export const turn = (x, y, angle, body) => `<g transform="translate(${x} ${y}) rotate(${angle})">${body}</g>`
export const grad = (id, colors) =>
  `<linearGradient id="${id}" x2="0%" y2="100%">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
export const text = (x, y, words, size, c, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Helvetica, Arial, sans-serif" font-weight="800" font-size="${size}" fill="${c}">${words}</text>`

export const ink = '#14204a'
export const blue = '#2f55b4'
export const red = '#ee4130'
export const sun = '#ffcf3d'
export const cream = '#fff6e3'
export const leaf = '#23875c'

// Everyone in this world is a capsule: a face in the top half and clothes in the bottom half.
// The origin is the ground between the feet and a grown-up is 76 units tall.
export const person = (x, y, s, clothes, { face = '#f7d9c4', awake = true, look = 1, hat = '', hold = '' } = {}) =>
  `<g transform="translate(${x} ${y}) scale(${s * look} ${s})">` +
  line('M-6 -12V-1M6 -12V-1', ink, 5) +
  rr(-17, -76, 34, 66, 17, clothes) +
  path('M-17 -59a17 17 0 0 1 34 0v15h-34z', face) +
  (awake
    ? circle(1, -58, 2.6, ink) + circle(11, -58, 2.6, ink) + line('M2 -50q4 4 8 0', ink, 2.4)
    : line('M-1 -58h5M8 -58h5', ink, 2.4)) +
  hat + hold +
  '</g>'
export const hair = (c) => path('M-18 -58a18 19 0 0 1 36 -1q-7 -9 -17 -9t-19 10z', c)
export const bun = (c) => circle(-9, -77, 7, c) + hair(c)
export const cap = (c) => path('M-18 -61a18 17 0 0 1 36 0z', c) + rr(10, -65, 18, 5, 2.5, c)
export const beanie = (c) => path('M-18 -60a18 19 0 0 1 36 0z', c) + rr(-19, -63, 38, 7, 3.5, '#ffffff55') + circle(0, -80, 5, c)

export const tree = (x, y, s = 1, c = leaf) =>
  group(x, y, s, rect(-4, -34, 8, 34, '#7a4b33') + circle(0, -56, 28, c) + circle(-20, -44, 18, c) + circle(20, -45, 19, c) + circle(8, -68, 12, '#ffffff22'))
export const pine = (x, y, s = 1, c = '#1d7452') =>
  group(x, y, s, rect(-3, -14, 6, 14, '#7a4b33') + path('M0 -92L22 -48H12L28 -12H-28L-12 -48H-22Z', c) + path('M0 -92L22 -48H12L28 -12H6Z', '#00000018'))
export const cloud = (x, y, s = 1, c = '#fff') =>
  group(x, y, s, circle(0, 0, 18, c) + circle(26, -13, 26, c) + circle(56, -3, 20, c) + rr(-16, 0, 90, 19, 9.5, c))
