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

export const ink = '#2b1a1e'
export const blue = '#3f8fc4'
export const red = '#e5514c'
export const sun = '#f5b93a'
export const cream = '#fbeccb'
export const leaf = '#4f9a4a'

// People from a picture book: a big round head, dot eyes and a smile.
// The origin is the ground between the feet and a grown-up is 76 units tall. Hands start at 12, -40.
export const person = (x, y, s, clothes, { face = '#e9c3a6', awake = true, look = 1, hat = '', hold = '' } = {}) =>
  `<g transform="translate(${x} ${y}) scale(${s * look} ${s})">` +
  line('M-5 -20V-1.5M5.4 -20V-1.5', ink, 5) +
  rect(-2.6, -58, 5.6, 8, face) +
  path('M-4 -54Q-13 -52.5 -13.4 -45L-14.6 -13.5Q-7 -10.5 -1 -12.5L.6 -30L3.4 -12.5Q9 -10.5 14.6 -13.5L13.4 -45Q13 -52.5 4.4 -54L.4 -49Z', clothes) +
  path('M.4 -49L4.4 -54Q13 -52.5 13.4 -45L14.6 -13.5Q9 -10.5 3.4 -12.5L.6 -30Z', '#00000024') +
  `<ellipse cx=".4" cy="-65" rx="10" ry="10.5" fill="${face}"/>` +
  (awake ? bare(circle(1.6, -65.4, 1.35, ink) + circle(7, -65.4, 1.35, ink)) + line('M1.8 -60.6q2.6 2.4 5 0', ink, 1.3) : '') +
  `<g transform="translate(-.1 16) scale(1.27)">${hat}</g>` + hold +
  '</g>'
export const hair = (c) => path('M-7.6 -62Q-9.6 -75.4 1 -75.6Q9.6 -75.4 8.4 -67.6Q3 -71.4 -3.4 -69.4Q-4 -65.4 -5 -61Z', c)
export const bun = (c) => circle(-8.4, -71, 4, c) + hair(c)
export const cap = (c) => path('M-7.8 -66.6Q-7.6 -75.6 .8 -75.8Q8.4 -75.6 8.4 -67.6Z', c) + rr(4, -69.4, 10, 2.6, 1.3, c)
export const beanie = (c) => path('M-8 -65.4Q-8.4 -77 .4 -77Q9 -77 8.6 -65.4Z', c) + rr(-8.4, -68, 17.4, 3.6, 1.8, '#ffffff44')

// Every shape in a picture gets the same ink outline, except the few that are only light or shade.
export const bare = (art) => `<g stroke="none">${art}</g>`
export const inked = (art) => `<g stroke="${ink}" stroke-width="1.7" stroke-linejoin="round">${art.replace(/fill="(#[0-9a-f]{8}|#[0-9a-f]{4})"/gi, 'fill="$1" stroke="none"').replaceAll('<text ', '<text stroke="none" ')}</g>`
export const graded = (image) => image.modulate({ saturation: 0.88 }).recomb([[0.98, 0.06, 0], [0.02, 0.95, 0.01], [0.02, 0.05, 0.8]])

export const tree = (x, y, s = 1, c = leaf) =>
  group(x, y, s, rect(-4, -34, 8, 34, '#7a4b33') + circle(0, -56, 28, c) + circle(-20, -44, 18, c) + circle(20, -45, 19, c) + circle(8, -68, 12, '#ffffff22'))
export const pine = (x, y, s = 1, c = '#1d7452') =>
  group(x, y, s, rect(-3, -14, 6, 14, '#7a4b33') + path('M0 -92L22 -48H12L28 -12H-28L-12 -48H-22Z', c) + path('M0 -92L22 -48H12L28 -12H6Z', '#00000018'))
export const cloud = (x, y, s = 1, c = '#fff') =>
  group(x, y, s, circle(0, 0, 18, c) + circle(26, -13, 26, c) + circle(56, -3, 20, c) + rr(-16, 0, 90, 19, 9.5, c))
