import { flock } from './flock.js';
import { fromHash, layout, tidy, toHash } from './message.js';

const $ = id => document.getElementById(id), canvas = $('sky');
let birds, clock = 8, last = 0, paused = false, sharp = 1, slow = 0, waiting = null, from = null, asked = '';

try { birds = flock(canvas); } catch (e) { console.error(e); $('note').textContent = 'This browser can’t draw the birds. Try a recent version of Chrome, Edge, Firefox or Safari.'; }

function fit() {
  const k = Math.min(devicePixelRatio || 1, 2) * sharp, w = Math.max(2, Math.round(canvas.clientWidth * k)), h = Math.max(2, Math.round(canvas.clientHeight * k));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
function loop(t) {
  requestAnimationFrame(loop);
  const gap = (t - last) / 1000, step = Math.min(gap, 0.05); last = t;
  if (paused || !birds || !canvas.clientWidth) return;
  if (gap < 2) slow = gap > 0.03 ? slow + (gap > 0.1 ? 4 : 1) : 0;
  if (slow > 20 && sharp > 0.4) { sharp *= 0.8; slow = 0; } // fewer pixels on slower machines
  fit(); clock += step;
  if (waiting && clock >= waiting.at) { birds.write((w, h) => layout(waiting.text, w, h), clock); waiting = null; }
  birds.move(clock, step); birds.draw(clock);
}

/** Ask the flock to write something, `delay` seconds from now. */
function write(text, delay = 0) { asked = text = tidy(text); if (text) waiting = { text, at: clock + delay }; }

$('form').onsubmit = e => {
  e.preventDefault();
  const text = tidy($('text').value);
  if (!text) return $('text').focus();
  if (paused) $('pause').click();
  $('text').blur(); $('note').textContent = '';
  try { history.replaceState(null, '', '#' + toHash(text)); } catch { /* the birds still write it */ }
  write(text);
};
addEventListener('hashchange', () => { const m = fromHash(location.hash); if (m) { $('text').value = m; write(m, 0.5); } });
$('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? 'Play' : 'Pause'; };

// Inside another page we can't know the address people would open, so the button only shows when we can.
$('copy').hidden = window.self !== window.top;
$('copy').onclick = async () => {
  const text = tidy($('text').value) || asked, link = location.href.split('#')[0] + '#' + toHash(text);
  try { await navigator.clipboard.writeText(link); $('note').textContent = 'Link copied. Whoever opens it sees the birds write this.'; } catch { $('note').textContent = link; }
};

const tell = (e, down) => birds?.point(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, down, innerWidth / innerHeight);
canvas.addEventListener('pointerdown', e => { from = e.pointerId; $('text').blur(); try { canvas.setPointerCapture(from); } catch { /* already gone */ } tell(e, true); });
canvas.addEventListener('pointermove', e => { if (e.pointerId === from) tell(e, true); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => { if (e.pointerId === from) { from = null; tell(e, false); } });

// let the flock find its shape before anyone sees it
for (let i = 0; birds && i < 200; i++) birds.move(clock += 1 / 60, 1 / 60);

const sent = fromHash(location.hash);
$('text').value = sent;
document.fonts.load('700 40px "Familjen Grotesk"').catch(() => {}).finally(() => write(sent || 'hello', 3));
if (matchMedia('(prefers-reduced-motion: reduce)').matches) { fit(); birds?.draw(clock); $('pause').click(); }
requestAnimationFrame(loop);
