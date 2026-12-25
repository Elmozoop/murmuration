// Starlings at dusk. Nobody tells the flock what shape to make: each bird only watches a few neighbours,
// keeps its distance, turns the way they turn, and drifts back towards the roost. When there are words to
// write, each bird is given a spot in the lettering and flies tight circles there until it is let go.
import { FULL, context, program } from './gl.js';

const SKY = `#version 300 es
precision highp float; uniform vec2 size; uniform float time; out vec4 color;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float cloud(vec2 p){ return noise(p)*.5+noise(p*2.)*.25+noise(p*4.)*.15+noise(p*8.)*.1; }
void main(){
  vec2 uv = gl_FragCoord.xy / size; float wide = size.x / size.y, x = (uv.x - .5) * wide;
  float y = (uv.y - .16) / .84;
  vec3 c = mix(vec3(1., .56, .24), vec3(.97, .38, .36), smoothstep(0., .26, y));
  c = mix(c, vec3(.55, .27, .5), smoothstep(.2, .58, y)); c = mix(c, vec3(.16, .13, .34), smoothstep(.5, 1., y));
  vec2 sun = vec2(.22 * min(wide, 1.4), .05); float s = length(vec2(x, y) - sun);
  c += vec3(1., .55, .2) * exp(-s * 4.) * .6; c = mix(c, vec3(1., .93, .7), smoothstep(.062, .056, s));
  float k = cloud(vec2(x * 1.6 + time * .008, y * 7.)); 
  c = mix(c, c * vec3(1.18, .8, .82) + vec3(.1, .02, .02), smoothstep(.5, .75, k) * smoothstep(0., .2, y) * .7);
  float hill = .02 + .035 * noise(vec2(x * 2.2 + 3., 1.)) + .012 * noise(vec2(x * 11., 2.));
  c = mix(c, vec3(.3, .13, .25), smoothstep(hill + .004, hill, y));
  if (uv.y < .16) {
    float dp = .16 - uv.y; vec2 w = vec2(x + (noise(vec2(x * 9., dp * 190. + time * 1.4)) - .5) * dp * .5, dp);
    c = mix(vec3(.92, .4, .27), vec3(.24, .13, .3), smoothstep(0., .16, dp));
    c += vec3(1., .62, .28) * exp(-abs(w.x - sun.x) * 13.) * (.35 + .65 * noise(vec2(x * 14., dp * 300. + time * 2.)));
  }
  float reed = 0.; for (int i = 0; i < 3; i++) { float n = 60. + 40. * float(i), q = x * n + sin(uv.y * 20. + time * .7 + float(i)) * .22 * uv.y * 10., id = floor(q);
    float h = (.03 + .13 * hash(vec2(id, float(i)))) * smoothstep(.15, .75, abs(x) / wide * 2.); reed = max(reed, smoothstep(.34 * (1. - uv.y / h), .0, abs(fract(q) - .5) - .06) * step(uv.y, h)); }
  c = mix(c, vec3(.09, .04, .1), reed);
  color = vec4(c, 1);
}`;
const BIRD = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec3 vel; layout(location=2) in float beat;
uniform float wide, time, shift, dark; out float far;
void main(){
  vec3 f = normalize(vel), s = normalize(cross(f, vec3(0, 1, 0))), u = cross(s, f);
  float flap = sin(time * 15. + beat * 6.28) * .75;
  vec3 v[6] = vec3[6](vec3(.6,0,0), vec3(-.12,1.,1.), vec3(-.45,0,0), vec3(.6,0,0), vec3(-.12,-1.,1.), vec3(-.45,0,0));
  vec3 q = v[gl_VertexID];
  vec3 p = at + (f * q.x + s * q.y + u * q.z * flap) * .6;
  float z = p.z + 78.; far = clamp((z - 45.) / 75., 0., 1.) * (1. - dark);
  gl_Position = vec4(p.x * 1.9 / wide / max(1., .95 / wide), (p.y * 1.9 / max(1., .95 / wide) + shift * z), 0, z);
}`;
const INK = `#version 300 es
precision highp float; in float far; out vec4 color;
void main(){ color = vec4(mix(vec3(.07, .03, .1), vec3(.36, .17, .32), far), 1); }`;

export function flock(canvas) {
  const gl = context(canvas), sky = program(gl, FULL, SKY), bird = program(gl, BIRD, INK);
  const N = 5200, S = 7, data = new Float32Array(N * S), turn = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 20, o = i * S;
    data.set([Math.cos(a) * r, Math.random() * 14 - 7, Math.sin(a) * r * 0.7, 9 + Math.random() * 3, Math.random() * 2 - 1, Math.random() * 6 - 3, Math.random()], o);
  }
  const sheet = gl.createVertexArray(), none = gl.createVertexArray(), buffer = gl.createBuffer();
  gl.bindVertexArray(sheet); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, S * 4, off); gl.vertexAttribDivisor(i, 1); });

  const CELL = 3.2, G = 48, head = new Int32Array(G * G * G), next = new Int32Array(N);
  const slot = v => Math.min(G - 1, Math.max(0, Math.floor(v / CELL) + G / 2));
  let hawk = null, frame = 0, writing = null, dark = 0;
  const spot = new Float32Array(N * 3), leave = new Float32Array(N);

  /** Hand every bird a place in the lettering. Matching both from left to right keeps paths from crossing. */
  function assign(points, t) {
    const birds = Array.from({ length: N }, (_, i) => i).sort((a, b) => data[a * S] - data[b * S]);
    const places = Array.from({ length: N }, () => points[Math.floor(Math.random() * points.length)]).sort((a, b) => a[0] - b[0]);
    birds.forEach((i, k) => {
      spot.set([places[k][0], places[k][1], (Math.random() - 0.5) * 3], i * 3);
      leave[i] = k / N * 1.3 + Math.random() * 0.5; // the word sweeps in, and out again, from the left
    });
    writing = { from: t, until: t + 9 };
  }

  const seated = (i, t) => writing && t > writing.from + leave[i] && t < writing.until + leave[i];
  function steer(i, t) {
    const o = i * S, x = data[o], y = data[o + 1], z = data[o + 2];
    if (seated(i, t)) {
      const a = t * 5 + data[o + 6] * 6.28, k = i * 3;
      const dx = spot[k] + Math.cos(a) * 0.45 - x, dy = spot[k + 1] + Math.sin(a) * 0.3 - y, dz = spot[k + 2] + Math.sin(a) * 0.5 - z;
      const d = Math.hypot(dx, dy, dz) || 1, v = Math.min(34, d * 4.5) / d;
      let fx = (dx * v - data[o + 3]) * 7, fy = (dy * v - data[o + 4]) * 7, fz = (dz * v - data[o + 5]) * 7;
      if (hawk) { const hx = x - hawk.x, hy = y - hawk.y, h = Math.hypot(hx, hy) + 0.5; if (h < 11) { const w = (11 - h) * 40 / h; fx += hx * w; fy += hy * w; fz += (data[o + 6] - 0.5) * 300; } }
      turn[k] = fx; turn[k + 1] = fy; turn[k + 2] = fz; return;
    }
    const cx = slot(x), cy = slot(y), cz = slot(z);
    let n = 0, ax = 0, ay = 0, az = 0, mx = 0, my = 0, mz = 0, sx = 0, sy = 0, sz = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const X = cx + a, Y = cy + b, Z = cz + c;
      if (X < 0 || Y < 0 || Z < 0 || X >= G || Y >= G || Z >= G) continue;
      let seen = 0;
      for (let j = head[(X * G + Y) * G + Z]; j >= 0 && seen < 5; j = next[j], seen++) {
        if (j === i) continue;
        const q = j * S, dx = data[q] - x, dy = data[q + 1] - y, dz = data[q + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d > CELL * CELL) continue;
        n++; ax += data[q + 3]; ay += data[q + 4]; az += data[q + 5]; mx += dx; my += dy; mz += dz;
        if (d < 2.6) { const w = 1 / (d + 0.15); sx -= dx * w; sy -= dy * w; sz -= dz * w; }
      }
    }
    // the roost drifts about, and the pull back to it grows with distance
    const hx = Math.sin(t * 0.23) * 17 + Math.sin(t * 0.61) * 5, hy = 3 + Math.sin(t * 0.37) * 5, hz = Math.cos(t * 0.29) * 12;
    let fx = (hx - x) * 0.3, fy = (hy - y) * 0.55, fz = (hz - z) * 0.4;
    if (n) { fx += (ax / n - data[o + 3]) * 3.4 + mx / n * 2.2 + sx * 10; fy += (ay / n - data[o + 4]) * 3.4 + my / n * 2.2 + sy * 10; fz += (az / n - data[o + 5]) * 3.4 + mz / n * 2.2 + sz * 10; }
    // slow waves of turning that sweep through the flock
    fx += Math.sin(z * 0.16 + t * 1.1) * 5; fy += Math.sin(x * 0.14 - t * 0.9) * 5.5; fz += Math.cos(x * 0.12 + t * 0.7) * 5;
    if (hawk) { const dx = x - hawk.x, dy = y - hawk.y, d = Math.hypot(dx, dy, z * 0.35) + 0.5; if (d < 15) { const w = (15 - d) * 11 / d; fx += dx * w; fy += dy * w; fz += z * 0.35 * w; } }
    if (y < -14) fy += (-14 - y) * 12;
    turn[i * 3] = fx; turn[i * 3 + 1] = fy; turn[i * 3 + 2] = fz;
  }
  return {
    /** Write words. `layout(halfWidth, halfHeight)` returns points around (0, 0), y up, in the flock's own units. */
    write(layout, t) {
      const wide = canvas.width / canvas.height, k = 78 * Math.max(1, 0.95 / wide) / 1.9;
      const points = layout(wide * k * 0.86, k * 0.5);
      if (points.length) assign(points.map(([x, y]) => [x, y + 0.02 * k]), t);
      return points.length > 0;
    },
    get busy() { return !!writing; },
    point(x, y, down, wide) { const k = 78 * Math.max(1, 0.95 / wide) / 1.9; hawk = down ? { x: x * wide * k, y: (y - 0.22) * k } : null; },
    move(t, dt) {
      dt = Math.min(dt, 1 / 30);
      if (writing && t > writing.until + 2) writing = null;
      const settled = writing && t > writing.from + 1.5 && t < writing.until + 0.6;
      dark += ((settled ? 1 : 0) - dark) * Math.min(1, dt * 2.5);
      head.fill(-1);
      for (let i = 0; i < N; i++) { const o = i * S, k = (slot(data[o]) * G + slot(data[o + 1])) * G + slot(data[o + 2]); next[i] = head[k]; head[k] = i; }
      // half the birds look around each frame; the rest keep doing what they were doing
      for (let i = frame++ % 2; i < N; i += 2) steer(i, t);
      for (let i = 0; i < N; i++) {
        const o = i * S; let vx = data[o + 3] + turn[i * 3] * dt, vy = data[o + 4] + turn[i * 3 + 1] * dt, vz = data[o + 5] + turn[i * 3 + 2] * dt;
        const v = Math.hypot(vx, vy, vz) || 1, w = (seated(i, t) ? Math.min(38, v) : Math.min(22, Math.max(11, v))) / v; vx *= w; vy *= w; vz *= w;
        data[o + 3] = vx; data[o + 4] = vy; data[o + 5] = vz; data[o] += vx * dt; data[o + 1] += vy * dt; data[o + 2] += vz * dt;
      }
    },
    draw(t) {
      const wide = canvas.width / canvas.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bindVertexArray(none); gl.useProgram(sky.p); gl.uniform2f(sky.at.size, canvas.width, canvas.height); gl.uniform1f(sky.at.time, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(sheet); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.useProgram(bird.p); gl.uniform1f(bird.at.wide, wide); gl.uniform1f(bird.at.time, t); gl.uniform1f(bird.at.shift, 0.22); gl.uniform1f(bird.at.dark, dark); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, N);
    },
  };
}
