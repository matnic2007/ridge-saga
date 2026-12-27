// How bodies move: smooth paths between poses, weight, planted feet, cloth, and falling over.
import * as T from './vendor/three.module.min.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- Poses as plain numbers ----------
const SPEC = [['hip', 3], ['pitch', 1, 60], ['roll', 1, 60], ['twist', 1, 60], ['bend', 1, 60], ['nod', 1, 60], ['turn', 1, 60], ['hl', 3], ['hr', 3], ['fl', 3], ['fr', 3], ['el', 3, 4], ['er', 3, 4], ['kl', 3, 4], ['kr', 3, 4], ['fpl', 1, 60], ['fpr', 1, 60], ['wd', 3, 3], ['ww', 1, 3], ['two', 1, 3], ['slide', 1, 3], ['shrug', 1, 20], ['tilt', 1, 60], ['lie', 1, 6], ['edge', 1, 4]];
export const AT = {}; let N = 0; const UNIT = []; for (const [k, n, u] of SPEC) { AT[k] = N; for (let i = 0; i < n; i++) UNIT.push(1 / (u || 1)); N += n; }
export { N };
export const flat = (p, o = new Float64Array(N)) => { for (const [k, n] of SPEC) { const v = p[k], a = AT[k]; if (n === 1) o[a] = +v || 0; else for (let i = 0; i < n; i++) o[a + i] = v ? v[i] : 0; } return o; };
const unflat = (o, like) => { const p = { ...like }; for (const [k, n] of SPEC) { const a = AT[k]; p[k] = n === 1 ? o[a] : (k === 'hl' || k === 'hr') ? [o[a], o[a + 1], o[a + 2], like[k][3]] : [o[a], o[a + 1], o[a + 2]]; } return p; };
// A smooth curve through every key. It only slows down where the movement really turns around, so swings carry through instead of stopping at each pose.
export function curve(keys, loop) {
  const K = keys.map(([t, p]) => ({ t, p, f: flat(p) })); K.forEach((k, i) => { if (!k.p.wd) { const q = K[i - 1]?.p.wd ? K[i - 1] : K.slice(i).find(x => x.p.wd) || K.find(x => x.p.wd); if (q) for (let e = 0; e < 3; e++) k.f[AT.wd + e] = q.f[AT.wd + e]; } });
  if (loop) K.push({ ...K[0], t: 1 + K[0].t }); const n = K.length, S = K.map(() => new Float64Array(N));
  for (let c = 0; c < N; c++) for (let i = 0; i < n; i++) { const a = i ? i - 1 : loop ? n - 2 : -1, b = i < n - 1 ? i : loop ? 0 : -1; if (a < 0 || b < 0) continue; const ha = K[a + 1].t - K[a].t, hb = K[b + 1].t - K[b].t; if (ha < 1e-6 || hb < 1e-6) continue; const da = (K[a + 1].f[c] - K[a].f[c]) / ha, db = (K[b + 1].f[c] - K[b].f[c]) / hb; if (da * db > 0) S[i][c] = 3 * (ha + hb) / ((2 * hb + ha) / da + (hb + 2 * ha) / db); }
  const o = new Float64Array(N); return u => {
    if (loop) { u = ((u % 1) + 1) % 1; if (u < K[0].t) u += 1; } else u = clamp(u, 0, 1); let i = 0; while (i < n - 2 && u > K[i + 1].t) i++; const A = K[i], B = K[i + 1], h = Math.max(1e-5, B.t - A.t), t = clamp((u - A.t) / h, 0, 1), t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = -2 * t3 + 3 * t2, d = t3 - t2;
    for (let q = 0; q < N; q++) o[q] = a * A.f[q] + b * h * S[i][q] + c * B.f[q] + d * h * S[i + 1][q]; return unflat(o, t < .5 ? A.p : B.p);
  };
}

// ---------- Joining one action to the next ----------
// Whenever the target jumps, keep the old position and speed and let the difference die away. Nothing ever pops.
export class Glide {
  constructor() { this.x = new Float64Array(N); this.v = new Float64Array(N); this.o = new Float64Array(N); this.ov = new Float64Array(N); this.out = new Float64Array(N); this.on = false; this.skip = 0; }
  step(t, dt, w = 15) {
    const { x, v, o, ov, out } = this; if (!this.on || dt <= 0) { x.set(t); v.fill(0); o.fill(0); ov.fill(0); out.set(t); this.on = dt > 0; this.skip = 1; return out; }
    let jump = 0; if (this.skip <= 0) for (let i = 0; i < N; i++) jump = Math.max(jump, Math.abs((t[i] - x[i]) / dt - v[i]) * UNIT[i]);
    if (jump > 3 + 95 * dt) { for (let i = 0; i < N; i++) { o[i] += x[i] - t[i]; ov[i] += v[i]; x[i] = t[i]; v[i] = 0; } this.skip = 2; }
    else { for (let i = 0; i < N; i++) { const nv = (t[i] - x[i]) / dt; if (this.skip === 1) ov[i] -= nv; v[i] = nv; x[i] = t[i]; } } if (this.skip > 0) this.skip--;
    const e = Math.exp(-w * dt); for (let i = 0; i < N; i++) { const j = ov[i] + w * o[i]; o[i] = e * (o[i] + j * dt); ov[i] = e * (ov[i] - w * j * dt); out[i] = t[i] + o[i]; } return out;
  }
}
// A loose thing on a spring, pushed around by whatever it hangs from
export class Spring { constructor(hz, z, max) { this.w = hz * 6.283; this.z = z; this.max = max; this.x = V(); this.v = V(); } step(push, dt) { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { this.v.addScaledVector(push, h).addScaledVector(this.x, -this.w * this.w * h).multiplyScalar(Math.exp(-2 * this.z * this.w * h)); this.x.addScaledVector(this.v, h); } if (this.x.length() > this.max) { this.x.setLength(this.max); this.v.multiplyScalar(.6); } return this.x; } reset() { this.x.set(0, 0, 0); this.v.set(0, 0, 0); } }

// ---------- Feet that stay where they're put ----------
export class Feet {
  constructor() { this.f = [{}, {}]; this.on = false; }
  // to: wanted spots in the world. Gives back where the feet really are, lifting and stepping when a spot gets too far away.
  step(to, free, dt) {
    if (!this.on || dt <= 0) { this.f = to.map(p => ({ p: p.clone(), t: 1, from: p.clone(), d: 1, h: 0 })); this.on = dt > 0; return to.map(p => ({ p, up: 0 })); }
    return this.f.map((f, i) => {
      if (free) { f.p.copy(to[i]); f.t = 1; return { p: to[i], up: 0 }; }
      const far = Math.hypot(to[i].x - f.p.x, to[i].z - f.p.z), other = this.f[1 - i];
      if (f.t >= 1 && (far > .06 && other.t >= .75 || far > .3)) { f.t = 0; f.from = f.p.clone(); f.d = clamp(.15 + far * .22, .15, .3); f.h = clamp(.025 + far * .16, .03, .13); }
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.d); const k = f.t * f.t * (3 - 2 * f.t); f.p.lerpVectors(f.from, to[i], k); const up = Math.sin(Math.PI * f.t) * f.h; return { p: f.p.clone(), up, roll: f.t < .5 ? (1 - f.t * 2) * 30 : -Math.sin((f.t - .5) * 6.28) * 12 }; }
      return { p: f.p.clone(), up: 0 };
    });
  }
}

// ---------- Cloth ----------
export class Cloth {
  constructor(cols, rows) { this.c = cols; this.r = rows; this.n = cols * rows; this.p = Array.from({ length: this.n }, () => V()); this.q = this.p.map(() => V()); this.on = false; this.t = 0; this.links = []; }
  size(w0, w1, len) { const { c, r } = this, L = this.links = []; const at = (x, y) => y * c + x, d = (x, y) => [(x / (c - 1) - .5) * (w0 + (w1 - w0) * y / (r - 1)), len * y / (r - 1)], add = (a, b, x0, y0, x1, y1, k) => { const [p, q] = d(x0, y0), [s, t] = d(x1, y1); L.push([a, b, Math.hypot(p - s, q - t), k]); }; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) { if (y < r - 1) add(at(x, y), at(x, y + 1), x, y, x, y + 1, 1); if (x < c - 1) add(at(x, y), at(x + 1, y), x, y, x + 1, y, .9); if (x < c - 1 && y < r - 1) { add(at(x, y), at(x + 1, y + 1), x, y, x + 1, y + 1, .35); add(at(x + 1, y), at(x, y + 1), x + 1, y, x, y + 1, .35); } if (y < r - 2) add(at(x, y), at(x, y + 2), x, y, x, y + 2, .3); } }
  // pins: where the top edge is. solids: [a, b, radius] the cloth can't go inside.
  step(pins, back, solids, dt, wind, scale = 1) {
    const { p, q, c } = this; if (!this.on) { for (let i = 0; i < this.n; i++) { const y = Math.floor(i / c); p[i].copy(pins[i % c]).addScaledVector(back, .04 + .03 * y); p[i].y -= y * this.links[0][2] * scale; q[i].copy(p[i]); } this.on = true; for (let i = 0; i < 70; i++) this.tick(pins, solids, 1 / 60, V(), scale, 0); }
    if (dt <= 0) return p; const n = Math.min(5, Math.max(1, Math.round(dt * 90))), h = Math.min(.055, dt) / n, was = this.was || pins.map(v => v.clone()), cur = pins.map(() => V()); for (let k = 1; k <= n; k++) { cur.forEach((v, i) => v.lerpVectors(was[i], pins[i], k / n)); this.t += h; const g = Math.sin(this.t * 1.3) + .6 * Math.sin(this.t * 2.9 + 1); this.tick(cur, solids, h, V(wind.x * (1 + .5 * g), 0, wind.z * (1 + .5 * g)), scale, 1); } this.was = pins.map(v => v.clone()); return p;
  }
  tick(pins, solids, h, wind, scale, flutter) {
    const { p, q, c, n } = this, t = V(); for (let i = 0; i < n; i++) { const y = Math.floor(i / c); if (!y) { q[i].copy(pins[i]); p[i].copy(pins[i]); continue; } t.copy(p[i]); const f = flutter * .7 * Math.sin(this.t * 3.1 + y * .8 + (i % c) * .9); p[i].x += (p[i].x - q[i].x) * .982 + (wind.x + f * .5) * h * h; p[i].y += (p[i].y - q[i].y) * .982 - 9.8 * h * h; p[i].z += (p[i].z - q[i].z) * .982 + (wind.z + f) * h * h; q[i].copy(t); }
    const ab = V(), ap = V(); for (let k = 0; k < 7; k++) {
      for (const [a, b, L, s] of this.links) { t.subVectors(p[b], p[a]); const d = t.length() || 1e-6, m = (d - L * scale) / d * s, pa = a < c, pb = b < c; if (pa && pb) continue; if (pa) p[b].addScaledVector(t, -m); else if (pb) p[a].addScaledVector(t, m); else { p[a].addScaledVector(t, m * .5); p[b].addScaledVector(t, -m * .5); } }
      if (k % 2 === 0) for (let i = c; i < n; i++) { const o = p[i]; for (const [a, b, r] of solids) { ab.subVectors(b, a); ap.subVectors(o, a); const u = clamp(ap.dot(ab) / (ab.lengthSq() || 1), 0, 1); ap.addScaledVector(ab, -u); const d = ap.length(); if (d < r) o.addScaledVector(ap, (r - d) / (d || 1e-4)); } if (o.y < .025) { o.y = .025; q[i].x += (o.x - q[i].x) * .6; q[i].z += (o.z - q[i].z) * .6; } }
    }
  }
}

// ---------- A body with no one steering it ----------
// Points at the joints, held together by bones, with joints that only bend the right way.
const PTS = ['pelvis', 'hipL', 'hipR', 'neck', 'shL', 'shR', 'skull', 'elL', 'elR', 'wrL', 'wrR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'], MASS = [9, 5, 5, 8, 4, 4, 4, 2, 2, 1.2, 1.2, 3.5, 3.5, 2, 2], RAD = [.125, .1, .1, .1, .085, .085, .115, .05, .05, .045, .045, .065, .065, .055, .055], I = Object.fromEntries(PTS.map((k, i) => [k, i]));
export class Ragdoll {
  // at: joint positions in the world. v: how fast each one is already going. size: how big this body is.
  constructor(at, v, size = 1, floor = 0) {
    this.p = PTS.map(k => at[k].clone()); this.v = PTS.map((k, i) => (v[k] || V()).clone()); this.s = size; this.y = floor; this.t = 0; this.acc = 0; this.still = 0; this.hits = []; const d = (a, b) => this.p[I[a]].distanceTo(this.p[I[b]]); this.L = []; const L = (a, b, k = 1, len) => this.L.push([I[a], I[b], len ?? d(a, b), k]);
    const R = this.R = at.rest; const r = (a, b) => R[a].distanceTo(R[b]) * size; for (const [a, b] of [['pelvis', 'hipL'], ['pelvis', 'hipR'], ['hipL', 'hipR'], ['neck', 'shL'], ['neck', 'shR'], ['shL', 'shR'], ['neck', 'skull'], ['pelvis', 'neck'], ['shL', 'elL'], ['shR', 'elR'], ['elL', 'wrL'], ['elR', 'wrR'], ['hipL', 'kneeL'], ['hipR', 'kneeR'], ['kneeL', 'ankleL'], ['kneeR', 'ankleR']]) L(a, b, 1, r(a, b));
    for (const [a, b, k] of [['shL', 'hipL', .22], ['shR', 'hipR', .22], ['shL', 'hipR', .22], ['shR', 'hipL', .22], ['skull', 'shL', .25], ['skull', 'shR', .25], ['skull', 'pelvis', .06], ['pelvis', 'shL', .3], ['pelvis', 'shR', .3], ['neck', 'hipL', .3], ['neck', 'hipR', .3]]) L(a, b, k, r(a, b));
    const leg = r('hipL', 'kneeL') + r('kneeL', 'ankleL'), arm = r('shL', 'elL') + r('elL', 'wrL'); this.min = [['hipL', 'ankleL', leg * .5], ['hipR', 'ankleR', leg * .5], ['shL', 'wrL', arm * .42], ['shR', 'wrR', arm * .42], ['kneeL', 'kneeR', .19 * size], ['ankleL', 'ankleR', .17 * size], ['wrL', 'neck', .24 * size], ['wrR', 'neck', .24 * size], ['wrL', 'pelvis', .22 * size], ['wrR', 'pelvis', .22 * size], ['elL', 'neck', .24 * size], ['elR', 'neck', .24 * size], ['kneeL', 'neck', .5 * size], ['kneeR', 'neck', .5 * size], ['elL', 'pelvis', .24 * size], ['elR', 'pelvis', .24 * size]].map(([a, b, l]) => [I[a], I[b], l]);
  }
  front(up) { const x = V().subVectors(this.p[I[up ? 'shL' : 'hipL']], this.p[I[up ? 'shR' : 'hipR']]), y = V().subVectors(this.p[I.neck], this.p[I.pelvis]); return x.cross(y).normalize(); }
  step(dt) {
    this.acc = Math.min(.1, this.acc + dt); const h = 1 / 150, P = this.p, n = P.length; while (this.acc >= h) {
      this.acc -= h; this.t += h; const was = P.map(p => p.clone()); for (let i = 0; i < n; i++) { this.v[i].y -= 10.5 * h; this.v[i].multiplyScalar(.9985); P[i].addScaledVector(this.v[i], h); }
      const touch = new Array(n).fill(0); for (let k = 0; k < 12; k++) {
        for (const [a, b, L, s] of this.L) this.pull(a, b, L, s); for (const [a, b, L] of this.min) { if (P[a].distanceToSquared(P[b]) < L * L) this.pull(a, b, L, .5); }
        const fh = this.front(0), fc = this.front(1); for (const s of ['L', 'R']) { this.bend(I['hip' + s], I['knee' + s], I['ankle' + s], fh, .03 * this.s); this.bend(I['sh' + s], I['el' + s], I['wr' + s], fc.clone().negate(), .015 * this.s); this.limit(I['hip' + s], I['knee' + s], fh, -.28); }
        for (let i = 0; i < n; i++) { const r = RAD[i] * this.s + this.y; if (P[i].y < r) { P[i].y = r; touch[i] = 1; } }
      }
      for (let i = 0; i < n; i++) { const vy = this.v[i].y; this.v[i].subVectors(P[i], was[i]).divideScalar(h); if (touch[i]) { if (vy < -1.6) { this.hits.push({ i, v: -vy, p: P[i].clone() }); this.v[i].y = Math.max(this.v[i].y, -vy * .16); } const f = Math.exp(-(i < 7 ? 5.5 : 8) * h); this.v[i].x *= f; this.v[i].z *= f; if (this.t > .9) this.v[i].multiplyScalar(.985); } if (this.v[i].length() > 14) this.v[i].setLength(14); }
    } let m = 0; for (const v of this.v) m = Math.max(m, v.length()); this.still = m < .25 ? this.still + dt : 0; return this;
  }
  pull(a, b, L, s) { const P = this.p, d = V().subVectors(P[b], P[a]), l = d.length() || 1e-6, wa = 1 / MASS[a], wb = 1 / MASS[b], m = (l - L) / l * s / (wa + wb); P[a].addScaledVector(d, m * wa); P[b].addScaledVector(d, -m * wb); }
  bend(a, k, b, f, min) { const P = this.p, m = V().addVectors(P[a], P[b]).multiplyScalar(.5), ax = V().subVectors(P[b], P[a]).normalize(), g = f.clone().addScaledVector(ax, -f.dot(ax)); if (g.lengthSq() < .05) return; g.normalize(); const d = V().subVectors(P[k], m).dot(g); if (d < min) { const c = (min - d) * .5; P[k].addScaledVector(g, c); P[a].addScaledVector(g, -c * .25); P[b].addScaledVector(g, -c * .5); } }
  limit(a, k, f, lo) { const P = this.p, d = V().subVectors(P[k], P[a]), l = d.length() || 1, s = d.dot(f) / l; if (s < lo) P[k].addScaledVector(f, (lo - s) * l * .4); }
  get(k) { return this.p[I[k]]; }
}

// ---------- The bright arc a fast blade leaves behind ----------
export class Trail {
  constructor(color = '#fff1d6', n = 16) { this.n = n; const g = new T.BufferGeometry(), idx = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 6), 3)); for (let i = 0; i < n - 1; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setIndex(idx); this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.c = new T.Color(color); this.s = []; }
  add(a, b, dt) {
    const last = this.s[0], sp = last && dt > 0 ? last.b.distanceTo(b) / dt : 0; for (const q of this.s) q.k *= Math.exp(-dt * 13); if (last && last.b.distanceTo(b) > 1.4) this.s = []; this.s.unshift({ a: a.clone(), b: b.clone(), k: clamp((sp - 6) / 9, 0, 1) }); this.s.length = Math.min(this.n, this.s.length); let on = 0; const P = this.mesh.geometry.attributes.position, C = this.mesh.geometry.attributes.color;
    for (let i = 0; i < this.n; i++) { const q = this.s[Math.min(i, this.s.length - 1)], k = i < this.s.length ? q.k * (1 - i / this.n) : 0; on = Math.max(on, k); P.setXYZ(i * 2, q.a.x, q.a.y, q.a.z); P.setXYZ(i * 2 + 1, q.b.x, q.b.y, q.b.z); C.setXYZ(i * 2, this.c.r * k * .04, this.c.g * k * .04, this.c.b * k * .04); C.setXYZ(i * 2 + 1, this.c.r * k * .75, this.c.g * k * .75, this.c.b * k * .42); } P.needsUpdate = C.needsUpdate = true; this.mesh.visible = on > .02;
  }
}
