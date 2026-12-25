// Turning a message into the end of a link and back, and into points for the birds to fly to.
export const LONGEST = 40;
export const tidy = text => [...text.normalize('NFC').replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('');

/** "Hello Asha" becomes #Hello-Asha. Anything beyond plain letters and digits is spelled out as hex after "x-". */
export function toHash(text) {
  text = tidy(text);
  if (/^[A-Za-z0-9 ]+$/.test(text) && text.includes(' ')) return text.startsWith('x ') ? hex(text) : text.replace(/ /g, '-');
  return /^[A-Za-z0-9]+$/.test(text) && !/^(settings|sidebar|customize|upgrade|downloads)$/.test(text) ? text : text ? hex(text) : '';
}
const hex = text => 'x-' + [...new TextEncoder().encode(text)].map(b => b.toString(16).padStart(2, '0')).join('');

export function fromHash(hash) {
  hash = hash.replace(/^#/, '');
  if (/^x-([0-9a-f]{2})+$/.test(hash)) return tidy(new TextDecoder().decode(Uint8Array.from(hash.slice(2).match(/../g), h => parseInt(h, 16))));
  return /^[A-Za-z0-9-]+$/.test(hash) ? tidy(hash.replace(/-/g, ' ')) : '';
}

/** Every way of breaking words into up to `most` lines, as lists of lines. */
export function breaks(words, most) {
  if (!words.length) return [];
  const all = [[words.join(' ')]];
  if (most > 1) for (let i = 1; i < words.length; i++) for (const rest of breaks(words.slice(i), most - 1)) all.push([words.slice(0, i).join(' '), ...rest]);
  return all;
}

/** Draw the words out of sight as large as they fit, then read back which spots are inked. */
export function layout(text, halfWidth, halfHeight) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), SIZE = 100, LINE = 1.08;
  const font = s => `700 ${s}px "Familjen Grotesk", system-ui, sans-serif`;
  g.font = font(SIZE);
  let best = null;
  for (const lines of breaks(text.split(' '), 4)) {
    const w = Math.max(...lines.map(l => g.measureText(l).width)) / SIZE, size = Math.min(2 * halfWidth / w, 2 * halfHeight / (lines.length * LINE), halfHeight * 1.1);
    if (!best || size > best.size * 1.02) best = { lines, size };
  }
  if (!best) return [];
  const k = 6, W = c.width = Math.ceil(halfWidth * 2 * k), H = c.height = Math.ceil(halfHeight * 2.3 * k);
  g.font = font(best.size * k); g.textAlign = 'center'; g.textBaseline = 'middle';
  best.lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (best.lines.length - 1) / 2) * best.size * LINE * k));
  const ink = g.getImageData(0, 0, W, H).data, points = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (ink[(y * W + x) * 4 + 3] > 128) points.push([(x - W / 2) / k, (H / 2 - y) / k]);
  return points;
}
