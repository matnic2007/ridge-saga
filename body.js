// Small soft sculptures (helms, fur, rocks): shapes are melted together as a signed distance field, then turned into a mesh.
// People are in people.js.
import * as T from './vendor/three.module.min.js';

function dist(p, x, y, z) {
  if (p.e) {
    const X = x - p.x, Y = y - p.y, Z = z - p.zz, a = X / p.rx, b = Y / p.ry, c = Z / p.rz, k0 = Math.sqrt(a * a + b * b + c * c);
    if (k0 < 1e-4) return -Math.min(p.rx, p.ry, p.rz);
    const e = a / p.rx, f = b / p.ry, g = c / p.rz;
    return k0 * (k0 - 1) / Math.sqrt(e * e + f * f + g * g);
  }
  const X = x - p.a.x, Y = y - p.a.y, Z = z - p.a.z, t = Math.max(0, Math.min(1, (X * p.ab.x + Y * p.ab.y + Z * p.ab.z) / p.l2)), a = X - t * p.ab.x, b = Y - t * p.ab.y, c = Z - t * p.ab.z;
  return Math.sqrt(a * a + b * b + c * c) - (p.r1 + (p.r2 - p.r1) * t);
}
const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? Math.min(a, b) : Math.min(a, b) - h * h / (4 * k); };

// ---------- Turning a field into a mesh (surface nets) ----------
function grid(lo, hi, h) { const n = lo.map((l, i) => Math.ceil((hi[i] - l) / h) + 1); return { lo, h, n, size: n[0] * n[1] * n[2] }; }
function net(F, g) {
  const [nx, ny, nz] = g.n, id = new Int32Array(g.size).fill(-1), pos = [], nor = [], idx = [], sx = 1, sy = nx, sz = nx * ny, C = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0, o = j * sy + k * sz; i < nx - 1; i++, o++) {
    let mask = 0; for (let c = 0; c < 8; c++) if (F[o + C[c]] < 0) mask |= 1 << c;
    if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) { const A = F[o + C[a]], Bv = F[o + C[b]]; if (A < 0 === Bv < 0) continue; const t = A / (A - Bv); x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++; }
    x /= n; y /= n; z /= n;
    id[o] = pos.length / 3; pos.push(g.lo[0] + (i + x) * g.h, g.lo[1] + (j + y) * g.h, g.lo[2] + (k + z) * g.h);
    const v = c => F[o + C[c]], X = (v(1) + v(3) + v(5) + v(7) - v(0) - v(2) - v(4) - v(6)), Y = (v(2) + v(3) + v(6) + v(7) - v(0) - v(1) - v(4) - v(5)), Z = (v(4) + v(5) + v(6) + v(7) - v(0) - v(1) - v(2) - v(3)), L = Math.hypot(X, Y, Z) || 1;
    nor.push(X / L, Y / L, Z / L);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1, o = 1 + j * sy + k * sz; i < nx - 1; i++, o++) {
    const a = F[o] < 0;
    for (const [d, u, w] of [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]]) {
      if (a === F[o + d] < 0) continue;
      const p = id[o], q = id[o - u], r = id[o - u - w], s = id[o - w];
      if (a) idx.push(p, q, r, p, r, s); else idx.push(p, r, q, p, s, r);
    }
  }
  return { pos, nor, idx };
}
function geo({ pos, nor, idx }) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), L = (p, q, t) => p + (q - p) * t;
  return L(L(L(hash(X, Y, Z), hash(X + 1, Y, Z), a), L(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), a), b), L(L(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), a), L(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), a), b), c);
}

// Small rigid sculptures: heads, hair, beards. list: shapes as {e:[x,y,z,rx,ry,rz]} or {r:[ax,ay,az,bx,by,bz,r1,r2]}, k = softness, cut = carve away
export function carve(list, h = .0085, wave) {
  const P = list.map(s => s.e ? { e: 1, x: s.e[0], y: s.e[1], zz: s.e[2], rx: s.e[3], ry: s.e[4], rz: s.e[5], k: s.k ?? .02, cut: s.cut } : (() => { const a = new T.Vector3(...s.r.slice(0, 3)), b = new T.Vector3(...s.r.slice(3, 6)); return { a, ab: b.clone().sub(a), l2: Math.max(1e-6, a.distanceToSquared(b)), r1: s.r[6], r2: s.r[7], k: s.k ?? .02, cut: s.cut }; })());
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of P) if (!p.cut) { const pts = p.e ? [[p.x - p.rx, p.y - p.ry, p.zz - p.rz], [p.x + p.rx, p.y + p.ry, p.zz + p.rz]] : [p.a, p.a.clone().add(p.ab)].flatMap(q => { const r = Math.max(p.r1, p.r2); return [[q.x - r, q.y - r, q.z - r], [q.x + r, q.y + r, q.z + r]]; }); for (const q of pts) q.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); }
  const g = grid(lo.map(v => v - h * 3), hi.map(v => v + h * 3), h), F = new Float32Array(g.size), [nx, ny, nz] = g.n;
  for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) {
    const x = g.lo[0] + i * h, y = g.lo[1] + j * h, z = g.lo[2] + k * h; let v = 9;
    for (const p of P) if (!p.cut) v = smin(v, dist(p, x, y, z), p.k);
    for (const p of P) if (p.cut) v = -smin(-v, dist(p, x, y, z), p.k);
    F[o] = wave ? v + wave(x, y, z) : v;
  }
  return geo(net(F, g));
}
