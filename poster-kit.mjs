export const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
export const rect = (x, y, w, h, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
export const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
export const path = (d, c) => `<path d="${d}" fill="${c}"/>`
export const group = (x, y, s, body) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`
export const grad = (id, colors) =>
  `<linearGradient id="${id}" x2="0%" y2="100%">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
